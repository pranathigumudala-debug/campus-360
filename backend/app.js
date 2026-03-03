const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const dotenv = require('dotenv');
dotenv.config();

const userRoutes = require('./routes/users');
const productRoutes = require('./routes/product');
const cartRoutes = require('./routes/cart');
const bookRoutes = require('./routes/book');
const orderRoutes = require('./routes/order');
const vendorRoutes = require('./routes/vendor');
const officeRoutes = require('./routes/office');
const newsRoutes = require('./routes/news');
const adminRoutes = require('./routes/admin');

const app = express();
const path = require('path');
const fs = require('fs');
app.use(cors({
    origin: true, // Allow all origins
    credentials: true, // Allow credentials
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With']
}));
// Allow larger payloads for uploads (e.g. base64 documents from mobile)
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ limit: '10mb', extended: true }));

// Ensure uploads directory exists and serve it statically
const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}
app.use('/uploads', express.static(uploadsDir));

(async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/campus-360');
    console.log('Connected to MongoDB');

    // Create default admin user if not exists
    const User = require('./models/User');
    const adminExists = await User.findOne({ role: 'admin' });
    if (!adminExists) {
      const admin = new User({
        name: 'Admin User',
        email: 'admin@campus.com',
        password: 'admin123',
        role: 'admin'
      });
      await admin.save();
      console.log('Default admin user created: admin@campus.com / admin123');
    } else {
      // Update admin password to default
      adminExists.password = 'admin123';
      await adminExists.save();
      console.log('Admin password reset to: admin123');
    }
  } catch (err) {
    console.error('MongoDB connection error:', err);
    process.exit(1);
  }
})();

// ============================================================
// HEALTH CHECK (for connectivity debugging)
// ============================================================
app.get('/health', (req, res) => res.status(200).json({ ok: true }));

// ============================================================
// ROUTE MOUNTING
// ============================================================

// Authentication routes
app.use('/auth', userRoutes);

// Admin routes (admin only)
app.use('/admin', adminRoutes);

// Vendor routes (vendors and admins)
app.use('/vendor', vendorRoutes);

// Student routes
app.use('/books', bookRoutes);
app.use('/product', productRoutes);
app.use('/cart', cartRoutes);
app.use('/orders', orderRoutes);
app.use('/office', officeRoutes);
app.use('/news', newsRoutes);

app.post('/verify_token', (req, res) => {
    const { token } = req.body;
    if (!token) return res.status(401).send('No token provided');
    
    try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    // Fetch fresh user from DB to include full fields like `type` and `vendorId`
    const User = require('./models/User');
    User.findById(decoded.id).then(userDoc => {
      if (!userDoc) return res.status(404).send('User not found');
      const newToken = jwt.sign(
        { id: userDoc._id, role: userDoc.role, name: userDoc.name, vendorId: userDoc.vendorId, type: userDoc.type },
        process.env.JWT_SECRET,
        { expiresIn: '1d' }
      );
      res.send({ user: userDoc, newToken });
    }).catch(err => {
      console.error('Error fetching user for token refresh:', err);
      res.status(500).send('Server error');
    });
    } catch (err) {
        res.status(401).send(err.name === 'TokenExpiredError' ? 'Session expired' : 'Invalid token');
    }
});

 // Diagnostic endpoint for debugging
 app.get('/debug/products-info', async (req, res) => {
   try {
     const Product = require('./models/Product');
     const User = require('./models/User');
         
     const productsByType = await Product.aggregate([
       { $group: { _id: '$type', count: { $sum: 1 } } }
     ]);
         
     const vendorUsers = await User.find({ role: 'vendor' }, 'name email type').lean();
         
     res.json({
       productsByType,
       vendorUsers
     });
   } catch (err) {
     res.status(500).json({ error: err.message });
   }
 });

 app.get('/', (req, res) => {
   res.send('Hello World');
 });

module.exports = app;
