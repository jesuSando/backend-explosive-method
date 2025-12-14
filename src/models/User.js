const { DataTypes } = require('sequelize');
const bcrypt = require('bcryptjs');
const sequelize = require('../config/db');

const User = sequelize.define('User', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    username: {
        type: DataTypes.STRING(50),
        allowNull: false,
        unique: {
            msg: 'El nombre de usuario ya está en uso'
        },
        validate: {
            notEmpty: {
                msg: 'El nombre de usuario es requerido'
            },
            len: {
                args: [3, 50],
                msg: 'El nombre de usuario debe tener entre 3 y 50 caracteres'
            },
            is: {
                args: /^[a-zA-Z0-9_]+$/,
                msg: 'El nombre de usuario solo puede contener letras, números y guiones bajos'
            }
        }
    },
    email: {
        type: DataTypes.STRING(100),
        allowNull: false,
        unique: {
            msg: 'El email ya está registrado'
        },
        validate: {
            notEmpty: {
                msg: 'El email es requerido'
            },
            isEmail: {
                msg: 'Debe ser un email válido'
            }
        }
    },
    password: {
        type: DataTypes.STRING(255),
        allowNull: false,
        validate: {
            notEmpty: {
                msg: 'La contraseña es requerida'
            },
            len: {
                args: [6, 100],
                msg: 'La contraseña debe tener al menos 6 caracteres'
            }
        }
    },
    first_name: {
        type: DataTypes.STRING(50),
        allowNull: true
    },
    last_name: {
        type: DataTypes.STRING(50),
        allowNull: true
    },
    avatar: {
        type: DataTypes.STRING(500),
        allowNull: true
    },
    role: {
        type: DataTypes.ENUM('user', 'admin', 'entrenator'),
        defaultValue: 'user'
    },
    is_active: {
        type: DataTypes.BOOLEAN,
        defaultValue: true
    },
    is_verified: {
        type: DataTypes.BOOLEAN,
        defaultValue: false
    },
    verification_token: {
        type: DataTypes.STRING(255),
        allowNull: true
    },
    reset_password_token: {
        type: DataTypes.STRING(255),
        allowNull: true
    },
    reset_password_expires: {
        type: DataTypes.DATE,
        allowNull: true
    },
    last_login: {
        type: DataTypes.DATE,
        allowNull: true
    }
}, {
    tableName: 'users',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
    hooks: {
        beforeCreate: async (user) => {
            if (user.password) {
                user.password = await bcrypt.hash(user.password, 10);
            }
        },
        beforeUpdate: async (user) => {
            if (user.changed('password')) {
                user.password = await bcrypt.hash(user.password, 10);
            }
        }
    }
});

// Método de instancia para comparar contraseñas
User.prototype.comparePassword = async function (candidatePassword) {
    return await bcrypt.compare(candidatePassword, this.password);
};

// Método para generar un JWT
User.prototype.generateAuthToken = function () {
    const jwt = require('jsonwebtoken');
    return jwt.sign(
        {
            id: this.id,
            username: this.username,
            email: this.email,
            role: this.role
        },
        process.env.JWT_SECRET,
        { expiresIn: process.env.JWT_EXPIRE }
    );
};

// Método para generar refresh token
User.prototype.generateRefreshToken = function () {
    const jwt = require('jsonwebtoken');
    return jwt.sign(
        { id: this.id },
        process.env.REFRESH_TOKEN_SECRET,
        { expiresIn: process.env.REFRESH_TOKEN_EXPIRE }
    );
};

// Método para obtener datos públicos del usuario
User.prototype.getPublicProfile = function () {
    const { password, verification_token, reset_password_token, reset_password_expires, ...publicData } = this.toJSON();
    return publicData;
};

module.exports = User;