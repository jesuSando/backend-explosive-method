const jwt = require('jsonwebtoken');

class TokenService {
    // Generar access token
    static generateAccessToken(payload) {
        return jwt.sign(payload, process.env.JWT_SECRET, {
            expiresIn: process.env.JWT_EXPIRE || '1h'
        });
    }

    // Generar refresh token
    static generateRefreshToken(payload) {
        return jwt.sign(payload, process.env.REFRESH_TOKEN_SECRET, {
            expiresIn: process.env.REFRESH_TOKEN_EXPIRE || '7d'
        });
    }

    // Verificar access token
    static verifyAccessToken(token) {
        try {
            return jwt.verify(token, process.env.JWT_SECRET);
        } catch (error) {
            return null;
        }
    }

    // Verificar refresh token
    static verifyRefreshToken(token) {
        try {
            return jwt.verify(token, process.env.REFRESH_TOKEN_SECRET);
        } catch (error) {
            return null;
        }
    }

    // Decodificar token sin verificar
    static decodeToken(token) {
        return jwt.decode(token);
    }

    // Extraer token de header
    static extractTokenFromHeader(req) {
        const authHeader = req.headers.authorization;
        if (authHeader && authHeader.startsWith('Bearer ')) {
            return authHeader.substring(7);
        }
        return null;
    }

    // Establecer cookies con tokens
    static setTokenCookies(res, accessToken, refreshToken) {
        const isProduction = process.env.NODE_ENV === 'production';

        // Access token cookie
        res.cookie('access_token', accessToken, {
            httpOnly: true,
            secure: isProduction,
            sameSite: isProduction ? 'strict' : 'lax',
            maxAge: 60 * 60 * 1000 // 1 hora
        });

        // Refresh token cookie
        res.cookie('refresh_token', refreshToken, {
            httpOnly: true,
            secure: isProduction,
            sameSite: isProduction ? 'strict' : 'lax',
            maxAge: 30 * 24 * 60 * 60 * 1000 // 30 días
        });
    }

    // Limpiar cookies
    static clearTokenCookies(res) {
        res.clearCookie('access_token');
        res.clearCookie('refresh_token');
    }
}

module.exports = TokenService;