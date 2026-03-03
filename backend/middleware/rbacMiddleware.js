/**
 * RBAC Middleware Suite
 * Comprehensive role-based access control with vendor data isolation
 */

const authorizeRoles = require('./authorizeRoles');
const { applyVendorFilter } = require('./vendorFilter');

/**
 * authorizeVendor()
 * Middleware that ensures:
 * 1. User is authenticated
 * 2. User has 'vendor' role
 * 3. User has a valid vendorId or vendor type attached
 * 
 * Usage:
 * router.post('/items', authMiddleware, authorizeVendor(), vendorItemController.create);
 */
function authorizeVendor() {
    return (req, res, next) => {
        if (!req.user || !req.user.role) {
            return res.status(401).json({ 
                success: false,
                message: 'Authentication required' 
            });
        }

        if (req.user.role !== 'vendor') {
            return res.status(403).json({ 
                success: false,
                message: 'This action requires vendor privileges' 
            });
        }

        if (!req.user.vendorId && !req.user.type && !req.user.vendorType) {
            return res.status(403).json({ 
                success: false,
                message: 'Vendor account is not properly configured' 
            });
        }

        next();
    };
}

/**
 * authorizeAdmin()
 * Middleware that ensures user has admin role.
 * 
 * Usage:
 * router.post('/users/approve-vendor', authMiddleware, authorizeAdmin(), approveVendor);
 */
function authorizeAdmin() {
    return authorizeRoles('admin');
}

/**
 * authorizeAdminOrVendor()
 * Middleware that allows both admin and vendor roles.
 * Useful for resources that both can manage.
 * 
 * Usage:
 * router.get('/orders', authMiddleware, authorizeAdminOrVendor(), getOrders);
 */
function authorizeAdminOrVendor() {
    return authorizeRoles('admin', 'vendor');
}

/**
 * authorizeStudent()
 * Middleware that ensures user has student role.
 * 
 * Usage:
 * router.post('/orders', authMiddleware, authorizeStudent(), createOrder);
 */
function authorizeStudent() {
    return authorizeRoles('student');
}

/**
 * authorizeVendorType(allowedTypes)
 * Middleware that restricts vendor access to specific vendor types.
 * Ensures canteen vendors only access canteen resources and
 * stationery vendors only access stationery resources.
 * 
 * Admins can access all types. Vendors are restricted to their assigned type.
 * 
 * Usage:
 * router.post('/products', authMiddleware, authorizeVendor(), authorizeVendorType('stationery'), createProduct);
 * router.get('/products/canteen', authorizeVendorType('canteen'), getCanteenProducts);
 */
function authorizeVendorType(...allowedTypes) {
    return (req, res, next) => {
        const requestedType = req.body?.type || req.params?.type || req.query?.type;
        
        // If no type is specified in the request, allow it to pass
        if (!requestedType) {
            return next();
        }

        // Admins can access any vendor type
        if (req.user && req.user.role === 'admin') {
            return next();
        }

        // Vendors can only access their own vendor type
        if (req.user && req.user.role === 'vendor') {
            const userVendorType = req.user.type || req.user.vendorType;
            
            if (!allowedTypes.includes(requestedType)) {
                return res.status(403).json({ 
                    success: false,
                    message: `This endpoint only accepts vendor types: ${allowedTypes.join(', ')}` 
                });
            }

            if (requestedType !== userVendorType) {
                return res.status(403).json({ 
                    success: false,
                    message: `Vendors can only access their assigned vendor type. You are assigned to: ${userVendorType}` 
                });
            }
        }

        next();
    };
}

/**
 * Middleware collection for easy import
 */
module.exports = {
    authorizeVendor,
    authorizeAdmin,
    authorizeAdminOrVendor,
    authorizeStudent,
    authorizeVendorType,
    applyVendorFilter,
    authorizeRoles
};
