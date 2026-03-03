/**
 * Vendor Routes
 * Endpoints for vendor management and operations
 * 
 * POST /vendor/status - update vendor availability (vendor + admin)
 * GET /vendor/status/:type - fetch vendor status (public)
 * GET /vendor/dashboard - get vendor analytics (vendor only)
 * GET /vendor/history - get order history (vendor only)
 * GET /vendor/orders - get pending orders (vendor only)
 * PUT /vendor/orders/:orderId/status - update order status (vendor only)
 */

const express = require('express');
const User = require('../models/User');
const Product = require('../models/Product');
const Order = require('../models/Order');
const Vendor = require('../models/Vendor');
const authMiddleware = require('../middleware/auth');
const { authorizeAdminOrVendor, authorizeVendor } = require('../middleware/rbacMiddleware');
const router = express.Router();

const VALID_VENDOR_TYPES = ['canteen', 'stationery', 'bookstore'];

// ============================================================
// VENDOR STATUS MANAGEMENT
// ============================================================

/**
 * POST /vendor/status
 * Update vendor online/offline status
 */
router.post('/status', authMiddleware, authorizeAdminOrVendor(), async (req, res) => {
    try {
        const { isOnline, vendorType } = req.body;

        if (!vendorType || !VALID_VENDOR_TYPES.includes(vendorType)) {
            return res.status(400).json({ 
                success: false,
                message: `Invalid vendor type. Must be one of: ${VALID_VENDOR_TYPES.join(', ')}` 
            });
        }

        // Vendors can only change status for their own vendor type
        if (req.user.role === 'vendor') {
            const userVendorType = req.user.type || req.user.vendorType;
            if (vendorType !== userVendorType) {
                return res.status(403).json({ 
                    success: false,
                    message: 'Vendors can only update their own vendor status' 
                });
            }
        }

        const vendor = await Vendor.findOneAndUpdate(
            { type: vendorType },
            { isAvailable: isOnline },
            { new: true, upsert: true }
        );

        res.json({
            success: true,
            message: 'Vendor status updated successfully',
            data: {
                type: vendor.type,
                isAvailable: vendor.isAvailable
            }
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

/**
 * GET /vendor/status/:vendorType
 * Fetch vendor availability status (public endpoint)
 */
router.get('/status/:vendorType', async (req, res) => {
    try {
        const { vendorType } = req.params;

        if (!VALID_VENDOR_TYPES.includes(vendorType)) {
            return res.status(400).json({ 
                success: false,
                message: `Invalid vendor type. Must be one of: ${VALID_VENDOR_TYPES.join(', ')}` 
            });
        }

        let vendor = await Vendor.findOne({ type: vendorType });

        if (!vendor) {
            vendor = new Vendor({ 
                type: vendorType, 
                isAvailable: true 
            });
            await vendor.save();
        }

        res.json({
            success: true,
            data: {
                type: vendor.type,
                isAvailable: vendor.isAvailable
            }
        });
    } catch (err) {
        console.error('Error fetching vendor status:', err);
        res.status(500).json({ 
            success: false,
            message: 'Server error',
            error: err.message 
        });
    }
});

// ============================================================
// VENDOR DASHBOARD & ANALYTICS
// ============================================================

/**
 * GET /vendor/dashboard
 * Fetch vendor analytics dashboard (vendor only)
 * Query params: period (daily|weekly|monthly), timeRef
 */
router.get('/dashboard', authMiddleware, authorizeVendor(), async (req, res) => {
    try {
        const { period = 'daily', timeRef } = req.query;
        const { id } = req.user;
        const user = await User.findById(id);
        const vendorType = user.type || user.vendorType;

        const now = new Date(timeRef || new Date());
        let startDate = new Date(now);
        let endDate = new Date(now);
        let duration;

        switch (period) {
            case 'daily':
                duration = 24 * 60 * 60 * 1000;
                break;
            case 'weekly':
                duration = 7 * 24 * 60 * 60 * 1000;
                break;
            case 'monthly':
                duration = 30 * 24 * 60 * 60 * 1000;
                break;
            default:
                duration = 24 * 60 * 60 * 1000;
        }

        startDate = new Date(endDate.getTime() - duration);

        const baseQuery = {
            vendor: vendorType,
            createdAt: { $gte: startDate, $lte: endDate }
        };

        // Aggregate order data
        const [currentData, previousPeriodData] = await Promise.all([
            Order.aggregate([
                { $match: baseQuery },
                {
                    $facet: {
                        summary: [
                            {
                                $group: {
                                    _id: null,
                                    totalSales: { $sum: '$totalAmount' },
                                    avgOrderValue: { $avg: '$totalAmount' },
                                    totalOrders: { $sum: 1 },
                                    completedOrders: {
                                        $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] }
                                    }
                                }
                            }
                        ],
                        statusDistribution: [
                            {
                                $group: {
                                    _id: '$status',
                                    count: { $sum: 1 }
                                }
                            }
                        ],
                        topProducts: [
                            { $unwind: '$items' },
                            {
                                $group: {
                                    _id: '$items.productId',
                                    count: { $sum: '$items.quantity' },
                                    revenue: { $sum: { $multiply: ['$items.price', '$items.quantity'] } }
                                }
                            },
                            { $sort: { count: -1 } },
                            { $limit: 5 }
                        ]
                    }
                }
            ]),
            Order.aggregate([
                {
                    $match: {
                        vendor: vendorType,
                        createdAt: {
                            $gte: new Date(startDate.getTime() - duration),
                            $lt: startDate
                        }
                    }
                },
                {
                    $group: {
                        _id: null,
                        totalSales: { $sum: '$totalAmount' }
                    }
                }
            ])
        ]);

        const summary = currentData[0]?.summary[0] || {
            totalSales: 0,
            avgOrderValue: 0,
            totalOrders: 0,
            completedOrders: 0
        };

        const previousSales = previousPeriodData[0]?.totalSales || 0;
        const growth = previousSales ? ((summary.totalSales - previousSales) / previousSales) * 100 : 0;

        let periodLabel;
        switch (period) {
            case 'daily':
                periodLabel = 'Today';
                break;
            case 'weekly':
                periodLabel = 'This Week';
                break;
            case 'monthly':
                periodLabel = 'This Month';
                break;
            default:
                periodLabel = 'Today';
        }

        res.json({
            success: true,
            data: {
                period: periodLabel,
                summary: {
                    totalSales: summary.totalSales || 0,
                    avgOrderValue: summary.avgOrderValue || 0,
                    totalOrders: summary.totalOrders || 0,
                    completedOrders: summary.completedOrders || 0,
                    growth: parseFloat(growth.toFixed(1))
                },
                statusDistribution: currentData[0]?.statusDistribution || [],
                topProducts: currentData[0]?.topProducts || []
            }
        });
    } catch (err) {
        console.error('Error fetching dashboard:', err);
        res.status(500).json({ 
            success: false,
            message: 'Server error',
            error: err.message 
        });
    }
});

// ============================================================
// ORDER MANAGEMENT
// ============================================================

/**
 * GET /vendor/orders
 * Fetch vendor's pending/active orders
 */
router.get('/orders', authMiddleware, authorizeVendor(), async (req, res) => {
    try {
        const user = await User.findById(req.user.id);
        const vendorType = user.type || user.vendorType;
        const { status } = req.query;

        const query = { vendor: vendorType };

        if (status) {
            query.status = status;
        } else {
            query.status = { $in: ['pending', 'preparing', 'ready'] };
        }

        const orders = await Order.find(query)
            .populate('userId', 'name email')
            .sort({ createdAt: -1 })
            .limit(50);

        res.json({
            success: true,
            data: orders
        });
    } catch (err) {
        console.error('Error fetching vendor orders:', err);
        res.status(500).json({ 
            success: false,
            message: 'Server error',
            error: err.message 
        });
    }
});

/**
 * GET /vendor/history
 * Fetch vendor's complete order history with pagination
 */
router.get('/history', authMiddleware, authorizeVendor(), async (req, res) => {
    try {
        const user = await User.findById(req.user.id);
        const vendorType = user.type || user.vendorType;

        const { startDate, endDate, status, page = 1, limit = 20 } = req.query;
        const skip = (page - 1) * limit;

        const query = { vendor: vendorType };

        if (startDate && endDate) {
            query.createdAt = {
                $gte: new Date(startDate),
                $lte: new Date(endDate)
            };
        }

        if (status) {
            query.status = status;
        }

        const [orders, total] = await Promise.all([
            Order.find(query)
                .populate('userId', 'name email')
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(parseInt(limit)),
            Order.countDocuments(query)
        ]);

        res.json({
            success: true,
            data: orders,
            pagination: {
                total,
                page: parseInt(page),
                limit: parseInt(limit),
                pages: Math.ceil(total / limit)
            }
        });
    } catch (err) {
        console.error('Error fetching order history:', err);
        res.status(500).json({ 
            success: false,
            message: 'Server error',
            error: err.message 
        });
    }
});

/**
 * PUT /vendor/orders/:orderId/status
 * Update order status (vendor can only update own orders)
 */
router.put('/orders/:orderId/status', authMiddleware, authorizeVendor(), async (req, res) => {
    try {
        const { status } = req.body;
        const user = await User.findById(req.user.id);
        const vendorType = user.type || user.vendorType;

        const validStatuses = ['pending', 'preparing', 'ready', 'completed', 'cancelled'];
        if (!validStatuses.includes(status)) {
            return res.status(400).json({ 
                success: false,
                message: `Invalid status. Must be one of: ${validStatuses.join(', ')}` 
            });
        }

        // Ensure vendor can only update their own orders
        const order = await Order.findById(req.params.orderId);
        if (!order) {
            return res.status(404).json({ 
                success: false,
                message: 'Order not found' 
            });
        }

        if (order.vendor !== vendorType) {
            return res.status(403).json({ 
                success: false,
                message: 'You can only update your own orders' 
            });
        }

        const updatedOrder = await Order.findByIdAndUpdate(
            req.params.orderId,
            { status, updatedAt: new Date() },
            { new: true }
        ).populate('userId', 'name email');

        res.json({
            success: true,
            message: 'Order status updated successfully',
            data: updatedOrder
        });
    } catch (err) {
        console.error('Error updating order status:', err);
        res.status(500).json({ 
            success: false,
            message: 'Server error',
            error: err.message 
        });
    }
});

module.exports = router;
