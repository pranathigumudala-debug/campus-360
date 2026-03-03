/**
 * applyVendorFilter(req, baseQuery)
 * Enforces vendor data isolation for non-admin users.
 * 
 * For vendors: Filters queries to only return data linked to their vendorId/vendor type
 * For admins: Returns unfiltered query
 * For students: Returns unfiltered query (used in read-only contexts)
 * 
 * Usage:
 * const query = applyVendorFilter(req, { status: 'completed' });
 * const orders = await Order.find(query);
 */
function applyVendorFilter(req, baseQuery = {}) {
    if (!req.user) return baseQuery;

    // Admins can access all data - no filtering
    if (req.user.role === 'admin') {
        return baseQuery;
    }

    // Vendors can only access their own vendor's data
    if (req.user.role === 'vendor') {
        const vendorIdentifier = req.user.vendorId || req.user.type || req.user.vendorType || null;
        if (vendorIdentifier) {
            // Support both _id-based and type-based vendor filtering
            return {
                ...baseQuery,
                $or: [
                    { vendor: vendorIdentifier },
                    { vendorId: vendorIdentifier },
                    { vendorType: vendorIdentifier }
                ]
            };
        }
    }

    // Students and others return base query as-is
    return baseQuery;
}

/**
 * ensureVendorOwnership(req, vendorField = 'vendor')
 * Middleware to ensure a user can only access/modify resources they own.
 * Used for fine-grained control on specific resources.
 * 
 * Returns a check function that validates ownership before allowing access.
 */
function ensureVendorOwnership(vendorField = 'vendor') {
    return (document) => (req) => {
        if (!req.user) return false;
        
        // Admins can access anything
        if (req.user.role === 'admin') return true;
        
        // Vendors can only access their own data
        if (req.user.role === 'vendor') {
            const docVendor = document[vendorField];
            const userVendor = req.user.vendorId || req.user.type || req.user.vendorType;
            return docVendor === userVendor || docVendor?.toString() === userVendor?.toString();
        }
        
        return false;
    };
}

module.exports = { 
    applyVendorFilter,
    ensureVendorOwnership
};
