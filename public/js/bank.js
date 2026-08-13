// هذا ملف إدارة بنك الأسئلة في " SmartChapter "
// هنا نجيب البنوك، نعرض التفاصيل، ونتعامل مع الحذف

let deleteTargetId = null;

// التحقق من تسجيل الدخول قبل تحميل المحتوى

document.addEventListener('DOMContentLoaded', () => {
    if (!isLoggedIn()) {
        // إذا المستخدم مو مسجل دخول نعرض له رسالة مع رابط تسجيل الدخول
        const grid = document.getElementById('bankGrid');
        const emptyState = document.getElementById('emptyState');
        grid.style.display = 'none';
        emptyState.style.display = 'block';
        emptyState.innerHTML = `
            <div class="empty-state-icon"><i class="fa-solid fa-lock"></i></div>
            <h3>يرجى تسجيل الدخول</h3>
            <p>سجّل دخولك للوصول لبنك أسئلتك المحفوظة</p>
            <a href="/auth" class="btn btn-primary">
                <i class="fa-solid fa-right-to-bracket"></i> تسجيل الدخول
            </a>
        `;
        return;
    }
    loadBanks();
});

// جلب قائمة بنوك الأسئلة من السيرفر

async function loadBanks() {
    const grid = document.getElementById('bankGrid');
    const emptyState = document.getElementById('emptyState');

    try {
        const data = await apiRequest('/api/bank');
        const banks = data.banks;

        if (!banks || banks.length === 0) {
            grid.style.display = 'none';
            emptyState.style.display = 'block';
            return;
        }

        grid.style.display = 'grid';
        emptyState.style.display = 'none';

        grid.innerHTML = banks.map(bank => `
            <div class="bank-card" onclick="viewBank('${bank._id}')">
                <div class="bank-card-header">
                    <h3>${bank.title}</h3>
                </div>
                <div class="bank-card-meta">
                    <span><i class="fa-solid fa-folder-open"></i> ${bank.sourceFileName}</span>
                    <span><i class="fa-solid fa-list-check"></i> <span class="flow-result-count">${bank.questionCount}</span> سؤال</span>
                    <span><i class="fa-solid fa-calendar-days"></i> ${formatDate(bank.createdAt)}</span>
                </div>
                <div class="bank-card-actions">
                    <button class="btn btn-secondary btn-sm" onclick="event.stopPropagation(); viewBank('${bank._id}')">
                        <i class="fa-solid fa-eye"></i> عرض
                    </button>
                    <button class="btn btn-danger btn-sm" onclick="event.stopPropagation(); openDeleteModal('${bank._id}')">
                        <i class="fa-solid fa-trash-can"></i> حذف
                    </button>
                </div>
            </div>
        `).join('');

    } catch (error) {
        showToast('حدث خطأ في تحميل بنوك الأسئلة', 'error');
        console.error(error);
    }
}

// عرض تفاصيل بنك أسئلة محدد

async function viewBank(id) {
    const modal = document.getElementById('detailModal');

    try {
        const data = await apiRequest(`/api/bank/${id}`);
        const bank = data.bank;

        document.getElementById('detailTitle').textContent = bank.title;

        // نعبّي قسم الملخص
        document.getElementById('detailSummary').innerHTML = `
            <div style="margin-bottom: 16px;">
                <h4 style="color: var(--primary-light); margin-bottom: 8px;"><i class="fa-solid fa-clipboard-list"></i> الملخص</h4>
                <div class="summary-content" style="font-size: 0.92rem; padding: 20px;">${bank.summary}</div>
            </div>
        `;

        // نجهز بطاقات الأسئلة داخل نافذة التفاصيل
        const questionsContainer = document.getElementById('detailQuestions');
        const letters = ['أ', 'ب', 'ج', 'د'];

        questionsContainer.innerHTML = bank.questions.map((q, index) => {
            let optionsHtml = '';

            if (q.type === 'mcq' && q.options) {
                optionsHtml = q.options.map((opt, i) => `
                    <div class="option-item ${opt === q.correctAnswer ? 'correct' : ''}" style="cursor: default;">
                        <div class="option-letter">${letters[i] || (i + 1)}</div>
                        <span>${opt}</span>
                    </div>
                `).join('');
            } else if (q.type === 'truefalse') {
                const isTrue = q.correctAnswer === 'صح' || q.correctAnswer === 'صحيح' || q.correctAnswer === 'True' || q.correctAnswer === 'true';
                optionsHtml = `
                    <div class="option-item ${isTrue ? 'correct' : ''}" style="cursor: default;">
                        <div class="option-letter">✓</div>
                        <span>صح</span>
                    </div>
                    <div class="option-item ${!isTrue ? 'correct' : ''}" style="cursor: default;">
                        <div class="option-letter">✗</div>
                        <span>خطأ</span>
                    </div>
                `;
            }

            return `
                <div class="question-card">
                    <div class="question-header">
                        <div class="question-num">${index + 1}</div>
                        <span class="question-type-badge ${q.type}">${getQuestionTypeName(q.type)}</span>
                    </div>
                    <div class="question-text">${q.question}</div>
                    ${optionsHtml ? `<div class="options-list">${optionsHtml}</div>` : ''}
                    <div class="answer-section visible">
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

        modal.classList.add('active');

    } catch (error) {
        showToast('حدث خطأ في تحميل بنك الأسئلة', 'error');
        console.error(error);
    }
}

function closeDetailModal() {
    document.getElementById('detailModal').classList.remove('active');
}

// حذف بنك أسئلة بعد تأكيد المستخدم

function openDeleteModal(id) {
    deleteTargetId = id;
    const modal = document.getElementById('deleteModal');
    modal.classList.add('active');

    document.getElementById('confirmDeleteBtn').onclick = async () => {
        try {
            await apiRequest(`/api/bank/${deleteTargetId}`, { method: 'DELETE' });
            closeDeleteModal();
            showToast('تم حذف بنك الأسئلة بنجاح', 'success');
            loadBanks();
        } catch (error) {
            showToast('حدث خطأ أثناء الحذف', 'error');
        }
    };
}

function closeDeleteModal() {
    document.getElementById('deleteModal').classList.remove('active');
    deleteTargetId = null;
}

// نقفل النافذة إذا ضغط المستخدم خارج المحتوى
document.getElementById('detailModal').addEventListener('click', (e) => {
    if (e.target.id === 'detailModal') closeDetailModal();
});

document.getElementById('deleteModal').addEventListener('click', (e) => {
    if (e.target.id === 'deleteModal') closeDeleteModal();
});
