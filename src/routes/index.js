const express = require('express');
const router = express.Router();
const authRoutes = require('./auth.routes');
const userRoutes = require('./user.routes');
const videoRoutes = require('./video.routes');

// Health check
router.get('/health', (req, res) => {
    res.json({
        status: 'OK',
        message: 'Video Management System API',
        timestamp: new Date().toISOString(),
        version: '1.0.0',
        endpoints: {
            auth: '/auth/*',
            users: '/users/*',
            videos: '/videos/*'
        }
    });
});

// Rutas de API
router.use('/auth', authRoutes);
router.use('/users', userRoutes);
router.use('/videos', videoRoutes);

module.exports = router;