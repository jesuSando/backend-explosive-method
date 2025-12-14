const express = require('express');
const router = express.Router();
const videoRoutes = require('./video.routes');

// API Routes
router.use('/api', videoRoutes);

// Health check endpoint
router.get('/health', (req, res) => {
  res.status(200).json({ 
    status: 'OK', 
    timestamp: new Date().toISOString(),
    service: 'Video Management System API'
  });
});

module.exports = router;