const errorHandler = (err, req, res, next) => {
    console.error('Error:', err.stack);

    // Error de multer (tamaño de archivo)
    if (err.code === 'LIMIT_FILE_SIZE') {
        const maxSizeMB = (parseInt(process.env.MAX_FILE_SIZE) || 500 * 1024 * 1024) / (1024 * 1024);
        return res.status(413).json({
            success: false,
            error: 'Archivo demasiado grande',
            maxSize: `${maxSizeMB}MB`
        });
    }

    // Error de multer (tipo de archivo)
    if (err.message && err.message.includes('Tipo de archivo no permitido')) {
        return res.status(415).json({
            success: false,
            error: 'Tipo de archivo no soportado',
            allowedTypes: process.env.ALLOWED_VIDEO_TYPES?.split(',')
        });
    }

    // Error de validación
    if (err.name === 'SequelizeValidationError') {
        const errors = err.errors.map(e => ({
            field: e.path,
            message: e.message
        }));
        return res.status(400).json({
            success: false,
            error: 'Error de validación',
            errors
        });
    }

    // Error por defecto
    res.status(err.status || 500).json({
        success: false,
        error: err.message || 'Error interno del servidor',
        ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
    });
};

module.exports = errorHandler;