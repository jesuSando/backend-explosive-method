const express = require('express');
const router = express.Router();
const AuthController = require('../controllers/auth.controller');
const AuthMiddleware = require('../middleware/auth');
const {
    registerValidation,
    loginValidation,
    changePasswordValidation,
    validate
} = require('../utils/validators');

// Rutas públicas
router.post('/register',
    registerValidation,
    validate(registerValidation),
    AuthController.register
);

router.post('/login',
    loginValidation,
    validate(loginValidation),
    AuthController.login
);

router.post('/forgot-password',
    AuthController.forgotPassword
);

router.post('/reset-password/:token',
    AuthController.resetPassword
);

router.get('/verify-email/:token',
    AuthController.verifyEmail
);

// Ruta para refrescar tokens
router.post('/refresh',
    AuthMiddleware.refreshToken,
    AuthController.refreshTokens
);

// Rutas protegidas
router.post('/logout',
    AuthMiddleware.authenticate,
    AuthController.logout
);

router.get('/profile',
    AuthMiddleware.authenticate,
    AuthController.getProfile
);

router.post('/change-password',
    AuthMiddleware.authenticate,
    changePasswordValidation,
    validate(changePasswordValidation),
    AuthController.changePassword
);

module.exports = router;