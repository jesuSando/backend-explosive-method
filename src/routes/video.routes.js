const express = require('express');
const router = express.Router();
const upload = require('../middleware/upload');
const { videoValidation, validate } = require('../utils/validators');
const VideoController = require('../controllers/video.controller');

// Ruta para subir video
router.post('/upload', 
    upload.single('video'),
    videoValidation,
    validate(videoValidation),
    VideoController.uploadVideo
);

// Ruta para obtener todos los videos
router.get('/videos', VideoController.getAllVideos);

// Ruta para obtener estadísticas
router.get('/videos/stats', VideoController.getStats);

// Ruta para obtener un video específico
router.get('/videos/:id', VideoController.getVideoById);

// Ruta para actualizar video
router.put('/videos/:id', 
    videoValidation,
    validate(videoValidation),
    VideoController.updateVideo
);

// Ruta para stream video
router.get('/videos/:id/stream', VideoController.streamVideo);

// Ruta para eliminar video
router.delete('/videos/:id', VideoController.deleteVideo);

module.exports = router;