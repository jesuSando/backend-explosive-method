const Video = require('../models/Video');
const path = require('path');
const fs = require('fs-extra');
const { validationResult } = require('express-validator');

// Subir un video
const uploadVideo = async (req, res) => {
    try {
        // Validar errores de express-validator
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            // Si hay errores, eliminar el archivo subido
            if (req.file) {
                await fs.remove(req.file.path);
            }
            return res.status(400).json({ errors: errors.array() });
        }

        if (!req.file) {
            return res.status(400).json({
                error: 'No se ha subido ningún archivo de video'
            });
        }

        // Obtener metadata básica del archivo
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
            status: 'uploaded'
        });

        res.status(201).json({
            success: true,
            message: 'Video subido exitosamente',
            video: {
                id: video.id,
                title: video.title,
                file_path: video.file_path,
                file_size: video.file_size,
                created_at: video.created_at
            }
        });

    } catch (error) {
        // Limpiar archivo si hay error
        if (req.file) {
            await fs.remove(req.file.path).catch(console.error);
        }

        console.error('Error al subir video:', error);
        res.status(500).json({
            error: 'Error al subir el video',
            details: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
};

// Obtener todos los videos
const getAllVideos = async (req, res) => {
    try {
        const videos = await Video.findAll({
            attributes: [
                'id',
                'title',
                'description',
                'file_path',
                'file_size',
                'duration',
                'views',
                'status',
                'created_at',
                'updated_at'
            ],
            order: [['created_at', 'DESC']]
        });

        res.json({
            success: true,
            count: videos.length,
            videos
        });
    } catch (error) {
        console.error('Error al obtener videos:', error);
        res.status(500).json({ error: 'Error al obtener los videos' });
    }
};

// Obtener un video por ID
const getVideoById = async (req, res) => {
    try {
        const video = await Video.findByPk(req.params.id, {
            attributes: [
                'id',
                'title',
                'description',
                'file_path',
                'file_size',
                'duration',
                'views',
                'status',
                'created_at'
            ]
        });

        if (!video) {
            return res.status(404).json({ error: 'Video no encontrado' });
        }

        // Incrementar contador de vistas
        await video.update({ views: video.views + 1 });

        res.json({
            success: true,
            video
        });
    } catch (error) {
        console.error('Error al obtener video:', error);
        res.status(500).json({ error: 'Error al obtener el video' });
    }
};

// Eliminar un video
const deleteVideo = async (req, res) => {
    try {
        const video = await Video.findByPk(req.params.id);

        if (!video) {
            return res.status(404).json({ error: 'Video no encontrado' });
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
        console.error('Error al eliminar video:', error);
        res.status(500).json({ error: 'Error al eliminar el video' });
    }
};

// Reproducir video (streaming)
const streamVideo = async (req, res) => {
    try {
        const video = await Video.findByPk(req.params.id);

        if (!video) {
            return res.status(404).json({ error: 'Video no encontrado' });
        }

        const videoPath = path.join(__dirname, '../../uploads/videos', video.filename);

        // Verificar que el archivo existe
        if (!await fs.pathExists(videoPath)) {
            return res.status(404).json({ error: 'Archivo de video no encontrado' });
        }

        const stat = await fs.stat(videoPath);
        const fileSize = stat.size;
        const range = req.headers.range;

        if (range) {
            // Streaming parcial (para reproducción en navegador)
            const parts = range.replace(/bytes=/, "").split("-");
            const start = parseInt(parts[0], 10);
            const end = parts[1] ? parseInt(parts[1], 10) : fileSize - 1;
            const chunksize = (end - start) + 1;
            const file = fs.createReadStream(videoPath, { start, end });

            const head = {
                'Content-Range': `bytes ${start}-${end}/${fileSize}`,
                'Accept-Ranges': 'bytes',
                'Content-Length': chunksize,
                'Content-Type': video.mime_type,
            };

            res.writeHead(206, head);
            file.pipe(res);
        } else {
            // Descarga completa
            const head = {
                'Content-Length': fileSize,
                'Content-Type': video.mime_type,
            };

            res.writeHead(200, head);
            fs.createReadStream(videoPath).pipe(res);
        }

        // Incrementar vistas
        await video.update({ views: video.views + 1 });

    } catch (error) {
        console.error('Error al reproducir video:', error);
        res.status(500).json({ error: 'Error al reproducir el video' });
    }
};

module.exports = {
    uploadVideo,
    getAllVideos,
    getVideoById,
    deleteVideo,
    streamVideo
};