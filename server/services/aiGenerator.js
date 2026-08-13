const Groq = require('groq-sdk');
const { GoogleGenerativeAI } = require('@google/generative-ai');

// إعداد Groq
let groq = null;
if (process.env.GROQ_API_KEY && process.env.GROQ_API_KEY !== 'YOUR_GROQ_API_KEY_HERE') {
    groq = new Groq({ apiKey: process.env.GROQ_API_KEY });
}

// إعداد Gemini (fallback)
let gemini = null;
if (process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'YOUR_GEMINI_API_KEY_HERE') {
    gemini = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
}

console.log('🤖 مزود الذكاء الاصطناعي: GROQ (مع fallback إلى Gemini)');

/**
 * إعادة المحاولة مع تأخير تصاعدي عند حدوث rate limit
 */
async function retryWithBackoff(fn, maxRetries = 3, initialDelay = 15000) {
    for (let attempt = 0; attempt <= maxRetries; attempt++) {
        try {
            return await fn();
        } catch (error) {
            const isRateLimit = error.status === 429 || error.message?.includes('429') || error.message?.includes('Too Many Requests');

            if (isRateLimit && attempt < maxRetries) {
                const delay = initialDelay * Math.pow(2, attempt);
                console.log(`⏳ Rate limit - إعادة المحاولة بعد ${delay / 1000} ثانية... (محاولة ${attempt + 2}/${maxRetries + 1})`);
                await new Promise(resolve => setTimeout(resolve, delay));
            } else {
                throw error;
            }
        }
    }
}

function isRateLimitError(error) {
    return (
        error?.status === 429 ||
        error?.code === 429 ||
        error?.message?.includes('429') ||
        error?.message?.includes('Too Many Requests') ||
        error?.message?.toLowerCase?.().includes('rate limit')
    );
}

function isModelOrQuotaError(error) {
    const msg = (error?.message || '').toLowerCase();
    return (
        isRateLimitError(error) ||
        error?.status === 403 ||
        error?.status === 503 ||
        msg.includes('quota') ||
        msg.includes('insufficient_quota') ||
        msg.includes('model') && (msg.includes('not found') || msg.includes('unavailable'))
    );
}

function parseJsonObjectFromText(text) {
    if (typeof text !== 'string') throw new Error('Invalid AI response (not text).');
    const trimmed = text.trim();

    // Handle ```json ... ``` wrappers
    const fenceMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
    const candidate = fenceMatch ? fenceMatch[1].trim() : trimmed;

    try {
        return JSON.parse(candidate);
    } catch {
        // Fallback: try to extract first JSON object range
        const firstBrace = candidate.indexOf('{');
        const lastBrace = candidate.lastIndexOf('}');
        if (firstBrace >= 0 && lastBrace > firstBrace) {
            const slice = candidate.slice(firstBrace, lastBrace + 1);
            return JSON.parse(slice);
        }
        throw new Error('Failed to parse AI JSON response.');
    }
}

// ============ البرومبت المشترك ============

const QUESTIONS_PROMPT = (text) => `You are an expert academic question creator. Analyze the following text and create diverse questions.

CRITICAL RULE: You MUST write ALL questions, options, answers, and explanations in the EXACT SAME language as the input text. If the text is in English, everything must be in English. If the text is in Arabic, everything must be in Arabic.

Requirements:
1. Create 5 Multiple Choice Questions (MCQ) with 4 options each
2. Create 5 True/False questions
3. Create 3 short essay questions

Rules:
- Questions must test understanding, not just memorization
- Provide a brief explanation for each correct answer
- For essay questions, provide a model answer
- For True/False: use "True"/"False" if text is English, or "صح"/"خطأ" if text is Arabic

Return ONLY valid JSON with no extra text, in this format:
{
  "questions": [
    {
      "type": "mcq",
      "question": "Question text",
      "options": ["Option 1", "Option 2", "Option 3", "Option 4"],
      "correctAnswer": "The correct option",
      "explanation": "Why this is correct"
    },
    {
      "type": "truefalse",
      "question": "Statement text",
      "options": ["True", "False"],
      "correctAnswer": "True or False",
      "explanation": "Explanation"
    },
    {
      "type": "essay",
      "question": "Question text",
      "options": [],
      "correctAnswer": "Model answer",
      "explanation": ""
    }
  ]
}

Text to analyze:
${text.substring(0, 12000)}`;

const SUMMARY_PROMPT = (text) => `You are an expert at summarizing academic content. Summarize the following text concisely and usefully.

CRITICAL RULE: The summary MUST be in the EXACT SAME language as the input text. If the text is in English, write the summary in English. If in Arabic, write it in Arabic.

Rules:
- Mention the main points and key concepts
- Use short, organized paragraphs
- Use numbered points for main ideas
- Summary should not exceed 500 words

Text:
${text.substring(0, 12000)}`;

// ============ Groq ============

const GROQ_QUESTIONS_MODELS = [
    process.env.GROQ_MODEL_1,
    process.env.GROQ_MODEL_2,
    process.env.GROQ_MODEL_3,
    'llama-3.3-70b-versatile'
].filter(Boolean);

const GROQ_SUMMARY_MODELS = [
    process.env.GROQ_SUMMARY_MODEL_1,
    process.env.GROQ_SUMMARY_MODEL_2,
    process.env.GROQ_SUMMARY_MODEL_3,
    'llama-3.3-70b-versatile'
].filter(Boolean);

async function groqGenerateQuestions(text, model) {
    const completion = await groq.chat.completions.create({
        messages: [{ role: 'user', content: QUESTIONS_PROMPT(text) }],
        model,
        temperature: 0.7,
        max_tokens: 4000,
        response_format: { type: 'json_object' }
    });

    const content = completion.choices[0].message.content;
    const parsed = parseJsonObjectFromText(content);
    return parsed.questions;
}

async function groqGenerateSummary(text, model) {
    const completion = await groq.chat.completions.create({
        messages: [{ role: 'user', content: SUMMARY_PROMPT(text) }],
        model,
        temperature: 0.5,
        max_tokens: 2000
    });

    return completion.choices[0].message.content;
}

async function tryGroqWithModelFallback({ kind, text }) {
    const models = kind === 'questions' ? GROQ_QUESTIONS_MODELS : GROQ_SUMMARY_MODELS;

    let lastError = null;
    for (const model of models) {
        try {
            if (kind === 'questions') {
                return await retryWithBackoff(() => groqGenerateQuestions(text, model), 2, 8000);
            }
            return await retryWithBackoff(() => groqGenerateSummary(text, model), 2, 8000);
        } catch (error) {
            lastError = error;

            // إذا كانت مشكلة limit/quota/model على هذا المودل، ننتقل للمودل التالي
            if (isModelOrQuotaError(error)) {
                console.log(`⚠️ Groq limit/quota على مودل "${model}" — الانتقال للمودل التالي...`);
                continue;
            }

            // أخطاء أخرى: اطلع فوراً (غالباً مشكلة في البرومبت/البارس/الخ)
            throw error;
        }
    }

    throw lastError || new Error('فشل Groq على جميع المودلات.');
}

// ============ Gemini (Fallback) ============

const GEMINI_MODEL_QUESTIONS = process.env.GEMINI_MODEL_QUESTIONS || 'gemini-1.5-flash';
const GEMINI_MODEL_SUMMARY = process.env.GEMINI_MODEL_SUMMARY || 'gemini-1.5-flash';

async function geminiGenerateQuestions(text) {
    const model = gemini.getGenerativeModel({
        model: GEMINI_MODEL_QUESTIONS,
        generationConfig: { temperature: 0.7 }
    });

    const result = await model.generateContent(QUESTIONS_PROMPT(text));
    const content = result?.response?.text?.() ?? '';
    const parsed = parseJsonObjectFromText(content);
    return parsed.questions;
}

async function geminiGenerateSummary(text) {
    const model = gemini.getGenerativeModel({
        model: GEMINI_MODEL_SUMMARY,
        generationConfig: { temperature: 0.5 }
    });

    const result = await model.generateContent(SUMMARY_PROMPT(text));
    return result?.response?.text?.() ?? '';
}

// ============ الواجهة الموحدة ============

async function generateQuestions(text) {
    if (groq) {
        try {
            return await tryGroqWithModelFallback({ kind: 'questions', text });
        } catch (error) {
            if (gemini && isModelOrQuotaError(error)) {
                console.log('🔁 الانتقال إلى Gemini لإنشاء الأسئلة...');
                return await retryWithBackoff(() => geminiGenerateQuestions(text), 2, 8000);
            }
            throw error;
        }
    }

    if (gemini) {
        return await retryWithBackoff(() => geminiGenerateQuestions(text), 2, 8000);
    }

    throw new Error('لم يتم إعداد مزود الذكاء الاصطناعي. أضف GROQ_API_KEY أو GEMINI_API_KEY في ملف .env');
}

async function generateSummary(text) {
    if (groq) {
        try {
            return await tryGroqWithModelFallback({ kind: 'summary', text });
        } catch (error) {
            if (gemini && isModelOrQuotaError(error)) {
                console.log('🔁 الانتقال إلى Gemini للتلخيص...');
                return await retryWithBackoff(() => geminiGenerateSummary(text), 2, 8000);
            }
            throw error;
        }
    }

    if (gemini) {
        return await retryWithBackoff(() => geminiGenerateSummary(text), 2, 8000);
    }

    throw new Error('لم يتم إعداد مزود الذكاء الاصطناعي. أضف GROQ_API_KEY أو GEMINI_API_KEY في ملف .env');
}

module.exports = { generateQuestions, generateSummary };
