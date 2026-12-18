const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const User = require('../models/User');

async function authMiddleware(req, res, next) {
    
    const authHeader = req.headers.authorization;

    // Expected format: "Authorization: Bearer <token>"
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({ 
            success: false,
            message: 'Authorization header is missing' 
        });
    };

    const parts = authHeader.split(' ');
    if (parts.length !== 2 || !parts[1]) {
        return res.status(401).json({ 
            success: false, 
            message: 'Invalid authorization header' 
        });
    }
    const token = parts[1];

    try {
        // jwt.verify throws if the token is malformed, expired, 
        // or signed with a different secret
        if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
            throw new Error('JWT_SECRET is not configured correctly');
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] });
        if (!decoded.id || !mongoose.isValidObjectId(decoded.id)) {
            throw new Error('Token subject is invalid');
        }

        const user = await User.findById(decoded.id).select('_id email role');
        if (!user) {
            return res.status(401).json({ success: false, message: 'Invalid or expired token' });
        }
        
        req.user = { id: user._id.toString(), email: user.email, role: user.role };
        next();
    } catch {
        return res.status(401).json({ 
            success: false,
            message: 'Invalid or expired token' 
        });
    }
}

module.exports = authMiddleware;