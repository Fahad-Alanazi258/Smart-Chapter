// هذا ملف منطق صفحة التحليل في " SmartChapter "
// هنا ندير رفع الملف، عرض النتائج، وحفظها في بنك الأسئلة

let currentResults = null;

// عناصر واجهة صفحة التحليل
const uploadArea = document.getElementById('uploadArea');
const fileInput = document.getElementById('fileInput');
const loadingContainer = document.getElementById('loadingContainer');
const resultsContainer = document.getElementById('resultsContainer');
const saveModal = document.getElementById('saveModal');

// إعداد أحداث رفع الملف

// فتح نافذة اختيار الملف عند الضغط على منطقة الرفع
uploadArea.addEventListener('click', () => fileInput.click());

// التقاط الملف المختار من الجهاز
fileInput.addEventListener('change', (e) => {
    if (e.target.files.length > 0) {
        uploadFile(e.target.files[0]);
    }
});

// دعم السحب والإفلات داخل منطقة الرفع
uploadArea.addEventListener('dragover', (e) => {
    e.preventDefault();
    uploadArea.classList.add('drag-over');
});

uploadArea.addEventListener('dragleave', (e) => {
    e.preventDefault();
    uploadArea.classList.remove('drag-over');
});

uploadArea.addEventListener('drop', (e) => {
    e.preventDefault();
    uploadArea.classList.remove('drag-over');
    if (e.dataTransfer.files.length > 0) {
        uploadFile(e.dataTransfer.files[0]);
    }
});

// التحقق من الملف ورفعه للسيرفر

async function uploadFile(file) {
    // نتأكد إن نوع الملف مدعوم قبل الرفع
    const allowedTypes = [
        'application/pdf',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'application/msword'
    ];

    if (!allowedTypes.includes(file.type)) {
        showToast('نوع الملف غير مدعوم. ارفع ملف PDF أو Word.', 'error');
        return;
    }

    // نتأكد إن حجم الملف ما يتجاوز 10 ميجا
    if (file.size > 10 * 1024 * 1024) {
        showToast('حجم الملف كبير جداً. الحد الأقصى 10 ميجابايت.', 'error');
        return;
    }

    // نخفي منطقة الرفع ونطلع شاشة التحميل
    uploadArea.style.display = 'none';
    loadingContainer.classList.add('active');
    resultsContainer.classList.remove('active');

    // نشغل خطوات التحليل بشكل تدريجي
    animateLoadingSteps();

    try {
        const formData = new FormData();
        formData.append('file', file);

        const response = await fetch('/api/upload', {
            method: 'POST',
            body: formData
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error || 'حدث خطأ أثناء التحليل');
        }

        // إذا نجح الطلب نخلي كل الخطوات مكتملة
        completeAllSteps();

        // تأخير بسيط قبل عرض النتائج عشان الانتقال يصير أرتب
        setTimeout(() => {
            currentResults = data;
            showResults(data);
            showToast('تم تحليل الملف بنجاح ', 'success');
        }, 800);

    } catch (error) {
        console.error('Upload error:', error);
        showToast(error.message, 'error');
        resetUpload();
    }
}

// التحكم في عرض خطوات التحميل

function animateLoadingSteps() {
    const steps = ['step1', 'step2', 'step3', 'step4'];
    let current = 0;

    function nextStep() {
        if (current < steps.length) {
            const stepEl = document.getElementById(steps[current]);
            stepEl.classList.add('active');

            if (current > 0) {
                const prevEl = document.getElementById(steps[current - 1]);
                prevEl.classList.remove('active');
                prevEl.classList.add('done');
                prevEl.querySelector('.step-icon').textContent = '✓';
            }

            current++;
            if (current < steps.length) {
                setTimeout(nextStep, 1500 + Math.random() * 1000);
            }
        }
    }

    nextStep();
}

function completeAllSteps() {
    const steps = ['step1', 'step2', 'step3', 'step4'];
    steps.forEach(id => {
        const el = document.getElementById(id);
        el.classList.remove('active');
        el.classList.add('done');
        el.querySelector('.step-icon').textContent = '✓';
    });
}

// بناء وعرض نتائج التحليل

function showResults(data) {
    loadingContainer.classList.remove('active');
    resultsContainer.classList.add('active');

    // نعرض اسم الملف اللي انحلل فوق النتائج
    document.getElementById('resultFileName').textContent = data.fileName;

    // نقسم الأسئلة حسب النوع (اختيار / صح وخطأ / مقالي)
    const mcqQuestions = data.questions.filter(q => q.type === 'mcq');
    const tfQuestions = data.questions.filter(q => q.type === 'truefalse');
    const essayQuestions = data.questions.filter(q => q.type === 'essay');

    // نعرض إحصائية عدد الأسئلة لكل نوع
    const statsContainer = document.getElementById('resultsStats');
    statsContainer.innerHTML = `
        <div class="stat-badge">
            <span><i class="fa-solid fa-list-check"></i></span>
            <span>اختيار من متعدد: <span class="flow-result-count">${mcqQuestions.length}</span></span>
        </div>
        <div class="stat-badge">
            <span><i class="fa-solid fa-circle-check"></i></span>
            <span>صح / خطأ: <span class="flow-result-count">${tfQuestions.length}</span></span>
        </div>
        <div class="stat-badge">
            <span><i class="fa-solid fa-pen-fancy"></i></span>
            <span>مقالية: <span class="flow-result-count">${essayQuestions.length}</span></span>
        </div>
    `;

    // نعبّي كل تبويب بالأسئلة الخاصة فيه
    renderQuestions('tab-mcq', mcqQuestions, 'mcq');
    renderQuestions('tab-truefalse', tfQuestions, 'truefalse');
    renderQuestions('tab-essay', essayQuestions, 'essay');

    // نعرض الملخص في تبويبه
    document.getElementById('tab-summary').innerHTML = `
        <div class="summary-content">${data.summary}</div>
    `;

    // نفعل التنقل بين الأقسام بعد ما يجهز المحتوى
    setupTabs();
}

// إنشاء بطاقات الأسئلة لكل نوع

function renderQuestions(containerId, questions, type) {
    const container = document.getElementById(containerId);

    if (questions.length === 0) {
        container.innerHTML = `
            <div class="empty-state" style="padding: 40px;">
                <p style="color: var(--text-muted);">لا توجد أسئلة من هذا النوع</p>
            </div>
        `;
        return;
    }

    container.innerHTML = questions.map((q, index) => {
        let optionsHtml = '';
        const letters = ['أ', 'ب', 'ج', 'د'];

        if (type === 'mcq' && q.options) {
            optionsHtml = `
                <div class="options-list">
                    ${q.options.map((opt, i) => `
                        <div class="option-item" data-correct="${opt === q.correctAnswer}" onclick="checkAnswer(this)">
                            <div class="option-letter">${letters[i] || (i + 1)}</div>
                            <span>${opt}</span>
                        </div>
                    `).join('')}
                </div>
            `;
        } else if (type === 'truefalse') {
            optionsHtml = `
                <div class="options-list">
                    <div class="option-item" data-correct="${q.correctAnswer === 'صح' || q.correctAnswer === 'صحيح' || q.correctAnswer === 'True' || q.correctAnswer === 'true'}" onclick="checkAnswer(this)">
                        <div class="option-letter">✓</div>
                        <span>صح</span>
                    </div>
                    <div class="option-item" data-correct="${q.correctAnswer === 'خطأ' || q.correctAnswer === 'خاطئ' || q.correctAnswer === 'False' || q.correctAnswer === 'false'}" onclick="checkAnswer(this)">
                        <div class="option-letter">✗</div>
                        <span>خطأ</span>
                    </div>
                </div>
            `;
        }

        return `
            <div class="question-card">
                <div class="question-header">
                    <div class="question-num">${index + 1}</div>
                    <span class="question-type-badge ${type}">${getQuestionTypeName(type)}</span>
                </div>
                <div class="question-text">${q.question}</div>
                ${optionsHtml}
                <button class="show-answer-btn" onclick="toggleAnswer(this)">
                    <i class="fa-solid fa-eye"></i> عرض الإجابة
                </button>
                <div class="answer-section">
                    <div class="answer-label"><i class="fa-solid fa-circle-check"></i> الإجابة الصحيحة:</div>
                    <div class="answer-text">${q.correctAnswer}</div>
                    ${q.explanation ? `
                        <div style="margin-top: 10px;">
                            <div class="answer-label" style="color: var(--secondary-light);"><i class="fa-solid fa-lightbulb"></i> الشرح:</div>
                            <div class="answer-text">${q.explanation}</div>
                        </div>
                    ` : ''}
                </div>
            </div>
        `;
    }).join('');
}

// التفاعل مع خيارات الأسئلة

function checkAnswer(optionEl) {
    const parent = optionEl.closest('.options-list');
    const allOptions = parent.querySelectorAll('.option-item');

    // نمنع المستخدم يجاوب نفس السؤال مرتين
    if (parent.dataset.answered === 'true') return;
    parent.dataset.answered = 'true';

    allOptions.forEach(opt => {
        if (opt.dataset.correct === 'true') {
            opt.classList.add('correct');
        } else if (opt === optionEl && opt.dataset.correct === 'false') {
            opt.classList.add('wrong');
        }
    });

    // بعد الإجابة نطلع الحل الصحيح والشرح إذا موجود
    const answerSection = optionEl.closest('.question-card').querySelector('.answer-section');
    answerSection.classList.add('visible');
}

function toggleAnswer(btn) {
    const answerSection = btn.nextElementSibling;
    if (answerSection.classList.contains('visible')) {
        answerSection.classList.remove('visible');
        btn.innerHTML = '<i class="fa-solid fa-eye"></i> عرض الإجابة';
    } else {
        answerSection.classList.add('visible');
        btn.innerHTML = '<i class="fa-solid fa-eye-slash"></i> إخفاء الإجابة';
    }
}

// إدارة الأقسام

function setupTabs() {
    const tabBtns = document.querySelectorAll('.tab-btn');
    const tabContents = document.querySelectorAll('.tab-content');

    tabBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            tabBtns.forEach(b => b.classList.remove('active'));
            tabContents.forEach(c => c.classList.remove('active'));

            btn.classList.add('active');
            document.getElementById(`tab-${btn.dataset.tab}`).classList.add('active');
        });
    });
}

// حفظ نتائج التحليل في بنك الأسئلة

function openSaveModal() {
    // ما نسمح بالحفظ إلا إذا المستخدم مسجل دخول
    if (!isLoggedIn()) {
        showToast('يرجى تسجيل الدخول أولاً لحفظ الأسئلة', 'error');
        setTimeout(() => {
            window.location.href = '/auth';
        }, 1500);
        return;
    }

    saveModal.classList.add('active');
    document.getElementById('bankTitle').value = '';
    document.getElementById('bankTitle').focus();
}

function closeSaveModal() {
    saveModal.classList.remove('active');
}

async function saveToBank() {
    const title = document.getElementById('bankTitle').value.trim();

    if (!title) {
        showToast('يرجى إدخال عنوان لبنك الأسئلة', 'error');
        return;
    }

    if (!currentResults) {
        showToast('لا توجد نتائج لحفظها', 'error');
        return;
    }

    if (!isLoggedIn()) {
        showToast('يرجى تسجيل الدخول أولاً', 'error');
        window.location.href = '/auth';
        return;
    }

    try {
        await apiRequest('/api/bank', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                title,
                sourceFileName: currentResults.fileName,
                summary: currentResults.summary,
                questions: currentResults.questions
            })
        });

        closeSaveModal();
        showToast('تم حفظ بنك الأسئلة بنجاح!', 'success');
    } catch (error) {
        showToast(error.message, 'error');
    }
}

// إغلاق نافذة الحفظ عند الضغط خارجها
saveModal.addEventListener('click', (e) => {
    if (e.target === saveModal) closeSaveModal();
});

// إعادة تهيئة واجهة الرفع

function resetUpload() {
    uploadArea.style.display = '';
    loadingContainer.classList.remove('active');
    resultsContainer.classList.remove('active');
    fileInput.value = '';
    currentResults = null;

    // نرجع خطوات التحليل لوضع البداية
    ['step1', 'step2', 'step3', 'step4'].forEach(id => {
        const el = document.getElementById(id);
        el.classList.remove('active', 'done');
        el.querySelector('.step-icon').textContent = id.replace('step', '');
    });
}
