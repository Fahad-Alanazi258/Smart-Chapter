const mongoose = require('mongoose');

const questionSchema = new mongoose.Schema({
    type: {
        type: String,
        enum: ['mcq', 'truefalse', 'essay'],
        required: true
    },
    question: {
        type: String,
        required: true
    },
    options: [String],
    correctAnswer: {
        type: String,
        required: true
    },
    explanation: String
});

const questionBankSchema = new mongoose.Schema({
    title: {
        type: String,
        required: true,
        trim: true
    },
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    sourceFileName: {
        type: String,
        required: true
    },
    summary: {
        type: String,
        required: true
    },
    questions: [questionSchema],
    createdAt: {
        type: Date,
        default: Date.now
    }
});

module.exports = mongoose.model('QuestionBank', questionBankSchema);
