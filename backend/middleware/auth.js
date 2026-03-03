const jwt = require('jsonwebtoken');
const dotenv = require('dotenv');
dotenv.config();

const authMiddleware = (req, res, next) => {
    const token = req.header('Authorization');
    // console.log("Token", token);
    if (!token) return res.status(401).send({ message: 'Authentication required' });
    try {
        const payload = jwt.verify(token?.replace('Bearer ', ''), process.env.JWT_SECRET);
        // Ensure minimal user shape: id, role, vendorId/type if present
        req.user = {
            id: payload.id,
            role: payload.role,
            vendorId: payload.vendorId || null,
            type: payload.type || payload.vendorType || null,
            name: payload.name || null
        };
        next();
    } catch (err) {
        console.log('JWT verify error:', err && err.message);
        res.status(401).send({ message: 'Invalid or expired token' });
    }
};

module.exports = authMiddleware;
