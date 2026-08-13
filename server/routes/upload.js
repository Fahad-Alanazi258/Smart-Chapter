const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { parseFile } = require('../services/fileParser');
const { generateQuestions, generateSummary } = require('../services/aiGenerator');

// إعداد Multer لرفع الملفات
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        const uploadDir = path.join(__dirname, '../uploads');
        if (!fs.existsSync(uploadDir)) {
            fs.mkdirSync(uploadDir, { recursive: true });
        }
        cb(null, uploadDir);
    },
    filename: (req, file, cb) => {
        const uniqueName = `${Date.now()}-${Math.round(Math.random() * 1E9)}${path.extname(file.originalname)}`;
        cb(null, uniqueName);
    }
});

const fileFilter = (req, file, cb) => {
    const allowedTypes = [
        'application/pdf',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'application/msword'
    ];
    if (allowedTypes.includes(file.mimetype)) {
        cb(null, true);
    } else {
        cb(new Error('نوع الملف غير مدعوم. يرجى رفع ملف PDF أو Word فقط.'), false);
    }
};

const upload = multer({
    storage,
    fileFilter,
    limits: { fileSize: 10 * 1024 * 1024 } // 10 MB
});

// POST /api/upload - رفع ملف وتحليله
router.post('/', upload.single('file'), async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ error: 'لم يتم رفع أي ملف' });
        }

        const filePath = req.file.path;
        const originalName = req.file.originalname;

        // 1. استخراج النص
        console.log('📄 جاري استخراج النص من الملف...');
        const text = await parseFile(filePath, originalName);

        if (!text || text.trim().length < 50) {
            // حذف الملف
            fs.unlinkSync(filePath);
            return res.status(400).json({ error: 'المحتوى قصير جداً أو لم يتم استخراج نص. تأكد أن الملف يحتوي على نص قابل للقراءة.' });
        }

        // 2. توليد الأسئلة ثم الملخص (تسلسلي لتجنب rate limit)
        console.log('🤖 جاري توليد الأسئلة...');
        const questions = await generateQuestions(text);
        console.log('📋 جاري توليد الملخص...');
        const summary = await generateSummary(text);

        // 3. حذف الملف المرفوع بعد المعالجة
        fs.unlinkSync(filePath);

        // 4. إرجاع النتائج
        res.json({
            success: true,
            fileName: originalName,
            summary,
            questions,
            totalQuestions: questions.length
        });

    } catch (error) {
        console.error('❌ خطأ في معالجة الملف:', error);

        // حذف الملف في حال حدوث خطأ
        if (req.file && fs.existsSync(req.file.path)) {
            fs.unlinkSync(req.file.path);
        }

        res.status(500).json({
            error: error.message || 'حدث خطأ أثناء معالجة الملف'
        });
    }
});

module.exports = router;
