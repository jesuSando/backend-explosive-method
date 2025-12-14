const { body, validationResult } = require('express-validator');

// Validaciones para autenticación
const registerValidation = [
    body('username')
        .trim()
        .isLength({ min: 3, max: 50 })
        .withMessage('El nombre de usuario debe tener entre 3 y 50 caracteres')
        .matches(/^[a-zA-Z0-9_]+$/)
        .withMessage('El nombre de usuario solo puede contener letras, números y guiones bajos'),

    body('email')
        .trim()
        .isEmail()
        .withMessage('Debe ser un email válido')
        .normalizeEmail(),

    body('password')
        .isLength({ min: 6 })
        .withMessage('La contraseña debe tener al menos 6 caracteres')
        .matches(/\d/)
        .withMessage('La contraseña debe contener al menos un número'),

    body('confirm_password')
        .custom((value, { req }) => {
            if (value !== req.body.password) {
                throw new Error('Las contraseñas no coinciden');
            }
            return true;
        }),

    body('first_name')
        .optional()
        .trim()
        .isLength({ max: 50 })
        .withMessage('El nombre no puede exceder 50 caracteres'),

    body('last_name')
        .optional()
        .trim()
        .isLength({ max: 50 })
        .withMessage('El apellido no puede exceder 50 caracteres')
];

const loginValidation = [
    body('email')
        .trim()
        .isEmail()
        .withMessage('Debe proporcionar un email válido')
        .normalizeEmail(),

    body('password')
        .notEmpty()
        .withMessage('La contraseña es requerida')
];

const updateProfileValidation = [
    body('username')
        .optional()
        .trim()
        .isLength({ min: 3, max: 50 })
        .withMessage('El nombre de usuario debe tener entre 3 y 50 caracteres'),

    body('email')
        .optional()
        .trim()
        .isEmail()
        .withMessage('Debe ser un email válido')
        .normalizeEmail(),

    body('first_name')
        .optional()
        .trim()
        .isLength({ max: 50 })
        .withMessage('El nombre no puede exceder 50 caracteres'),

    body('last_name')
        .optional()
        .trim()
        .isLength({ max: 50 })
        .withMessage('El apellido no puede exceder 50 caracteres')
];

const changePasswordValidation = [
    body('current_password')
        .notEmpty()
        .withMessage('La contraseña actual es requerida'),

    body('new_password')
        .isLength({ min: 6 })
        .withMessage('La nueva contraseña debe tener al menos 6 caracteres')
        .matches(/\d/)
        .withMessage('La nueva contraseña debe contener al menos un número'),

    body('confirm_password')
        .custom((value, { req }) => {
            if (value !== req.body.new_password) {
                throw new Error('Las contraseñas no coinciden');
            }
            return true;
        })
];

// Validaciones para videos (actualizadas)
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
        .withMessage('La descripción no puede exceder 1000 caracteres'),
    body('is_public')
        .optional()
        .isBoolean()
        .withMessage('is_public debe ser un valor booleano')
];

// Middleware de validación
const validate = (validations) => {
    return async (req, res, next) => {
        await Promise.all(validations.map(validation => validation.run(req)));

        const errors = validationResult(req);
        if (errors.isEmpty()) {
            return next();
        }

        res.status(400).json({
            success: false,
            errors: errors.array()
        });
    };
};

module.exports = {
    registerValidation,
    loginValidation,
    updateProfileValidation,
    changePasswordValidation,
    videoValidation,
    validate
};