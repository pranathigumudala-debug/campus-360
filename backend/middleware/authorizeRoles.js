/**
 * authorizeRoles(...roles)
 * Middleware factory that allows only users with specified roles.
 * 
 * Usage:
 * router.post('/', authMiddleware, authorizeRoles('admin', 'vendor'), (req, res) => {...})
 */
module.exports = function authorizeRoles(...roles) {
    return (req, res, next) => {
        if (!req.user || !req.user.role) {
            return res.status(401).json({ 
                success: false,
                message: 'Authentication required' 
            });
        }

        if (!roles.includes(req.user.role)) {
            return res.status(403).json({ 
                success: false,
                message: `Forbidden: This action requires one of these roles: ${roles.join(', ')}` 
            });
        }

        next();
    };
};
