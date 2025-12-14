const TokenService = require('../utils/tokens');
const { User } = require('../models');

class AuthMiddleware {
    // Middleware para verificar JWT
    static async authenticate(req, res, next) {
        try {
            // Obtener token del header o cookie
            let token = TokenService.extractTokenFromHeader(req);
            
            if (!token && req.cookies) {
                token = req.cookies.access_token;
            }

            if (!token) {
                return res.status(401).json({
                    success: false,
                    error: 'Acceso no autorizado. Token requerido.'
                });
            }

            // Verificar token
            const decoded = TokenService.verifyAccessToken(token);
            if (!decoded) {
                return res.status(401).json({
                    success: false,
                    error: 'Token inválido o expirado'
                });
            }

            // Buscar usuario
            const user = await User.findByPk(decoded.id);
            if (!user || !user.is_active) {
                return res.status(401).json({
                    success: false,
                    error: 'Usuario no encontrado o desactivado'
                });
            }

            // Adjuntar usuario a la request
            req.user = user;
            next();
        } catch (error) {
            console.error('Error en autenticación:', error);
            res.status(500).json({
                success: false,
                error: 'Error en autenticación'
            });
        }
    }

    // Middleware para verificar roles
    static authorize(...roles) {
        return (req, res, next) => {
            if (!req.user) {
                return res.status(401).json({
                    success: false,
                    error: 'Usuario no autenticado'
                });
            }

            if (!roles.includes(req.user.role)) {
                return res.status(403).json({
                    success: false,
                    error: 'No tienes permisos para realizar esta acción'
                });
            }

            next();
        };
    }

    // Middleware para refrescar token
    static async refreshToken(req, res, next) {
        try {
            const refreshToken = req.cookies?.refresh_token;
            
            if (!refreshToken) {
                return res.status(401).json({
                    success: false,
                    error: 'Refresh token no encontrado'
                });
            }

            const decoded = TokenService.verifyRefreshToken(refreshToken);
            if (!decoded) {
                return res.status(401).json({
                    success: false,
                    error: 'Refresh token inválido o expirado'
                });
            }

            const user = await User.findByPk(decoded.id);
            if (!user || !user.is_active) {
                return res.status(401).json({
                    success: false,
                    error: 'Usuario no encontrado'
                });
            }

            // Generar nuevos tokens
            const newAccessToken = TokenService.generateAccessToken({
                id: user.id,
                username: user.username,
                email: user.email,
                role: user.role
            });

            const newRefreshToken = user.generateRefreshToken();

            // Establecer nuevas cookies
            TokenService.setTokenCookies(res, newAccessToken, newRefreshToken);

            // Adjuntar usuario y tokens a la request
            req.user = user;
            req.tokens = {
                access_token: newAccessToken,
                refresh_token: newRefreshToken
            };

            next();
        } catch (error) {
            console.error('Error al refrescar token:', error);
            res.status(500).json({
                success: false,
                error: 'Error al refrescar token'
            });
        }
    }

    // Middleware para verificar si el usuario es el dueño del recurso
    static async isOwner(req, res, next) {
        try {
            if (!req.user) {
                return res.status(401).json({
                    success: false,
                    error: 'Usuario no autenticado'
                });
            }

            // Si es admin, permitir acceso
            if (req.user.role === 'admin') {
                return next();
            }

            // Verificar si el recurso pertenece al usuario
            const resourceId = req.params.id || req.params.userId;
            
            // Para rutas de usuario
            if (req.baseUrl.includes('/users') && req.params.id) {
                if (parseInt(req.params.id) !== req.user.id && req.user.role !== 'admin') {
                    return res.status(403).json({
                        success: false,
                        error: 'No puedes acceder a este recurso'
                    });
                }
            }

            // Para videos, se verificará en el controlador
            next();
        } catch (error) {
            console.error('Error en verificación de propiedad:', error);
            res.status(500).json({
                success: false,
                error: 'Error al verificar permisos'
            });
        }
    }
}

module.exports = AuthMiddleware;