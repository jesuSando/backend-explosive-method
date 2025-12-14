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

const allowedOrigins = process.env.ALLOWED_ORIGINS?.split(',') || ['http://localhost:3000'];
app.use(cors({
    origin: function (origin, callback) {
        if (!origin) return callback(null, true);

        if (allowedOrigins.indexOf(origin) === -1) {
            const msg = `El origen ${origin} no tiene permiso para acceder a este recurso.`;
            console.error(msg);
            return callback(new Error(msg), false);
        }
        return callback(null, true);
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS', 'PATCH'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'Accept']
}));

app.options('*', cors());

app.use(cookieParser());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Servir archivos estáticos
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

app.use('/api', routes);

// Ruta de bienvenida
app.get('/', (req, res) => {
    res.json({
        message: '🎬 Video Management API',
        version: '2.0.0',
        description: 'API para gestión de videos con autenticación JWT',
        documentation: 'Consulte la documentación para más detalles',
        endpoints: {
            auth: {
                register: 'POST /api/auth/register',
                login: 'POST /api/auth/login',
                profile: 'GET /api/auth/profile',
                logout: 'POST /api/auth/logout'
            },
            users: {
                profile: 'GET /api/users/me',
                updateProfile: 'PUT /api/users/profile',
                updateAvatar: 'PUT /api/users/avatar'
            },
            videos: {
                upload: 'POST /api/videos/upload',
                list: 'GET /api/videos',
                getVideo: 'GET /api/videos/:id',
                stream: 'GET /api/videos/:id/stream',
                myVideos: 'GET /api/videos/me',
                stats: 'GET /api/videos/stats'
            }
        }
    });
});

app.use((req, res) => {
    res.status(404).json({
        success: false,
        error: 'Ruta no encontrada',
        path: req.path,
        method: req.method,
        timestamp: new Date().toISOString()
    });
});

app.use(errorHandler);

async function startServer() {
    try {
        await sequelize.authenticate();
        if (process.env.NODE_ENV === 'development') {
            await sequelize.sync({ alter: true });
            console.log(' Modelos sincronizados');
        }

        // Iniciar servidor
        app.listen(PORT, () => {
            console.log(`Servidor corriendo en puerto ${PORT}`);
            console.log(`Archivos estáticos en: ${path.join(__dirname, 'uploads')}`);
            console.log(`Entorno: ${process.env.NODE_ENV}`);
        });
    } catch (error) {
        console.error('Error al iniciar el servidor:', error);
        process.exit(1);
    }
}

startServer();

module.exports = app;