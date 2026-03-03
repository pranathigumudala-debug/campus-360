const express = require('express');
const path = require('path');
const fs = require('fs');
const multer = require('multer');
const authMiddleware = require('../middleware/auth');
const News = require('../models/news');
const router = express.Router();

// Multer setup for news image uploads
const newsUploadsDir = path.join(__dirname, '..', 'uploads', 'news');
if (!fs.existsSync(newsUploadsDir)) {
    fs.mkdirSync(newsUploadsDir, { recursive: true });
}

const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, newsUploadsDir);
    },
    filename: function (req, file, cb) {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
        const safeName = file.originalname.replace(/\s+/g, '_');
        cb(null, uniqueSuffix + '-' + safeName);
    }
});

const upload = multer({
    storage,
    fileFilter: (req, file, cb) => {
        // Accept common image types only
        if (!file.mimetype.startsWith('image/')) {
            return cb(new Error('Only image uploads are allowed'), false);
        }
        cb(null, true);
    },
    limits: { fileSize: 5 * 1024 * 1024 } // 5 MB
});

router.get('/', async (req, res) => {
    try {
        const news = await News.find({ isActive: true }).sort({ createdAt: -1 });
        res.json(news);
    } catch (err) {
        res.status(500).json({ message: 'Server error', error: err.message });
    }
});

router.get('/:id', async (req, res) => {
    try {
        const news = await News.findById(req.params.id);
        if (!news) {
            return res.status(404).json({ message: 'News not found' });
        }
        res.json(news);
    } catch (err) {
        res.status(500).json({ message: 'Server error', error: err.message });
    }
});

router.post('/', authMiddleware, upload.single('image'), async (req, res) => {
    try {
        if (req.user.role !== 'admin') {
            return res.status(403).json({ message: 'Access denied' });
        }
        
        if (req.body.isBanner) {
            await News.updateMany({ isBanner: true }, { isBanner: false });
        }
        const data = Object.assign({}, req.body);
        if (req.file) {
          // store path relative to /uploads so frontend can access via /uploads/... URL
          const relPath = path.join('news', req.file.filename).replace(/\\/g, '/');
          data.image = `/uploads/${relPath}`;
        }

        const news = new News(data);
        await news.save();
        res.status(201).json(news);
    } catch (err) {
        res.status(500).json({ message: 'Server error', error: err.message });
    }
});

router.put('/:id', authMiddleware, upload.single('image'), async (req, res) => {
    try {
        if (req.user.role !== 'admin') {
            return res.status(403).json({ message: 'Access denied' });
        }

        const update = Object.assign({}, req.body);
        if (req.body.isBanner) {
            await News.updateMany({ _id: { $ne: req.params.id }, isBanner: true }, { isBanner: false });
        }
        if (req.file) {
          const relPath = path.join('news', req.file.filename).replace(/\\/g, '/');
          update.image = `/uploads/${relPath}`;
        }

        const news = await News.findByIdAndUpdate(req.params.id, update, { new: true });
        if (!news) {
            return res.status(404).json({ message: 'News not found' });
        }
        res.json(news);
    } catch (err) {
        res.status(500).json({ message: 'Server error', error: err.message });
    }
});

router.delete('/:id', authMiddleware, async (req, res) => {
    try {
        if (req.user.role !== 'admin') {
            return res.status(403).json({ message: 'Access denied' });
        }

        const news = await News.findByIdAndDelete(req.params.id);
        if (!news) {
            return res.status(404).json({ message: 'News not found' });
        }
        res.json({ message: 'News deleted successfully' });
    } catch (err) {
        res.status(500).json({ message: 'Server error', error: err.message });
    }
});

module.exports = router;
