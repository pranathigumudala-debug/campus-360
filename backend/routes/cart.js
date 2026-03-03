const express = require('express');
const Cart = require('../models/Cart');
const authMiddleware = require('../middleware/auth');
const multer = require('multer');
const path = require('path');

const router = express.Router();

// configure multer storage to save files to backend/uploads
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, path.join(__dirname, '..', 'uploads'));
    },
    filename: function (req, file, cb) {
        const unique = Date.now() + '-' + Math.round(Math.random() * 1e9);
        cb(null, unique + '-' + file.originalname);
    }
});
const upload = multer({ storage });

// Upload endpoint: accepts a single file under field 'file' and returns a public URL
router.post('/upload', authMiddleware, upload.single('file'), (req, res) => {
    try {
        if (!req.file) return res.status(400).json({ message: 'No file uploaded' });
        const url = `${req.protocol}://${req.get('host')}/uploads/${req.file.filename}`;
        return res.status(200).json({ url });
    } catch (err) {
        console.error('Upload error:', err);
        return res.status(500).json({ message: 'Upload failed' });
    }
});

router.post('/', authMiddleware, async (req, res) => {
    const { items } = req.body;
    const userId = req.user.id;

    try {
        const cart = new Cart({ user: userId, items });
        await cart.save();
        res.status(201).send({ message: 'Cart created', cart });
    } catch (err) {
        console.log(err);
        res.status(500).send({ message: 'Server error' });
    }
});

router.put('/:id', authMiddleware, async (req, res) => {
    const { id } = req.params;
    const { items } = req.body;

    try {
        const cart = await Cart.findByIdAndUpdate(id, { items }, { new: true });
        if (!cart) return res.status(404).send({ message: 'Cart not found' });
        res.send({ message: 'Cart updated', cart });
    } catch (err) {
        res.status(500).send({ message: 'Server error' });
    }
});

router.get('/', authMiddleware, async (req, res) => {
    const userId = req.user.id;

    try {
        const cart = await Cart.findOne({ user: userId }).populate('items.item');
        if (!cart) return res.status(404).send({ message: 'Cart not found' });
        res.send(cart);
    } catch (err) {
        res.status(500).send({ message: 'Server error' });
    }
});

router.get('/latest', authMiddleware, async (req, res) => {
    const userId = req.user.id;

    try {
        const cart = await Cart.findOne({ user: userId });
        if (!cart) {
            return res.status(200).json({ 
                cart: { items: [] },
                documents: []
            });
        }
        res.status(200).json({
            cart: { items: cart.items },
            documents: cart.documents || []
        });
    } catch (err) {
        console.error('Error fetching latest cart:', err);
        res.status(500).json({ message: 'Server error' });
    }
});

router.delete('/:id', authMiddleware, async (req, res) => {
    const { id } = req.params;

    try {
        const cart = await Cart.findByIdAndDelete(id);
        if (!cart) return res.status(404).send({ message: 'Cart not found' });
        res.send({ message: 'Cart deleted' });
    } catch (err) {
        res.status(500).send({ message: 'Server error' });
    }
});

router.post('/sync', authMiddleware, async (req, res) => {
    const { carts, documents } = req.body;
    const userId = req.user.id;

    try {
        const items = carts.flatMap(cart => 
            cart.items.map(item => ({
                _id: item._id,
                name: item.name,
                price: item.price,
                quantity: item.quantity,
                vendor: cart.vendor,
                imageUrl: item.imageUrl,
                isPrintItem: item.isPrintItem,
                printingOptions: item.printingOptions
            }))
        );

        await Cart.findOneAndUpdate(
            { user: userId },
            { 
                items,
                documents: documents || []
            },
            { upsert: true, new: true }
        );

        res.status(200).json({ success: true });
    } catch (err) {
        console.error('Error syncing cart:', err);
        res.status(500).json({ message: 'Server error' });
    }
});

module.exports = router;
