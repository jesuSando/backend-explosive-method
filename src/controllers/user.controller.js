const { User } = require('../models');

class UserController {
    // Obtener todos los usuarios (admin only)
    static async getAllUsers(req, res, next) {
        try {
            const page = parseInt(req.query.page) || 1;
            const limit = parseInt(req.query.limit) || 20;
            const offset = (page - 1) * limit;

            const { count, rows: users } = await User.findAndCountAll({
                attributes: [
                    'id', 'username', 'email', 'first_name', 'last_name',
                    'avatar', 'role', 'is_active', 'is_verified',
                    'last_login', 'created_at'
                ],
                order: [['created_at', 'DESC']],
                limit,
                offset
            });

            res.json({
                success: true,
                data: users,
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

    // Obtener usuario por ID
    static async getUserById(req, res, next) {
        try {
            const user = await User.findByPk(req.params.id, {
                attributes: [
                    'id', 'username', 'email', 'first_name', 'last_name',
                    'avatar', 'role', 'is_active', 'is_verified',
                    'last_login', 'created_at'
                ]
            });

            if (!user) {
                return res.status(404).json({
                    success: false,
                    error: 'Usuario no encontrado'
                });
            }

            res.json({
                success: true,
                data: user
            });
        } catch (error) {
            next(error);
        }
    }

    // Actualizar perfil de usuario
    static async updateProfile(req, res, next) {
        try {
            const { username, email, first_name, last_name } = req.body;
            const user = req.user;

            // Verificar si el nuevo email o username ya existen
            if (email && email !== user.email) {
                const existingEmail = await User.findOne({ where: { email } });
                if (existingEmail) {
                    return res.status(400).json({
                        success: false,
                        error: 'El email ya está en uso'
                    });
                }
            }

            if (username && username !== user.username) {
                const existingUsername = await User.findOne({ where: { username } });
                if (existingUsername) {
                    return res.status(400).json({
                        success: false,
                        error: 'El nombre de usuario ya está en uso'
                    });
                }
            }

            // Actualizar usuario
            const updates = {};
            if (username !== undefined) updates.username = username;
            if (email !== undefined) updates.email = email;
            if (first_name !== undefined) updates.first_name = first_name;
            if (last_name !== undefined) updates.last_name = last_name;

            await user.update(updates);

            res.json({
                success: true,
                message: 'Perfil actualizado exitosamente',
                data: user.getPublicProfile()
            });
        } catch (error) {
            next(error);
        }
    }

    // Actualizar avatar
    static async updateAvatar(req, res, next) {
        try {
            const user = req.user;

            if (!req.file) {
                return res.status(400).json({
                    success: false,
                    error: 'No se ha subido ninguna imagen'
                });
            }

            // Eliminar avatar anterior si existe
            if (user.avatar) {
                const fs = require('fs-extra');
                const path = require('path');
                const oldAvatarPath = path.join(__dirname, '../../uploads/avatars', user.avatar);
                await fs.remove(oldAvatarPath).catch(console.error);
            }

            // Actualizar avatar
            await user.update({
                avatar: req.file.filename
            });

            res.json({
                success: true,
                message: 'Avatar actualizado exitosamente',
                data: {
                    avatar_url: `/uploads/avatars/${req.file.filename}`
                }
            });
        } catch (error) {
            next(error);
        }
    }

    // Eliminar cuenta de usuario
    static async deleteAccount(req, res, next) {
        try {
            const user = req.user;
            const { password } = req.body;

            // Verificar contraseña
            const isPasswordValid = await user.comparePassword(password);
            if (!isPasswordValid) {
                return res.status(401).json({
                    success: false,
                    error: 'Contraseña incorrecta'
                });
            }

            // Eliminar usuario (soft delete si configurado)
            await user.destroy();

            // Limpiar cookies
            const TokenService = require('../utils/tokens');
            TokenService.clearTokenCookies(res);

            res.json({
                success: true,
                message: 'Cuenta eliminada exitosamente'
            });
        } catch (error) {
            next(error);
        }
    }

    // Administrar usuarios (admin only)
    static async updateUserRole(req, res, next) {
        try {
            const { id } = req.params;
            const { role, is_active } = req.body;

            const user = await User.findByPk(id);
            if (!user) {
                return res.status(404).json({
                    success: false,
                    error: 'Usuario no encontrado'
                });
            }

            const updates = {};
            if (role !== undefined) updates.role = role;
            if (is_active !== undefined) updates.is_active = is_active;

            await user.update(updates);

            res.json({
                success: true,
                message: 'Usuario actualizado exitosamente',
                data: user.getPublicProfile()
            });
        } catch (error) {
            next(error);
        }
    }

    // Obtener estadísticas de usuario
    static async getUserStats(req, res, next) {
        try {
            const user = req.user;
            const { Video } = require('../models');

            const videoCount = await Video.count({ where: { user_id: user.id } });
            const totalVideoViews = await Video.sum('views', { where: { user_id: user.id } });
            const totalVideoSize = await Video.sum('file_size', { where: { user_id: user.id } });

            res.json({
                success: true,
                data: {
                    user_id: user.id,
                    video_count: videoCount || 0,
                    total_views: totalVideoViews || 0,
                    total_size: totalVideoSize || 0,
                    created_at: user.created_at,
                    last_login: user.last_login
                }
            });
        } catch (error) {
            next(error);
        }
    }
}

module.exports = UserController;