const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Video = sequelize.define('Video', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    title: {
        type: DataTypes.STRING(200),
        allowNull: false,
        validate: {
            notEmpty: true,
            len: [3, 200]
        }
    },
    description: {
        type: DataTypes.TEXT,
        allowNull: true
    },
    filename: {
        type: DataTypes.STRING(255),
        allowNull: false
    },
    original_name: {
        type: DataTypes.STRING(255),
        allowNull: false
    },
    file_path: {
        type: DataTypes.STRING(500),
        allowNull: false
    },
    file_size: {
        type: DataTypes.BIGINT,
        allowNull: false,
        comment: 'Tamaño en bytes'
    },
    duration: {
        type: DataTypes.INTEGER,
        allowNull: true,
        comment: 'Duración en segundos'
    },
    mime_type: {
        type: DataTypes.STRING(100),
        allowNull: false
    },
    status: {
        type: DataTypes.ENUM('uploaded', 'processing', 'ready', 'error'),
        defaultValue: 'uploaded'
    },
    views: {
        type: DataTypes.INTEGER,
        defaultValue: 0
    }
}, {
    tableName: 'videos',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
    hooks: {
        beforeCreate: (video) => {
            // Sanitizar nombre del archivo
            video.filename = video.filename.replace(/[^a-zA-Z0-9._-]/g, '_');
        }
    }
});

module.exports = Video;