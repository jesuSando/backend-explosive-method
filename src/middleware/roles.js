const roles = {
    admin: {
        can: ['read', 'write', 'delete', 'update', 'manage_users', 'manage_content']
    },
    entrenator: {
        can: ['read', 'write', 'update', 'manage_content']
    },
    user: {
        can: ['read', 'write', 'update_own', 'delete_own']
    }
};

const checkPermission = (permission) => {
    return (req, res, next) => {
        const userRole = req.user?.role || 'user';
        const rolePermissions = roles[userRole]?.can || [];
        
        if (rolePermissions.includes(permission) || rolePermissions.includes('all')) {
            return next();
        }
        
        res.status(403).json({
            success: false,
            error: `Permiso '${permission}' requerido`
        });
    };
};

module.exports = {
    roles,
    checkPermission
};