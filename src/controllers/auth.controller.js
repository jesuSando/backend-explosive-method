const { User } = require('../models');
const TokenService = require('../utils/tokens');
const crypto = require('crypto');

const {Op} = require('sequelize')

class AuthController {
    static async register(req, res, next) {
        try {
            const { username, email, password, first_name, last_name } = req.body;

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

            const user = await User.create({
                username,
                email,
                password,
                first_name,
                last_name,
                verification_token: crypto.randomBytes(32).toString('hex')
            });

            const accessToken = user.generateAuthToken();
            const refreshToken = user.generateRefreshToken();

            TokenService.setTokenCookies(res, accessToken, refreshToken);

            await user.update({ last_login: new Date() });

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

    static async login(req, res, next) {
        try {
            const { email, password } = req.body;

            const user = await User.findOne({ where: { email } });

            if (!user) {
                return res.status(401).json({
                    success: false,
                    error: 'Credenciales inválidas'
                });
            }

            if (!user.is_active) {
                return res.status(403).json({
                    success: false,
                    error: 'Tu cuenta ha sido desactivada'
                });
            }

            const isPasswordValid = await user.comparePassword(password);
            if (!isPasswordValid) {
                return res.status(401).json({
                    success: false,
                    error: 'Credenciales inválidas'
                });
            }

            const accessToken = user.generateAuthToken();
            const refreshToken = user.generateRefreshToken();

            TokenService.setTokenCookies(res, accessToken, refreshToken);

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

    static async logout(req, res, next) {
        try {
            TokenService.clearTokenCookies(res);

            res.json({
                success: true,
                message: 'Logout exitoso'
            });
        } catch (error) {
            next(error);
        }
    }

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

    static async forgotPassword(req, res, next) {
        try {
            const { email } = req.body;

            const user = await User.findOne({ where: { email } });

            if (!user) {
                return res.json({
                    success: true,
                    message: 'Si el email existe, recibirás instrucciones para resetear tu contraseña'
                });
            }

            const resetToken = crypto.randomBytes(32).toString('hex');
            const resetExpires = new Date(Date.now() + 3600000);

            await user.update({
                reset_password_token: resetToken,
                reset_password_expires: resetExpires
            });

            // await sendResetPasswordEmail(user.email, resetToken);

            res.json({
                success: true,
                message: 'Si el email existe, recibirás instrucciones para resetear tu contraseña'
            });
        } catch (error) {
            next(error);
        }
    }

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

            await user.update({
                password,
                reset_password_token: null,
                reset_password_expires: null
            });

            // Invalidar todos los tokens anteriores
            res.json({
                success: true,
                message: 'Contraseña actualizada exitosamente'
            });
        } catch (error) {
            next(error);
        }
    }

    static async changePassword(req, res, next) {
        try {
            const { current_password, new_password } = req.body;
            const user = req.user;

            const isPasswordValid = await user.comparePassword(current_password);
            if (!isPasswordValid) {
                return res.status(401).json({
                    success: false,
                    error: 'Contraseña actual incorrecta'
                });
            }

            await user.update({ password: new_password });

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