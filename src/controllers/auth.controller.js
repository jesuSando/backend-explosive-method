const { User } = require('../models');
const TokenService = require('../utils/tokens');
const crypto = require('crypto');

class AuthController {
    // Registrar nuevo usuario
    static async register(req, res, next) {
        try {
            const { username, email, password, first_name, last_name } = req.body;

            // Verificar si el usuario ya existe
            const existingUser = await User.findOne({
                where: {
                    [Op.or]: [{ email }, { username }]
                }
            });

            if (existingUser) {
                return res.status(400).json({
                    success: false,
                    error: existingUser.email === email
                        ? 'El email ya está registrado'
                        : 'El nombre de usuario ya está en uso'
                });
            }

            // Crear usuario
            const user = await User.create({
                username,
                email,
                password,
                first_name,
                last_name,
                verification_token: crypto.randomBytes(32).toString('hex')
            });

            // Generar tokens
            const accessToken = user.generateAuthToken();
            const refreshToken = user.generateRefreshToken();

            // Establecer cookies
            TokenService.setTokenCookies(res, accessToken, refreshToken);

            // Actualizar último login
            await user.update({ last_login: new Date() });

            // Enviar email de verificación (opcional)
            // await sendVerificationEmail(user.email, user.verification_token);

            res.status(201).json({
                success: true,
                message: 'Usuario registrado exitosamente',
                data: {
                    user: user.getPublicProfile(),
                    tokens: {
                        access_token: accessToken,
                        refresh_token: refreshToken
                    }
                }
            });
        } catch (error) {
            next(error);
        }
    }

    // Login de usuario
    static async login(req, res, next) {
        try {
            const { email, password } = req.body;

            // Buscar usuario
            const user = await User.findOne({ where: { email } });

            if (!user) {
                return res.status(401).json({
                    success: false,
                    error: 'Credenciales inválidas'
                });
            }

            // Verificar si el usuario está activo
            if (!user.is_active) {
                return res.status(403).json({
                    success: false,
                    error: 'Tu cuenta ha sido desactivada'
                });
            }

            // Verificar contraseña
            const isPasswordValid = await user.comparePassword(password);
            if (!isPasswordValid) {
                return res.status(401).json({
                    success: false,
                    error: 'Credenciales inválidas'
                });
            }

            // Generar tokens
            const accessToken = user.generateAuthToken();
            const refreshToken = user.generateRefreshToken();

            // Establecer cookies
            TokenService.setTokenCookies(res, accessToken, refreshToken);

            // Actualizar último login
            await user.update({ last_login: new Date() });

            res.json({
                success: true,
                message: 'Login exitoso',
                data: {
                    user: user.getPublicProfile(),
                    tokens: {
                        access_token: accessToken,
                        refresh_token: refreshToken
                    }
                }
            });
        } catch (error) {
            next(error);
        }
    }

    // Logout
    static async logout(req, res, next) {
        try {
            // Limpiar cookies
            TokenService.clearTokenCookies(res);

            res.json({
                success: true,
                message: 'Logout exitoso'
            });
        } catch (error) {
            next(error);
        }
    }

    // Obtener perfil del usuario autenticado
    static async getProfile(req, res, next) {
        try {
            res.json({
                success: true,
                data: {
                    user: req.user.getPublicProfile()
                }
            });
        } catch (error) {
            next(error);
        }
    }

    // Refrescar token
    static async refreshTokens(req, res, next) {
        try {
            res.json({
                success: true,
                message: 'Tokens refrescados',
                data: {
                    tokens: req.tokens,
                    user: req.user.getPublicProfile()
                }
            });
        } catch (error) {
            next(error);
        }
    }

    // Verificar email
    static async verifyEmail(req, res, next) {
        try {
            const { token } = req.params;

            const user = await User.findOne({
                where: { verification_token: token }
            });

            if (!user) {
                return res.status(400).json({
                    success: false,
                    error: 'Token de verificación inválido'
                });
            }

            await user.update({
                is_verified: true,
                verification_token: null
            });

            res.json({
                success: true,
                message: 'Email verificado exitosamente'
            });
        } catch (error) {
            next(error);
        }
    }

    // Solicitar reset de contraseña
    static async forgotPassword(req, res, next) {
        try {
            const { email } = req.body;

            const user = await User.findOne({ where: { email } });

            if (!user) {
                // Por seguridad, no revelar que el email no existe
                return res.json({
                    success: true,
                    message: 'Si el email existe, recibirás instrucciones para resetear tu contraseña'
                });
            }

            // Generar token de reset
            const resetToken = crypto.randomBytes(32).toString('hex');
            const resetExpires = new Date(Date.now() + 3600000); // 1 hora

            await user.update({
                reset_password_token: resetToken,
                reset_password_expires: resetExpires
            });

            // Enviar email con link de reset (implementar según necesidad)
            // await sendResetPasswordEmail(user.email, resetToken);

            res.json({
                success: true,
                message: 'Si el email existe, recibirás instrucciones para resetear tu contraseña'
            });
        } catch (error) {
            next(error);
        }
    }

    // Resetear contraseña
    static async resetPassword(req, res, next) {
        try {
            const { token } = req.params;
            const { password } = req.body;

            const user = await User.findOne({
                where: {
                    reset_password_token: token,
                    reset_password_expires: { [Op.gt]: new Date() }
                }
            });

            if (!user) {
                return res.status(400).json({
                    success: false,
                    error: 'Token de reset inválido o expirado'
                });
            }

            // Actualizar contraseña
            await user.update({
                password,
                reset_password_token: null,
                reset_password_expires: null
            });

            // Invalidar todos los tokens anteriores
            // (opcional, depende de tu estrategia de seguridad)

            res.json({
                success: true,
                message: 'Contraseña actualizada exitosamente'
            });
        } catch (error) {
            next(error);
        }
    }

    // Cambiar contraseña (usuario autenticado)
    static async changePassword(req, res, next) {
        try {
            const { current_password, new_password } = req.body;
            const user = req.user;

            // Verificar contraseña actual
            const isPasswordValid = await user.comparePassword(current_password);
            if (!isPasswordValid) {
                return res.status(401).json({
                    success: false,
                    error: 'Contraseña actual incorrecta'
                });
            }

            // Actualizar contraseña
            await user.update({ password: new_password });

            // Limpiar tokens de reset por si acaso
            await user.update({
                reset_password_token: null,
                reset_password_expires: null
            });

            res.json({
                success: true,
                message: 'Contraseña actualizada exitosamente'
            });
        } catch (error) {
            next(error);
        }
    }
}

module.exports = AuthController;