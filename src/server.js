const express = require('express');
const cors = require('cors');
const path = require('path');
const cookieParser = require('cookie-parser');
require('dotenv').config();

const sequelize = require('./src/config/db');
const routes = require('./src/routes');
const errorHandler = require('./src/middleware/errorHandler');
const { User, Video } = require('./src/models');

const app = express();
const PORT = process.env.PORT || 5000;

// Configurar CORS
const allowedOrigins = process.env.ALLOWED_ORIGINS?.split(',') || ['http://localhost:3000'];
app.use(cors({
    origin: function (origin, callback) {
        // Permitir requests sin origin (como mobile apps o curl)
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

// Middleware para preflight requests
app.options('*', cors());

// Middleware
app.use(cookieParser());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Servir archivos estáticos
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Rutas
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

// 404 Handler
app.use((req, res) => {
    res.status(404).json({
        success: false,
        error: 'Ruta no encontrada',
        path: req.path,
        method: req.method,
        timestamp: new Date().toISOString()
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

            // Crear usuario admin por defecto si no existe (solo en desarrollo)
            try {
                const adminExists = await User.findOne({ where: { email: 'admin@example.com' } });
                if (!adminExists) {
                    const bcrypt = require('bcryptjs');
                    const adminPassword = await bcrypt.hash('admin123', 10);
                    await User.create({
                        username: 'admin',
                        email: 'admin@example.com',
                        password: adminPassword,
                        first_name: 'Admin',
                        last_name: 'User',
                        role: 'admin',
                        is_verified: true,
                        is_active: true
                    });
                    console.log('👑 Usuario admin creado: admin@example.com / admin123');
                }
            } catch (error) {
                console.log('⚠️  No se pudo crear usuario admin:', error.message);
            }
        }

        // Iniciar servidor
        app.listen(PORT, () => {
            console.log(`🚀 Servidor corriendo en: http://localhost:${PORT}`);
            console.log(`📁 Archivos estáticos en: ${path.join(__dirname, 'uploads')}`);
            console.log(`🗄️  Base de datos: ${process.env.DB_NAME}@${process.env.DB_HOST}`);
            console.log(`🌍 Entorno: ${process.env.NODE_ENV}`);
            console.log(`🔒 Modo seguro: ${process.env.NODE_ENV === 'production' ? 'Activado' : 'Desactivado'}`);

            console.log('\n📋 Endpoints principales:');
            console.log(`  🔐 Auth:`);
            console.log(`    POST   http://localhost:${PORT}/api/auth/register`);
            console.log(`    POST   http://localhost:${PORT}/api/auth/login`);
            console.log(`    GET    http://localhost:${PORT}/api/auth/profile`);
            console.log(`    POST   http://localhost:${PORT}/api/auth/logout`);
            console.log(`  👤 Users:`);
            console.log(`    GET    http://localhost:${PORT}/api/users/me`);
            console.log(`    PUT    http://localhost:${PORT}/api/users/profile`);
            console.log(`    PUT    http://localhost:${PORT}/api/users/avatar`);
            console.log(`  🎬 Videos:`);
            console.log(`    POST   http://localhost:${PORT}/api/videos/upload`);
            console.log(`    GET    http://localhost:${PORT}/api/videos`);
            console.log(`    GET    http://localhost:${PORT}/api/videos/me`);
            console.log(`    GET    http://localhost:${PORT}/api/videos/:id/stream`);
            console.log(`  📊 Health:`);
            console.log(`    GET    http://localhost:${PORT}/api/health`);
            console.log(`    GET    http://localhost:${PORT}/`);
        });
    } catch (error) {
        console.error('❌ Error al iniciar el servidor:', error);
        process.exit(1);
    }
}

startServer();

module.exports = app;