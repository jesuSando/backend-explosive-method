const express = require('express');
const cors = require('cors');
const path = require('path');
const cookieParser = require('cookie-parser');
require('dotenv').config();

const sequelize = require('./config/db');
const routes = require('./routes');
const errorHandler = require('./middleware/errorHandler');

const app = express();
const PORT = process.env.PORT || 5000;

// Configurar CORS
const allowedOrigins = process.env.ALLOWED_ORIGINS?.split(',') || [];
app.use(cors({
    origin: (origin, callback) => {
        if (!origin || allowedOrigins.includes(origin)) {
            callback(null, true);
        } else {
            callback(new Error('Not allowed by CORS'));
        }
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization']
}));

// Middleware
app.use(cookieParser());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Servir archivos estáticos
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Rutas
app.use('/api', routes);

// Ruta de prueba
app.get('/', (req, res) => {
    res.json({
        message: 'Video Management API',
        version: '1.0.0',
        endpoints: {
            upload: 'POST /api/videos/upload',
            getVideos: 'GET /api/videos',
            getVideo: 'GET /api/videos/:id',
            streamVideo: 'GET /api/videos/:id/stream',
            updateVideo: 'PUT /api/videos/:id',
            deleteVideo: 'DELETE /api/videos/:id',
            stats: 'GET /api/videos/stats',
            health: 'GET /api/health'
        }
    });
});

// 404 Handler
app.use((req, res) => {
    res.status(404).json({
        success: false,
        error: 'Ruta no encontrada',
        path: req.path,
        method: req.method
    });
});

// Error Handler
app.use(errorHandler);

// Iniciar servidor
async function startServer() {
    try {
        // Conectar a la base de datos
        await sequelize.authenticate();
        console.log('✅ Conexión a MySQL establecida');

        // Sincronizar modelos
        if (process.env.NODE_ENV === 'development') {
            await sequelize.sync({ alter: true });
            console.log('✅ Modelos sincronizados');
        }

        // Iniciar servidor
        app.listen(PORT, () => {
            console.log(`🚀 Servidor corriendo en: http://localhost:${PORT}`);
            console.log(`📁 Archivos estáticos en: ${path.join(__dirname, 'uploads/videos')}`);
            console.log(`🗄️ Base de datos: ${process.env.DB_NAME}`);
            console.log(`🌍 Entorno: ${process.env.NODE_ENV}`);
            console.log('\n📋 Endpoints disponibles:');
            console.log(`  POST   http://localhost:${PORT}/api/videos/upload`);
            console.log(`  GET    http://localhost:${PORT}/api/videos`);
            console.log(`  GET    http://localhost:${PORT}/api/videos/:id`);
            console.log(`  GET    http://localhost:${PORT}/api/videos/:id/stream`);
            console.log(`  PUT    http://localhost:${PORT}/api/videos/:id`);
            console.log(`  DELETE http://localhost:${PORT}/api/videos/:id`);
            console.log(`  GET    http://localhost:${PORT}/api/videos/stats`);
            console.log(`  GET    http://localhost:${PORT}/api/health`);
        });
    } catch (error) {
        console.error('❌ Error al iniciar el servidor:', error);
        process.exit(1);
    }
}

startServer();

module.exports = app;