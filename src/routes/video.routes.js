const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const upload = require('../middleware/upload');
const {
  uploadVideo,
  getAllVideos,
  getVideoById,
  deleteVideo,
  streamVideo
} = require('../controllers/video.controller');

// Validación para subida de videos
const videoValidation = [
  body('title')
    .optional()
    .trim()
    .isLength({ min: 3, max: 200 })
    .withMessage('El título debe tener entre 3 y 200 caracteres'),
  body('description')
    .optional()
    .trim()
    .isLength({ max: 1000 })
    .withMessage('La descripción no puede exceder 1000 caracteres')
];

// Ruta para subir video (con validación y middleware de multer)
router.post('/upload', 
  upload.single('video'),
  videoValidation,
  uploadVideo
);

// Ruta para obtener todos los videos
router.get('/videos', getAllVideos);

// Ruta para obtener un video específico (metadata)
router.get('/videos/:id', getVideoById);

// Ruta para reproducir/descargar video (streaming)
router.get('/videos/:id/stream', streamVideo);

// Ruta para eliminar un video
router.delete('/videos/:id', deleteVideo);

module.exports = router;