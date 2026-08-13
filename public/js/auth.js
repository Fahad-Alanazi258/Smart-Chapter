// هذا ملف تسجيل الدخول وإنشاء الحساب في " SmartChapter"
// هنا ندير التبديل بين النماذج والتحقق من البيانات وحفظ الجلسة

// إذا المستخدم مسجل دخول من قبل، نحوله مباشرة لصفحة التحليل
if (isLoggedIn()) {
    window.location.href = '/app';
}

// إدارة التبديل بين نموذج الدخول ونموذج التسجيل

function switchTo(mode) {
    const loginForm = document.getElementById('loginForm');
    const registerForm = document.getElementById('registerForm');
    const loginToggle = document.getElementById('loginToggle');
    const registerToggle = document.getElementById('registerToggle');
    const slider = document.getElementById('toggleSlider');

    // نمسح رسائل الخطأ قبل التبديل بين النماذج
    document.getElementById('loginError').textContent = '';
    document.getElementById('registerError').textContent = '';

    if (mode === 'login') {
        loginForm.classList.add('active');
        registerForm.classList.remove('active');
        loginToggle.classList.add('active');
        registerToggle.classList.remove('active');
        slider.style.transform = 'translateX(0)';
        document.title = 'تسجيل الدخول | SmartChapter';
    } else {
        registerForm.classList.add('active');
        loginForm.classList.remove('active');
        registerToggle.classList.add('active');
        loginToggle.classList.remove('active');
        slider.style.transform = 'translateX(-100%)';
        document.title = 'إنشاء حساب | SmartChapter';
    }
}

// معالجة تسجيل الدخول

async function handleLogin(e) {
    e.preventDefault();

    const email = document.getElementById('loginEmail').value.trim();
    const password = document.getElementById('loginPassword').value;
    const errorEl = document.getElementById('loginError');
    const btn = document.getElementById('loginBtn');

    errorEl.textContent = '';

    if (!email || !password) {
        errorEl.textContent = 'يرجى ملء جميع الحقول';
        return;
    }

    // نفعل حالة التحميل عشان نمنع ضغط الزر أكثر من مرة
    setLoading(btn, true);

    try {
        const response = await fetch('/api/auth/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error || 'حدث خطأ أثناء تسجيل الدخول');
        }

        // نخزن التوكن وبيانات المستخدم في المتصفح
        localStorage.setItem('token', data.token);
        localStorage.setItem('user', JSON.stringify(data.user));

        showToast('تم تسجيل الدخول بنجاح', 'success');

        // بعد النجاح نحول المستخدم لصفحة التحليل
        setTimeout(() => {
            window.location.href = '/app';
        }, 500);

    } catch (error) {
        errorEl.textContent = error.message;
        shakeElement(errorEl);
    } finally {
        setLoading(btn, false);
    }
}

// معالجة إنشاء حساب جديد

async function handleRegister(e) {
    e.preventDefault();

    const name = document.getElementById('registerName').value.trim();
    const email = document.getElementById('registerEmail').value.trim();
    const password = document.getElementById('registerPassword').value;
    const passwordConfirm = document.getElementById('registerPasswordConfirm').value;
    const errorEl = document.getElementById('registerError');
    const btn = document.getElementById('registerBtn');

    errorEl.textContent = '';

    if (!name || !email || !password || !passwordConfirm) {
        errorEl.textContent = 'يرجى ملء جميع الحقول';
        return;
    }

    if (password.length < 6) {
        errorEl.textContent = 'كلمة المرور يجب أن تكون 6 أحرف على الأقل';
        return;
    }

    if (password !== passwordConfirm) {
        errorEl.textContent = 'كلمتا المرور غير متطابقتين';
        return;
    }

    // نفعل حالة التحميل لين يخلص الطلب
    setLoading(btn, true);

    try {
        const response = await fetch('/api/auth/register', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name, email, password })
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error || 'حدث خطأ أثناء إنشاء الحساب');
        }

        // نخزن بيانات الجلسة بعد إنشاء الحساب
        localStorage.setItem('token', data.token);
        localStorage.setItem('user', JSON.stringify(data.user));

        showToast('تم إنشاء الحساب بنجاح! 🎉', 'success');

        // بعد التسجيل نحول المستخدم مباشرة لصفحة التحليل
        setTimeout(() => {
            window.location.href = '/app';
        }, 500);

    } catch (error) {
        errorEl.textContent = error.message;
        shakeElement(errorEl);
    } finally {
        setLoading(btn, false);
    }
}

// دوال مساعدة لواجهة المصادقة

function togglePasswordVisibility(inputId, btn) {
    const input = document.getElementById(inputId);
    if (input.type === 'password') {
        input.type = 'text';
        btn.textContent = '🙈';
    } else {
        input.type = 'password';
        btn.textContent = '👁️';
    }
}

function setLoading(btn, loading) {
    const text = btn.querySelector('.btn-text');
    const loader = btn.querySelector('.btn-loader');
    if (loading) {
        text.style.display = 'none';
        loader.style.display = 'inline-block';
        btn.disabled = true;
    } else {
        text.style.display = 'inline';
        loader.style.display = 'none';
        btn.disabled = false;
    }
}

function shakeElement(el) {
    el.classList.add('shake');
    setTimeout(() => el.classList.remove('shake'), 500);
}
