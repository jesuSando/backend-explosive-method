const { Video, User } = require('../models');
const path = require('path');
const fs = require('fs-extra');
const { validationResult } = require('express-validator');

class VideoController {
    // Subir video (ahora con usuario autenticado)
    static async uploadVideo(req, res, next) {
        try {
            // Validar errores de express-validator
            const errors = validationResult(req);
            if (!errors.isEmpty()) {
                if (req.file) {
                    await fs.remove(req.file.path);
                }
                return res.status(400).json({ 
                    success: false, 
                    errors: errors.array() 
                });
            }

            if (!req.file) {
                return res.status(400).json({
                    success: false,
                    error: 'No se ha subido ningún archivo de video'
                });
            }

            // Obtener metadata del archivo
            const stats = await fs.stat(req.file.path);

            // Crear registro en la base de datos
            const video = await Video.create({
                title: req.body.title || req.file.originalname,
                description: req.body.description || '',
                filename: req.file.filename,
                original_name: req.file.originalname,
                file_path: `/uploads/videos/${req.file.filename}`,
                file_size: stats.size,
                mime_type: req.file.mimetype,
                is_public: req.body.is_public !== undefined ? req.body.is_public : true,
                status: 'uploaded',
                user_id: req.user?.id || null // Asignar usuario si está autenticado
            });

            res.status(201).json({
                success: true,
                message: 'Video subido exitosamente',
                data: {
                    id: video.id,
                    title: video.title,
                    description: video.description,
                    file_path: video.file_path,
                    file_size: this.formatFileSize(video.file_size),
                    mime_type: video.mime_type,
                    is_public: video.is_public,
                    user_id: video.user_id,
                    created_at: video.created_at
                }
            });

        } catch (error) {
            // Limpiar archivo si hay error
            if (req.file) {
                await fs.remove(req.file.path).catch(console.error);
            }
            next(error);
        }
    }

    // Formatear tamaño de archivo
    static formatFileSize(bytes) {
        if (bytes === 0) return '0 Bytes';
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    }

    // Obtener todos los videos (con filtros)
    static async getAllVideos(req, res, next) {
        try {
            const page = parseInt(req.query.page) || 1;
            const limit = parseInt(req.query.limit) || 10;
            const offset = (page - 1) * limit;
            const { user_id, is_public, search } = req.query;

            // Construir condiciones de búsqueda
            const where = {};
            
            if (user_id) {
                where.user_id = user_id;
            }
            
            if (is_public !== undefined) {
                where.is_public = is_public === 'true';
            } else if (!req.user || req.user.role !== 'admin') {
                // Si no es admin, solo mostrar videos públicos
                where.is_public = true;
            }

            if (search) {
                where[Op.or] = [
                    { title: { [Op.like]: `%${search}%` } },
                    { description: { [Op.like]: `%${search}%` } }
                ];
            }

            const { count, rows: videos } = await Video.findAndCountAll({
                attributes: [
                    'id', 'title', 'description', 'file_path', 'file_size',
                    'duration', 'views', 'status', 'is_public', 'user_id',
                    'created_at', 'updated_at'
                ],
                include: [{
                    model: User,
                    as: 'user',
                    attributes: ['id', 'username', 'avatar']
                }],
                where,
                order: [['created_at', 'DESC']],
                limit,
                offset
            });

            res.json({
                success: true,
                data: videos.map(video => ({
                    ...video.toJSON(),
                    file_size: this.formatFileSize(video.file_size)
                })),
                pagination: {
                    page,
                    limit,
                    total: count,
                    pages: Math.ceil(count / limit)
                }
            });
        } catch (error) {
            next(error);
        }
    }

    // Obtener video por ID
    static async getVideoById(req, res, next) {
        try {
            const video = await Video.findByPk(req.params.id, {
                attributes: [
                    'id', 'title', 'description', 'file_path', 'file_size',
                    'duration', 'views', 'status', 'is_public', 'user_id',
                    'mime_type', 'created_at', 'updated_at'
                ],
                include: [{
                    model: User,
                    as: 'user',
                    attributes: ['id', 'username', 'avatar']
                }]
            });

            if (!video) {
                return res.status(404).json({
                    success: false,
                    error: 'Video no encontrado'
                });
            }

            // Verificar permisos si el video no es público
            if (!video.is_public && req.user) {
                if (req.user.role !== 'admin' && video.user_id !== req.user.id) {
                    return res.status(403).json({
                        success: false,
                        error: 'No tienes permiso para ver este video'
                    });
                }
            } else if (!video.is_public && !req.user) {
                return res.status(401).json({
                    success: false,
                    error: 'Debes iniciar sesión para ver este video'
                });
            }

            // Incrementar vistas
            await video.increment('views');

            res.json({
                success: true,
                data: {
                    ...video.toJSON(),
                    file_size: this.formatFileSize(video.file_size)
                }
            });
        } catch (error) {
            next(error);
        }
    }

    // Actualizar video (solo owner o admin)
    static async updateVideo(req, res, next) {
        try {
            const { id } = req.params;
            const { title, description, is_public } = req.body;

            const video = await Video.findByPk(id);
            
            if (!video) {
                return res.status(404).json({
                    success: false,
                    error: 'Video no encontrado'
                });
            }

            // Verificar permisos
            if (req.user.role !== 'admin' && video.user_id !== req.user.id) {
                return res.status(403).json({
                    success: false,
                    error: 'No tienes permiso para actualizar este video'
                });
            }

            // Actualizar solo los campos proporcionados
            const updates = {};
            if (title !== undefined) updates.title = title;
            if (description !== undefined) updates.description = description;
            if (is_public !== undefined) updates.is_public = is_public;

            await video.update(updates);

            res.json({
                success: true,
                message: 'Video actualizado exitosamente',
                data: video
            });
        } catch (error) {
            next(error);
        }
    }

    // Eliminar video (solo owner o admin)
    static async deleteVideo(req, res, next) {
        try {
            const video = await Video.findByPk(req.params.id);

            if (!video) {
                return res.status(404).json({
                    success: false,
                    error: 'Video no encontrado'
                });
            }

            // Verificar permisos
            if (req.user.role !== 'admin' && video.user_id !== req.user.id) {
                return res.status(403).json({
                    success: false,
                    error: 'No tienes permiso para eliminar este video'
                });
            }

            // Eliminar archivo físico
            const filePath = path.join(__dirname, '../../uploads/videos', video.filename);
            await fs.remove(filePath).catch(console.error);

            // Eliminar registro de la base de datos
            await video.destroy();

            res.json({
                success: true,
                message: 'Video eliminado exitosamente'
            });
        } catch (error) {
            next(error);
        }
    }

    // Stream video (con control de acceso)
    static async streamVideo(req, res, next) {
        try {
            const video = await Video.findByPk(req.params.id);

            if (!video) {
                return res.status(404).json({
                    success: false,
                    error: 'Video no encontrado'
                });
            }

            // Verificar permisos si el video no es público
            if (!video.is_public && req.user) {
                if (req.user.role !== 'admin' && video.user_id !== req.user.id) {
                    return res.status(403).json({
                        success: false,
                        error: 'No tienes permiso para ver este video'
                    });
                }
            } else if (!video.is_public && !req.user) {
                return res.status(401).json({
                    success: false,
                    error: 'Debes iniciar sesión para ver este video'
                });
            }

            const videoPath = path.join(__dirname, '../../uploads/videos', video.filename);

            // Verificar que el archivo existe
            if (!await fs.pathExists(videoPath)) {
                return res.status(404).json({
                    success: false,
                    error: 'Archivo de video no encontrado'
                });
            }

            const stat = await fs.stat(videoPath);
            const fileSize = stat.size;
            const range = req.headers.range;

            if (range) {
                // Streaming parcial
                const parts = range.replace(/bytes=/, "").split("-");
                const start = parseInt(parts[0], 10);
                const end = parts[1] ? parseInt(parts[1], 10) : fileSize - 1;
                const chunksize = (end - start) + 1;
                const file = fs.createReadStream(videoPath, { start, end });

                const headers = {
                    'Content-Range': `bytes ${start}-${end}/${fileSize}`,
                    'Accept-Ranges': 'bytes',
                    'Content-Length': chunksize,
                    'Content-Type': video.mime_type,
                    'Cache-Control': 'public, max-age=31536000'
                };

                res.writeHead(206, headers);
                file.pipe(res);
            } else {
                // Descarga completa
                const headers = {
                    'Content-Length': fileSize,
                    'Content-Type': video.mime_type,
                    'Content-Disposition': `inline; filename="${video.original_name}"`,
                    'Cache-Control': 'public, max-age=31536000'
                };

                res.writeHead(200, headers);
                fs.createReadStream(videoPath).pipe(res);
            }

            // Incrementar vistas
            await video.increment('views');

        } catch (error) {
            next(error);
        }
    }

    // Obtener estadísticas
    static async getStats(req, res, next) {
        try {
            const totalVideos = await Video.count();
            const totalViews = await Video.sum('views');
            const totalSize = await Video.sum('file_size');
            const publicVideos = await Video.count({ where: { is_public: true } });
            const recentVideos = await Video.findAll({
                attributes: ['id', 'title', 'views', 'created_at', 'user_id'],
                include: [{
                    model: User,
                    as: 'user',
                    attributes: ['username']
                }],
                order: [['created_at', 'DESC']],
                limit: 5
            });

            res.json({
                success: true,
                data: {
                    total_videos: totalVideos,
                    public_videos: publicVideos,
                    total_views: totalViews || 0,
                    total_size: totalSize || 0,
                    recent_videos: recentVideos
                }
            });
        } catch (error) {
            next(error);
        }
    }

    // Obtener videos del usuario autenticado
    static async getMyVideos(req, res, next) {
        try {
            const page = parseInt(req.query.page) || 1;
            const limit = parseInt(req.query.limit) || 10;
            const offset = (page - 1) * limit;

            const { count, rows: videos } = await Video.findAndCountAll({
                where: { user_id: req.user.id },
                attributes: [
                    'id', 'title', 'description', 'file_path', 'file_size',
                    'duration', 'views', 'status', 'is_public',
                    'created_at', 'updated_at'
                ],
                order: [['created_at', 'DESC']],
                limit,
                offset
            });

            res.json({
                success: true,
                data: videos.map(video => ({
                    ...video.toJSON(),
                    file_size: this.formatFileSize(video.file_size)
                })),
                pagination: {
                    page,
                    limit,
                    total: count,
                    pages: Math.ceil(count / limit)
                }
            });
        } catch (error) {
            next(error);
        }
    }
}

module.exports = VideoController;