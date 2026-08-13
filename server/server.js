require('dotenv').config({ path: __dirname + '/.env' });
const express = require('express');
const cors = require('cors');
const path = require('path');
const connectDB = require('./config/db');

// إنشاء التطبيق
const app = express();
const PORT = process.env.PORT || 3000;

// الاتصال بقاعدة البيانات
connectDB();

// Middleware
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// تقديم الملفات الثابتة
app.use(express.static(path.join(__dirname, '../public')));

// المسارات (Routes)
app.use('/api/auth', require('./routes/auth'));
app.use('/api/upload', require('./routes/upload'));
app.use('/api/bank', require('./routes/questionBank'));

// معالجة الصفحات
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, '../public/index.html'));
});

app.get('/app', (req, res) => {
    res.sendFile(path.join(__dirname, '../public/app.html'));
});

app.get('/bank', (req, res) => {
    res.sendFile(path.join(__dirname, '../public/bank.html'));
});

app.get('/auth', (req, res) => {
    res.sendFile(path.join(__dirname, '../public/auth.html'));
});

// معالجة الأخطاء العامة
app.use((err, req, res, next) => {
    console.error('❌ خطأ:', err);
    if (err.code === 'LIMIT_FILE_SIZE') {
        return res.status(400).json({ error: 'حجم الملف كبير جداً. الحد الأقصى 10 ميجابايت.' });
    }
    res.status(500).json({ error: err.message || 'حدث خطأ في السيرفر' });
});

// تشغيل السيرفر
app.listen(PORT, () => {
    console.log(`
    ╔══════════════════════════════════════╗
    ║     🎓 SmartChapter Server          ║
    ║     🌐 http://localhost:${PORT}        ║
    ║     ✅ السيرفر يعمل بنجاح           ║
    ╚══════════════════════════════════════╝
    `);
});
