const express = require('express');
const router = express.Router();
const videoRoutes = require('./video.routes');

// Health check
router.get('/health', (req, res) => {
    res.json({
        status: 'OK',
        message: 'Video Management System API',
        timestamp: new Date().toISOString(),
        version: '1.0.0'
    });
});

// API Routes
router.use('/videos', videoRoutes);

module.exports = router;