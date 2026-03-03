/**
 * Product Routes
 * Endpoints for managing products/items
 * 
 * POST /products - vendors create products (vendor + admin only)
 * GET /products/:type - students browse products (public)
 * GET /products/id/:id - students view product details (public)
 * PUT /products/:id - vendors update own products (vendor + admin only)
 * PATCH /products/:id - vendors partially update products (vendor + admin only)
 * DELETE /products/:id - vendors delete own products (vendor + admin only)
 */

const express = require('express');
const Product = require('../models/Product');
const authMiddleware = require('../middleware/auth');
const { authorizeAdminOrVendor, authorizeVendorType } = require('../middleware/rbacMiddleware');
const { applyVendorFilter } = require('../middleware/vendorFilter');
const Vendor = require('../models/Vendor');
const router = express.Router();

const VALID_PRODUCT_TYPES = ['canteen', 'stationery'];

/**
 * POST /products
 * Create a new product (vendor + admin only)
 * Vendors can only create products for their own vendor type
 * Admins can create products for any vendor
 */
router.post('/', authMiddleware, authorizeAdminOrVendor(), authorizeVendorType('canteen', 'stationery'), async (req, res) => {
    try {
        const { name, price, description, category, imageUrl, type, inStock } = req.body;

        console.log('[PRODUCT CREATE] Request:', { user: req.user, body: req.body });

        // Validate required fields
        if (!name || price === undefined || !type) {
            console.log('[PRODUCT CREATE] Missing required fields');
            return res.status(400).json({ 
                success: false,
                message: 'Missing required fields: name, price, type' 
            });
        }

        // Validate product type
        if (!VALID_PRODUCT_TYPES.includes(type)) {
            console.log('[PRODUCT CREATE] Invalid type:', type);
            return res.status(400).json({ 
                success: false,
                message: `Invalid product type. Must be one of: ${VALID_PRODUCT_TYPES.join(', ')}` 
            });
        }

        // For vendors, ensure they're creating products for their own vendor type
        if (req.user.role === 'vendor') {
            const userVendorType = req.user.type || req.user.vendorType;
            if (type !== userVendorType) {
                console.log('[PRODUCT CREATE] Vendor type mismatch:', userVendorType, 'vs', type);
                return res.status(403).json({ 
                    success: false,
                    message: `Vendors can only create products for their assigned vendor type (${userVendorType})` 
                });
            }
        }

        const product = new Product({
            name,
            price,
            description: description || '',
            category: category || 'General',
            imageUrl: imageUrl || '',
            type,
            inStock: inStock !== undefined ? inStock : true,
            vendorId: req.user.vendorId || null,
            vendor: req.user.type || req.user.vendorType || null,
            createdBy: req.user.id
        });

        console.log('[PRODUCT CREATE] Saving product:', product.toObject());
        await product.save();
        console.log('[PRODUCT CREATE] Product saved successfully, ID:', product._id);

        // Ensure vendor exists and is available when a product is created
        const vendor = await Vendor.findOneAndUpdate(
            { type },
            { isAvailable: true },
            { upsert: true, new: true }
        );
        console.log('[PRODUCT CREATE] Vendor updated/created:', vendor);

        res.status(201).json({
            success: true,
            message: 'Product created successfully',
            data: product
        });
    } catch (err) {
        console.error('[PRODUCT CREATE] Error:', err);
        res.status(500).json({ 
            success: false,
            message: 'Server error',
            error: err.message 
        });
    }
});

/**
 * GET /products/:type
 * Fetch products by type (public endpoint - students browse)
 */
router.get('/:type', async (req, res) => {
    try {
        const { type } = req.params;
        console.log('[PRODUCT FETCH] ===== Product Fetch Request =====');
        console.log('[PRODUCT FETCH] Requested type:', type);

        // Validate product type
        if (!VALID_PRODUCT_TYPES.includes(type)) {
            console.log('[PRODUCT FETCH] Invalid type:', type, 'Valid types:', VALID_PRODUCT_TYPES);
            return res.status(400).json({ 
                success: false,
                message: `Invalid product type. Must be one of: ${VALID_PRODUCT_TYPES.join(', ')}` 
            });
        }

        // Check vendor availability
        console.log('[PRODUCT FETCH] Looking for vendor with type:', type);
        let vendor = await Vendor.findOne({ type });

        if (!vendor) {
            console.log('[PRODUCT FETCH] Vendor not found, creating with isAvailable: true');
            // Create vendor entry if it doesn't exist - default to AVAILABLE
            vendor = new Vendor({ 
                type: type, 
                isAvailable: true 
            });
            await vendor.save();
            console.log('[PRODUCT FETCH] Vendor created:', vendor);
        } else {
            console.log('[PRODUCT FETCH] Vendor found:', vendor);
        }

        if (!vendor.isAvailable) {
            console.log('[PRODUCT FETCH] Vendor offline for type:', type);
            return res.status(200).json({ 
                success: false,
                message: 'Vendor is currently offline',
                isAvailable: false,
                data: []
            });
        }

        // Fetch products of this type, only from active vendors
        console.log('[PRODUCT FETCH] Fetching products with type:', type, 'inStock: true');
        const products = await Product.find({ 
            type,
            inStock: true 
        }).sort({ category: 1, name: 1 });

        console.log('[PRODUCT FETCH] Found', products.length, 'products for type:', type);
        if (products.length > 0) {
            console.log('[PRODUCT FETCH] First product:', products[0]);
        } else {
            console.log('[PRODUCT FETCH] No products found. Checking all products in DB:');
            const allProducts = await Product.find({});
            console.log('[PRODUCT FETCH] Total products in DB:', allProducts.length);
            if (allProducts.length > 0) {
                console.log('[PRODUCT FETCH] All product types in DB:', [...new Set(allProducts.map(p => p.type))]);
                console.log('[PRODUCT FETCH] Sample products:', allProducts.slice(0, 3).map(p => ({ name: p.name, type: p.type, inStock: p.inStock })));
            }
        }

        res.json({
            success: true,
            isAvailable: true,
            data: products
        });
    } catch (err) {
        console.error('[PRODUCT FETCH] Error fetching products:', err);
        res.status(500).json({ 
            success: false,
            message: 'Server error',
            error: err.message 
        });
    }
});

/**
 * GET /products/id/:id
 * Fetch single product details (public endpoint)
 */
router.get('/id/:id', async (req, res) => {
    try {
        const product = await Product.findById(req.params.id);

        if (!product) {
            return res.status(404).json({ 
                success: false,
                message: 'Product not found' 
            });
        }

        res.json({
            success: true,
            data: product
        });
    } catch (err) {
        console.error('Error fetching product:', err);
        res.status(500).json({ 
            success: false,
            message: 'Server error',
            error: err.message 
        });
    }
});

/**
 * PUT /products/:id
 * Update entire product (vendor + admin only)
 * Vendors can only update their own products
 */
router.put('/:id', authMiddleware, authorizeAdminOrVendor(), async (req, res) => {
    try {
        const { name, price, description, category, imageUrl, type, inStock } = req.body;

        // Find the product first to check ownership
        const product = await Product.findById(req.params.id);
        if (!product) {
            return res.status(404).json({ 
                success: false,
                message: 'Product not found' 
            });
        }

        // Vendor data isolation: vendors can only update their own products
        if (req.user.role === 'vendor') {
            const userVendor = req.user.type || req.user.vendorType;
            if (product.vendor !== userVendor && product.vendorId?.toString() !== req.user.vendorId?.toString()) {
                return res.status(403).json({ 
                    success: false,
                    message: 'You can only update your own products' 
                });
            }
            // Ensure vendor can only update products of their own type
            if (product.type !== userVendor) {
                return res.status(403).json({ 
                    success: false,
                    message: `You can only manage ${userVendor} products` 
                });
            }
        }

        // Admins can change type, vendors cannot
        if (req.user.role === 'vendor' && type && type !== product.type) {
            return res.status(403).json({ 
                success: false,
                message: 'Vendors cannot change product type' 
            });
        }

        // Update product
        const updatedProduct = await Product.findByIdAndUpdate(
            req.params.id,
            { 
                name: name || product.name,
                price: price !== undefined ? price : product.price,
                description: description !== undefined ? description : product.description,
                category: category || product.category,
                imageUrl: imageUrl !== undefined ? imageUrl : product.imageUrl,
                type: (req.user.role === 'admin' && type) ? type : product.type,
                inStock: inStock !== undefined ? inStock : product.inStock,
                updatedAt: new Date()
            },
            { new: true }
        );

        res.json({
            success: true,
            message: 'Product updated successfully',
            data: updatedProduct
        });
    } catch (err) {
        console.error('Error updating product:', err);
        res.status(500).json({ 
            success: false,
            message: 'Server error',
            error: err.message 
        });
    }
});

/**
 * PATCH /products/:id
 * Partially update product (vendor + admin only)
 * Vendors can only update their own products
 */
router.patch('/:id', authMiddleware, authorizeAdminOrVendor(), async (req, res) => {
    try {
        const product = await Product.findById(req.params.id);
        if (!product) {
            return res.status(404).json({ 
                success: false,
                message: 'Product not found' 
            });
        }

        // Vendor data isolation
        if (req.user.role === 'vendor') {
            const userVendor = req.user.type || req.user.vendorType;
            if (product.vendor !== userVendor && product.vendorId?.toString() !== req.user.vendorId?.toString()) {
                return res.status(403).json({ 
                    success: false,
                    message: 'You can only update your own products' 
                });
            }
            // Ensure vendor can only update products of their own type
            if (product.type !== userVendor) {
                return res.status(403).json({ 
                    success: false,
                    message: `You can only manage ${userVendor} products` 
                });
            }
        }

        // Prevent vendors from changing certain fields
        if (req.user.role === 'vendor' && req.body.type) {
            return res.status(403).json({ 
                success: false,
                message: 'Vendors cannot change product type' 
            });
        }

        const updatedProduct = await Product.findByIdAndUpdate(
            req.params.id,
            { $set: req.body, updatedAt: new Date() },
            { new: true }
        );

        res.json({
            success: true,
            message: 'Product updated successfully',
            data: updatedProduct
        });
    } catch (err) {
        console.error('Error patching product:', err);
        res.status(500).json({ 
            success: false,
            message: 'Server error',
            error: err.message 
        });
    }
});

/**
 * DELETE /products/:id
 * Delete product (vendor + admin only)
 * Vendors can only delete their own products
 */
router.delete('/:id', authMiddleware, authorizeAdminOrVendor(), async (req, res) => {
    try {
        const product = await Product.findById(req.params.id);
        if (!product) {
            return res.status(404).json({ 
                success: false,
                message: 'Product not found' 
            });
        }

        // Vendor data isolation
        if (req.user.role === 'vendor') {
            const userVendor = req.user.type || req.user.vendorType;
            if (product.vendor !== userVendor && product.vendorId?.toString() !== req.user.vendorId?.toString()) {
                return res.status(403).json({ 
                    success: false,
                    message: 'You can only delete your own products' 
                });
            }
            // Ensure vendor can only delete products of their own type
            if (product.type !== userVendor) {
                return res.status(403).json({ 
                    success: false,
                    message: `You can only manage ${userVendor} products` 
                });
            }
        }

        await Product.findByIdAndDelete(req.params.id);

        res.json({
            success: true,
            message: 'Product deleted successfully'
        });
    } catch (err) {
        console.error('Error deleting product:', err);
        res.status(500).json({ 
            success: false,
            message: 'Server error',
            error: err.message 
        });
    }
});

module.exports = router;
