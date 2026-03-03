/**
 * Admin Routes
 * Endpoints for platform administrators
 * 
 * Admin privileges:
 * - Vendor management (create, approve, suspend)
 * - User management (view, deactivate, status changes)
 * - Platform-wide analytics
 * - Audit logs and monitoring
 * 
 * All endpoints require: auth + admin role
 */

const express = require('express');
const authMiddleware = require('../middleware/auth');
const { authorizeAdmin } = require('../middleware/rbacMiddleware');
const User = require('../models/User');
const Vendor = require('../models/Vendor');
const Order = require('../models/Order');
const router = express.Router();

// ============================================================
// USER MANAGEMENT
// ============================================================

/**
 * GET /admin/users
 * Fetch all users with optional filtering
 */
router.get('/users', authMiddleware, authorizeAdmin(), async (req, res) => {
    try {
        const { role, search, page = 1, limit = 20 } = req.query;
        
        let query = {};
        if (role) query.role = role;
        if (search) {
            query.$or = [
                { name: { $regex: search, $options: 'i' } },
                { email: { $regex: search, $options: 'i' } }
            ];
        }

        const skip = (page - 1) * limit;
        const users = await User.find(query)
            .select('-password')
            .limit(parseInt(limit))
            .skip(skip)
            .sort({ createdAt: -1 });

        const total = await User.countDocuments(query);

        res.json({
            success: true,
            data: users,
            pagination: {
                total,
                page: parseInt(page),
                limit: parseInt(limit),
                pages: Math.ceil(total / limit)
            }
        });
    } catch (err) {
        console.error('Error fetching users:', err);
        res.status(500).json({ 
            success: false, 
            message: 'Server error',
            error: err.message 
        });
    }
});

/**
 * GET /admin/users/:userId
 * Fetch detailed user information
 */
router.get('/users/:userId', authMiddleware, authorizeAdmin(), async (req, res) => {
    try {
        const user = await User.findById(req.params.userId)
            .select('-password')
            .populate('vendorId');

        if (!user) {
            return res.status(404).json({ 
                success: false,
                message: 'User not found' 
            });
        }

        res.json({
            success: true,
            data: user
        });
    } catch (err) {
        console.error('Error fetching user:', err);
        res.status(500).json({ 
            success: false, 
            message: 'Server error',
            error: err.message 
        });
    }
});

/**
 * PUT /admin/users/:userId/status
 * Update user active/inactive status
 */
router.put('/users/:userId/status', authMiddleware, authorizeAdmin(), async (req, res) => {
    try {
        const { active } = req.body;

        if (typeof active !== 'boolean') {
            return res.status(400).json({ 
                success: false,
                message: 'Invalid status value' 
            });
        }

        const user = await User.findByIdAndUpdate(
            req.params.userId,
            { active },
            { new: true }
        ).select('-password');

        if (!user) {
            return res.status(404).json({ 
                success: false,
                message: 'User not found' 
            });
        }

        res.json({
            success: true,
            message: `User ${active ? 'activated' : 'deactivated'} successfully`,
            data: user
        });
    } catch (err) {
        console.error('Error updating user status:', err);
        res.status(500).json({ 
            success: false, 
            message: 'Server error',
            error: err.message 
        });
    }
});

// ============================================================
// VENDOR MANAGEMENT
// ============================================================

/**
 * GET /admin/vendors
 * Fetch all vendors with status
 */
router.get('/vendors', authMiddleware, authorizeAdmin(), async (req, res) => {
    try {
        const vendors = await Vendor.find()
            .populate({
                path: 'owner',
                select: 'name email active',
                from: 'users'
            })
            .sort({ type: 1 });

        res.json({
            success: true,
            data: vendors
        });
    } catch (err) {
        console.error('Error fetching vendors:', err);
        res.status(500).json({ 
            success: false, 
            message: 'Server error',
            error: err.message 
        });
    }
});

/**
 * PUT /admin/vendors/:vendorId/status
 * Update vendor availability/status
 */
router.put('/vendors/:vendorId/status', authMiddleware, authorizeAdmin(), async (req, res) => {
    try {
        const { isAvailable } = req.body;

        if (typeof isAvailable !== 'boolean') {
            return res.status(400).json({ 
                success: false,
                message: 'Invalid status value' 
            });
        }

        const vendor = await Vendor.findByIdAndUpdate(
            req.params.vendorId,
            { isAvailable },
            { new: true }
        );

        if (!vendor) {
            return res.status(404).json({ 
                success: false,
                message: 'Vendor not found' 
            });
        }

        res.json({
            success: true,
            message: `Vendor ${isAvailable ? 'enabled' : 'disabled'} successfully`,
            data: vendor
        });
    } catch (err) {
        console.error('Error updating vendor status:', err);
        res.status(500).json({ 
            success: false, 
            message: 'Server error',
            error: err.message 
        });
    }
});

// ============================================================
// PLATFORM ANALYTICS
// ============================================================

/**
 * GET /admin/analytics/dashboard
 * Fetch platform-wide analytics
 */
router.get('/analytics/dashboard', authMiddleware, authorizeAdmin(), async (req, res) => {
    try {
        const { period = 'all' } = req.query;

        // Calculate date range based on period
        let dateFilter = {};
        if (period !== 'all') {
            const now = new Date();
            const periodMap = {
                'today': 0,
                'week': 7,
                'month': 30,
                'quarter': 90,
                'year': 365
            };
            const days = periodMap[period] || 30;
            const startDate = new Date(now.getTime() - days * 24 * 60 * 60 * 1000);
            dateFilter = { createdAt: { $gte: startDate } };
        }

        // Total users by role
        const userStats = await User.aggregate([
            { $match: { ...dateFilter } },
            { $group: { 
                _id: '$role', 
                count: { $sum: 1 } 
            }}
        ]);

        // Total orders and revenue
        const orderStats = await Order.aggregate([
            { $match: { ...dateFilter } },
            { $group: {
                _id: null,
                totalOrders: { $sum: 1 },
                totalRevenue: { $sum: '$totalAmount' },
                avgOrderValue: { $avg: '$totalAmount' }
            }}
        ]);

        // Orders by vendor
        const vendorStats = await Order.aggregate([
            { $match: { ...dateFilter } },
            { $group: {
                _id: '$vendor',
                orders: { $sum: 1 },
                revenue: { $sum: '$totalAmount' }
            }},
            { $sort: { revenue: -1 } }
        ]);

        res.json({
            success: true,
            data: {
                period,
                users: userStats,
                orders: orderStats[0] || { totalOrders: 0, totalRevenue: 0, avgOrderValue: 0 },
                vendorPerformance: vendorStats
            }
        });
    } catch (err) {
        console.error('Error fetching analytics:', err);
        res.status(500).json({ 
            success: false, 
            message: 'Server error',
            error: err.message 
        });
    }
});

/**
 * GET /admin/analytics/orders
 * Fetch order analytics and trends
 */
router.get('/analytics/orders', authMiddleware, authorizeAdmin(), async (req, res) => {
    try {
        const { vendor, status } = req.query;

        let query = {};
        if (vendor) query.vendor = vendor;
        if (status) query.status = status;

        const orders = await Order.find(query)
            .populate('userId', 'name email')
            .sort({ createdAt: -1 })
            .limit(100);

        // Order status breakdown
        const statusBreakdown = await Order.aggregate([
            { $match: query },
            { $group: {
                _id: '$status',
                count: { $sum: 1 }
            }}
        ]);

        res.json({
            success: true,
            data: {
                orders,
                statusBreakdown
            }
        });
    } catch (err) {
        console.error('Error fetching order analytics:', err);
        res.status(500).json({ 
            success: false, 
            message: 'Server error',
            error: err.message 
        });
    }
});

module.exports = router;
