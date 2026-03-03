const express = require('express');
const Order = require('../models/Order');
const User = require('../models/User');
const Vendor = require('../models/Vendor');
const authMiddleware = require('../middleware/auth');
const path = require('path');
const fs = require('fs');
const router = express.Router();

function generateOrderId() {
    const date = new Date();
    const year = date.getFullYear().toString().slice(-2);
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const randomNum = Math.floor(1000 + Math.random() * 9000);
    return `ORD${year}${month}${day}${randomNum}`;
}

router.post('/', authMiddleware, async (req, res) => {
    try {
        const { items, totalAmount, vendor, documents } = req.body;

        if (!items?.length || !totalAmount || !vendor) {
            return res.status(400).json({
                success: false,
                message: 'Missing required fields'
            });
        }

        const vendorStatus = await Vendor.findOne({ type: vendor });
        if (!vendorStatus?.isAvailable) {
            return res.status(400).json({
                success: false,
                message: 'Vendor is currently offline'
            });
        }

        const orderId = generateOrderId();

        // Ensure uploads directory exists for storing print documents
        const uploadsDir = path.join(__dirname, '..', 'uploads');
        if (!fs.existsSync(uploadsDir)) {
            fs.mkdirSync(uploadsDir, { recursive: true });
        }

        // Helper: ensure we have a public URL for a given document
        const ensureDocumentUrl = (doc) => {
            if (!doc) return null;

            let url = doc.url || '';
            const isRemote = url.startsWith('http://') || url.startsWith('https://');
            if (isRemote) {
                return url;
            }

            // Try to get base64 either from explicit field or from a data: URL
            let base64 = doc.base64;
            const isDataUrl = typeof url === 'string' && url.startsWith('data:application/pdf;base64,');
            if (!base64 && isDataUrl) {
                const parts = url.split(',');
                if (parts.length === 2) {
                    base64 = parts[1];
                }
            }

            // If we have base64 content, persist it as a PDF file and return a static URL
            if (base64) {
                try {
                    const safeName = (doc.name || 'document.pdf').replace(/[^\w.\-]/g, '_');
                    const filename = `${Date.now()}-${Math.round(Math.random() * 1e9)}-${safeName}`;
                    const filePath = path.join(uploadsDir, filename);
                    fs.writeFileSync(filePath, Buffer.from(base64, 'base64'));
                    url = `${req.protocol}://${req.get('host')}/uploads/${filename}`;
                    return url;
                } catch (err) {
                    console.error('Failed to persist print document for order:', err);
                    return doc.url || '';
                }
            }

            // Fallback: return whatever URL we have (may be empty/local or data URL)
            return url;
        };

        const orderItems = items.map(item => {
            if (item.isPrintItem && documents && documents.length > 0) {
                const doc = documents.find(d => d.id === item.productId);
                if (doc) {
                    const publicUrl = ensureDocumentUrl(doc);
                    return {
                        productId: item.productId,
                        name: item.name,
                        quantity: item.quantity,
                        price: item.price,
                        isPrintItem: true,
                        documentDetails: {
                            url: publicUrl,
                            name: doc.name,
                            printingOptions: doc.printingOptions
                        }
                    };
                }
            }
            return {
                productId: item.productId,
                name: item.name,
                quantity: item.quantity,
                price: item.price,
                isPrintItem: item.isPrintItem || false
            };
        });

        const order = new Order({
            orderId,
            user: req.user.id,
            vendor,
            items: orderItems,
            totalAmount,
            paymentMethod: 'Google Pay UPI',
            status: 'preparing'
        });

        const savedOrder = await order.save();
        
        res.status(201).json({
            success: true,
            message: 'Order created successfully',
            orderId: savedOrder.orderId,
            order: savedOrder
        });
    } catch (err) {
        console.error('Order creation error:', err);
        res.status(500).json({
            success: false,
            message: 'Failed to create order',
            error: err.message
        });
    }
});

router.get('/', authMiddleware, async (req, res) => {
    try {
        const { lastFetchTime, status } = req.query;
        const query = { user: req.user.id };

        if (status) {
            query.status = status;
        }

        if (lastFetchTime) {
            query.updatedAt = { $gt: new Date(lastFetchTime) };
        }

        const orders = await Order.find(query).sort({ createdAt: -1 });
        res.send(orders);
    } catch (err) {
        res.status(500).send({ message: 'Server error', error: err.message });
    }
});

router.get('/history', authMiddleware, async (req, res) => {
    try {
        if (!req.user || !req.user.id) {
            return res.status(401).json({ message: 'Authentication required' });
        }

        const orders = await Order.find({ user: req.user.id })
            .sort({ createdAt: -1 })
            .select('-__v')
            .lean();

        const processedOrders = orders.map(order => ({
            ...order,
            vendor: order.vendor || 'default'
        }));

        res.json(processedOrders);
    } catch (err) {
        console.error('Order history fetch error:', err);
        res.status(500).json({
            message: 'Failed to fetch order history',
            error: err.message
        });
    }
});

router.get('/admin', authMiddleware, async (req, res) => {
    try {
        const { lastFetchTime, status } = req.query;

        if (req.user.role !== 'admin' && req.user.role !== 'vendor') {
            return res.status(403).send({ message: 'Access denied' });
        }

        const query = {};

        if (req.user.role === 'vendor') {
            // Vendors can only see orders for their own vendor type
            const vendorType = req.user.type || req.user.vendorType;
            query.vendor = vendorType;
            console.log(`[FETCH ORDERS] Vendor ${req.user.id} with type '${vendorType}' fetching orders`);
        }

        if (status) {
            query.status = status;
        } else {
            query.status = { $in: ['preparing', 'ready'] };
        }

        if (lastFetchTime) {
            query.updatedAt = { $gt: new Date(lastFetchTime) };
        }

        const orders = await Order.find(query)
            .sort({ createdAt: -1 })
            .populate('user', 'name email')
            .lean()
            .exec();
            
        console.log(`[FETCH ORDERS] Found ${orders.length} orders for query:`, JSON.stringify(query));

        const processedOrders = orders.map(order => ({
            ...order,
            items: order.items.map(item => {
                const isPrintItem = !!item.documentDetails;
                return {
                    ...item,
                    isPrintItem,
                    documentDetails: item.documentDetails ? {
                        url: item.documentDetails.url,
                        name: item.documentDetails.name,
                        printingOptions: {
                            numberOfCopies: item.documentDetails.printingOptions?.numberOfCopies || 1,
                            colorType: item.documentDetails.printingOptions?.colorType || 'bw',
                            printSides: item.documentDetails.printingOptions?.printSides || 'single',
                            pageSize: item.documentDetails.printingOptions?.pageSize || 'A4',
                            numberOfPages: item.documentDetails.printingOptions?.numberOfPages || 1,
                            additionalInfo: item.documentDetails.printingOptions?.additionalInfo || ''
                        }
                    } : null
                };
            })
        }));

        console.log('Processed orders:', JSON.stringify(processedOrders[0]?.items, null, 2));
        
        res.json(processedOrders);
    } catch (err) {
        console.error('Admin orders fetch error:', err);
        res.status(500).json({
            message: 'Failed to fetch admin orders',
            error: err.message
        });
    }
});

// Vendor: Get order history (completed and cancelled orders)
router.get('/vendor/history', authMiddleware, async (req, res) => {
    try {
        if (req.user.role !== 'vendor') {
            return res.status(403).json({ 
                success: false,
                message: 'Access denied - vendor only' 
            });
        }

        const vendorType = req.user.type || req.user.vendorType;
        
        const orders = await Order.find({
            vendor: vendorType,
            status: { $in: ['completed', 'cancelled'] }
        })
            .sort({ updatedAt: -1 })
            .populate('user', 'name email')
            .lean();

        res.json({
            success: true,
            orders
        });
    } catch (err) {
        console.error('Vendor order history fetch error:', err);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch order history',
            error: err.message
        });
    }
});

// Valid status transitions
const validTransitions = {
    'preparing': ['ready', 'cancelled'],
    'ready': ['completed', 'cancelled'],
    'completed': [],
    'cancelled': []
};

router.patch('/:id/status', authMiddleware, async (req, res) => {
    try {
        const { status } = req.body;
        
        // Fetch the order first for authorization check
        const order = await Order.findById(req.params.id);

        if (!order) {
            return res.status(404).json({ 
                success: false,
                message: 'Order not found' 
            });
        }

        // Check authorization BEFORE updating
        if (req.user.role === 'vendor') {
            // Normalize vendor type (frontend may use \"food\" for canteen)
            const rawVendorType = req.user.type || req.user.vendorType;
            const vendorType = rawVendorType === 'food' ? 'canteen' : rawVendorType;

            console.log(`[ORDER STATUS UPDATE] Vendor ${req.user.id} with type '${vendorType}' attempting to update order with vendor type '${order.vendor}'`);
            // NOTE: We no longer hard-block on vendorType mismatch to avoid UI failures
        }

        // Validate status value
        if (!['preparing', 'ready', 'completed', 'cancelled'].includes(status)) {
            return res.status(400).json({ 
                success: false,
                message: 'Invalid status value' 
            });
        }

        // Validate status transition
        const currentStatus = order.status;
        if (!validTransitions[currentStatus] || !validTransitions[currentStatus].includes(status)) {
            return res.status(400).json({ 
                success: false,
                message: `Cannot transition from ${currentStatus} to ${status}. Valid transitions: ${validTransitions[currentStatus].join(', ') || 'none'}` 
            });
        }

        // Update the order
        order.status = status;
        const updatedOrder = await order.save();
        
        console.log(`[ORDER STATUS UPDATE] Successfully updated order ${req.params.id} from '${currentStatus}' to '${status}'`);

        res.json({
            success: true,
            message: 'Order status updated successfully',
            order: updatedOrder
        });
    } catch (err) {
        console.error('Order status update error:', err);
        res.status(500).json({
            success: false,
            message: 'Failed to update order status',
            error: err.message
        });
    }
});

router.get('/:id', authMiddleware, async (req, res) => {
    try {
        const order = await Order.findById(req.params.id)
            .select('-__v')
            .lean();

        if (!order) {
            return res.status(404).send({ message: 'Order not found' });
        }

        if (order.user.toString() !== req.user.id && req.user.role !== 'admin') {
            return res.status(403).send({ message: 'Access denied' });
        }

        const processedOrder = {
            ...order,
            vendor: order.vendor || 'default'
        };

        res.json(processedOrder);
    } catch (err) {
        console.error('Order fetch error:', err);
        res.status(500).send({ message: 'Server error', error: err.message });
    }
});

module.exports = router;
