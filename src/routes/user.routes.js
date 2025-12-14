const express = require('express');
const router = express.Router();
const UserController = require('../controllers/user.controller');
const AuthMiddleware = require('../middleware/auth');
const { checkPermission } = require('../middleware/roles');
const upload = require('../middleware/upload');
const {
    updateProfileValidation,
    validate
} = require('../utils/validators');

// Configurar multer para avatares
const multer = require('multer');
const path = require('path');
const fs = require('fs-extra');

const avatarStorage = multer.diskStorage({
    destination: (req, file, cb) => {
        const uploadsDir = path.join(__dirname, '../../uploads/avatars');
        fs.ensureDirSync(uploadsDir);
        cb(null, uploadsDir);
    },
    filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        const ext = path.extname(file.originalname).toLowerCase();
        cb(null, `avatar-${uniqueSuffix}${ext}`);
    }
});

const avatarUpload = multer({
    storage: avatarStorage,
    fileFilter: (req, file, cb) => {
        const allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
        if (allowedTypes.includes(file.mimetype)) {
            cb(null, true);
        } else {
            cb(new Error('Solo se permiten imágenes (JPEG, PNG, GIF, WebP)'), false);
        }
    },
    limits: {
        fileSize: 5 * 1024 * 1024 // 5MB
    }
});

// Rutas protegidas
router.get('/me',
    AuthMiddleware.authenticate,
    UserController.getUserStats
);

router.put('/profile',
    AuthMiddleware.authenticate,
    updateProfileValidation,
    validate(updateProfileValidation),
    UserController.updateProfile
);

router.put('/avatar',
    AuthMiddleware.authenticate,
    avatarUpload.single('avatar'),
    UserController.updateAvatar
);

router.delete('/account',
    AuthMiddleware.authenticate,
    UserController.deleteAccount
);

// Rutas de administración (solo admin)
router.get('/',
    AuthMiddleware.authenticate,
    AuthMiddleware.authorize('admin'),
    UserController.getAllUsers
);

router.get('/:id',
    AuthMiddleware.authenticate,
    AuthMiddleware.isOwner,
    UserController.getUserById
);

router.put('/:id/role',
    AuthMiddleware.authenticate,
    AuthMiddleware.authorize('admin'),
    UserController.updateUserRole
);

module.exports = router;