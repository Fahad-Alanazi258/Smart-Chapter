const fs = require('fs');
const path = require('path');
const pdfParse = require('pdf-parse');
const mammoth = require('mammoth');

/**
 * استخراج النص من ملف PDF
 */
async function parsePDF(filePath) {
    const dataBuffer = fs.readFileSync(filePath);
    const data = await pdfParse(dataBuffer);
    return data.text;
}

/**
 * استخراج النص من ملف Word (docx)
 */
async function parseWord(filePath) {
    const result = await mammoth.extractRawText({ path: filePath });
    return result.value;
}

/**
 * تحديد نوع الملف واستخراج النص
 */
async function parseFile(filePath, originalName) {
    const ext = path.extname(originalName).toLowerCase();

    if (ext === '.pdf') {
        return await parsePDF(filePath);
    } else if (ext === '.docx' || ext === '.doc') {
        return await parseWord(filePath);
    } else {
        throw new Error('نوع الملف غير مدعوم. يرجى رفع ملف PDF أو Word.');
    }
}

module.exports = { parsePDF, parseWord, parseFile };
