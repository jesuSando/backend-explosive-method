const express = require('express');
const cors = require('cors');
const path = require('path');
const { connectDB } = require('./config/database');
const routes = require('./routes');

// Inicializar aplicación Express
const app = express();
const PORT = process.env.PORT || 3000;

// Configurar CORS
app.use(cors({
  origin: '*', // Cambiar en producción
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

// Middleware para parsear JSON
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Servir archivos estáticos (videos)
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// Registrar rutas
app.use(routes);

// Middleware para manejar errores 404
app.use((req, res) => {
  res.status(404).json({
    error: 'Ruta no encontrada',
    path: req.path,
    method: req.method
  });
});

// Middleware para manejo de errores global
app.use((err, req, res, next) => {
  console.error('Error global:', err.stack);
  
  // Error de multer (tamaño de archivo)
  if (err.code === 'LIMIT_FILE_SIZE') {
    return res.status(413).json({
      error: 'Archivo demasiado grande',
      maxSize: '500MB'
    });
  }
  
  // Error de multer (tipo de archivo)
  if (err.message && err.message.includes('Tipo de archivo no permitido')) {
    return res.status(415).json({
      error: 'Tipo de archivo no soportado',
      message: err.message
    });
  }

  res.status(500).json({
    error: 'Error interno del servidor',
    message: process.env.NODE_ENV === 'development' ? err.message : undefined
  });
});

// Función para iniciar el servidor
const startServer = async () => {
  try {
    // Conectar a la base de datos
    await connectDB();

    // Iniciar servidor
    app.listen(PORT, () => {
      console.log(`🚀 Servidor corriendo en: http://localhost:${PORT}`);
      console.log(`📁 Videos almacenados en: ${path.join(__dirname, '../uploads/videos')}`);
      console.log(`🗄️ Base de datos: ${path.join(__dirname, '../database.sqlite')}`);
      console.log('\n📋 Endpoints disponibles:');
      console.log(`  POST   http://localhost:${PORT}/api/upload`);
      console.log(`  GET    http://localhost:${PORT}/api/videos`);
      console.log(`  GET    http://localhost:${PORT}/api/videos/:id`);
      console.log(`  GET    http://localhost:${PORT}/api/videos/:id/stream`);
      console.log(`  DELETE http://localhost:${PORT}/api/videos/:id`);
      console.log(`  GET    http://localhost:${PORT}/health`);
    });
  } catch (error) {
    console.error('❌ Error al iniciar el servidor:', error);
    process.exit(1);
  }
};

// Iniciar aplicación
startServer();

module.exports = app;