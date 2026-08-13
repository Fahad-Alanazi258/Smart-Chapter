const jwt = require('jsonwebtoken');
const User = require('../models/User');

const auth = async (req, res, next) => {
    try {
        // جلب التوكن من الهيدر
        const authHeader = req.headers.authorization;
        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return res.status(401).json({ error: 'يرجى تسجيل الدخول أولاً' });
        }

        const token = authHeader.split(' ')[1];

        // التحقق من التوكن
        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        // جلب المستخدم
        const user = await User.findById(decoded.userId).select('-password');
        if (!user) {
            return res.status(401).json({ error: 'المستخدم غير موجود' });
        }

        req.user = user;
        next();
    } catch (error) {
        if (error.name === 'JsonWebTokenError') {
            return res.status(401).json({ error: 'جلسة غير صالحة، يرجى تسجيل الدخول مرة أخرى' });
        }
        if (error.name === 'TokenExpiredError') {
            return res.status(401).json({ error: 'انتهت الجلسة، يرجى تسجيل الدخول مرة أخرى' });
        }
        res.status(500).json({ error: 'خطأ في المصادقة' });
    }
};

module.exports = auth;
