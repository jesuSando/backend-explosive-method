# Video Explosive Method System API
## Descripción
Video Explosive Method System API es un backend robusto y escalable construido con Node.js, Express, MySQL y Sequelize ORM, diseñado para gestionar la subida, almacenamiento, reproducción y administración de archivos de video con un sistema completo de autenticación y autorización.

Este sistema permite a los usuarios registrarse, subir videos, gestionar su contenido y acceder a funcionalidades avanzadas como streaming adaptativo, control de permisos y estadísticas detalladas.

## Características Principales
- Autenticación y Seguridad
- Registro de usuarios con validación de datos
- Login/Logout con JWT (JSON Web Tokens)
- Refresh tokens automáticos
- Cookies HTTP-only para mayor seguridad
- Roles de usuario (user, entrenator, admin)
- Verificación de email

## Gestión de Videos
- Subida de videos con validación de tipos y tamaño (hasta 500MB)
- Streaming con soporte para range headers (reproducción parcial)
- Videos públicos/privados
- Control de acceso granular (owner/admin only)
- Incremento automático de vistas
- Metadatos completos (título, descripción, duración, etc.)
- Thumbnails automáticas (estructura lista para implementar)

## Gestión de Usuarios
- Perfil de usuario personalizable
- Avatar personalizado
- Estadísticas de actividad (videos subidos, vistas totales)
- Administración de usuarios (solo admin)
- Activación/desactivación de cuentas
- Eliminación segura de cuentas

## Funcionalidades Avanzadas
- Paginación en todos los listados

- Búsqueda de videos por título y descripción

- Filtros por usuario, visibilidad, etc.

- Estadísticas del sistema y por usuario

- Middleware de errores centralizado

- Validación de datos con express-validator

- CORS configurable para múltiples orígenes


## Estructura Actual
```
video-backend/
├── src/
│   ├── config/
│   │   └── db.js
│   ├── controllers/
│   │   └── video.controller.js
│   ├── middleware/
│   │   ├── auth.js
│   │   ├── errorHandler.js
│   │   └── upload.js
│   ├── models/
│   │   ├── index.js
│   │   └── Video.js
│   ├── routes/
│   │   ├── index.js
│   │   └── video.routes.js
│   └── utils/
│       └── validators.js
├── uploads/
│   └── videos/
├── .env
├── .env.example
├── package.json
└── server.js
```