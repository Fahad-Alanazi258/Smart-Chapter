const express = require('express');
const router = express.Router();
const QuestionBank = require('../models/QuestionBank');
const auth = require('../middleware/auth');

// POST /api/bank - حفظ بنك أسئلة جديد (يحتاج تسجيل دخول)
router.post('/', auth, async (req, res) => {
    try {
        const { title, sourceFileName, summary, questions } = req.body;

        if (!title || !questions || questions.length === 0) {
            return res.status(400).json({ error: 'العنوان والأسئلة مطلوبة' });
        }

        const bank = new QuestionBank({
            title,
            sourceFileName,
            summary,
            questions,
            userId: req.user._id
        });

        await bank.save();
        res.status(201).json({ success: true, bank });
    } catch (error) {
        console.error('❌ خطأ في حفظ بنك الأسئلة:', error);
        res.status(500).json({ error: 'حدث خطأ أثناء حفظ بنك الأسئلة' });
    }
});

// GET /api/bank - جلب بنوك أسئلة المستخدم (يحتاج تسجيل دخول)
router.get('/', auth, async (req, res) => {
    try {
        const banks = await QuestionBank.find({ userId: req.user._id })
            .select('title sourceFileName createdAt questions')
            .sort({ createdAt: -1 });

        // إضافة عدد الأسئلة لكل بنك
        const banksWithCount = banks.map(bank => ({
            _id: bank._id,
            title: bank.title,
            sourceFileName: bank.sourceFileName,
            createdAt: bank.createdAt,
            questionCount: bank.questions.length
        }));

        res.json({ success: true, banks: banksWithCount });
    } catch (error) {
        console.error('❌ خطأ في جلب بنوك الأسئلة:', error);
        res.status(500).json({ error: 'حدث خطأ أثناء جلب بنوك الأسئلة' });
    }
});

// GET /api/bank/:id - جلب بنك أسئلة محدد (يحتاج تسجيل دخول)
router.get('/:id', auth, async (req, res) => {
    try {
        const bank = await QuestionBank.findOne({ _id: req.params.id, userId: req.user._id });
        if (!bank) {
            return res.status(404).json({ error: 'بنك الأسئلة غير موجود' });
        }
        res.json({ success: true, bank });
    } catch (error) {
        console.error('❌ خطأ في جلب بنك الأسئلة:', error);
        res.status(500).json({ error: 'حدث خطأ أثناء جلب بنك الأسئلة' });
    }
});

// DELETE /api/bank/:id - حذف بنك أسئلة (يحتاج تسجيل دخول)
router.delete('/:id', auth, async (req, res) => {
    try {
        const bank = await QuestionBank.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
        if (!bank) {
            return res.status(404).json({ error: 'بنك الأسئلة غير موجود' });
        }
        res.json({ success: true, message: 'تم حذف بنك الأسئلة بنجاح' });
    } catch (error) {
        console.error('❌ خطأ في حذف بنك الأسئلة:', error);
        res.status(500).json({ error: 'حدث خطأ أثناء حذف بنك الأسئلة' });
    }
});

module.exports = router;
