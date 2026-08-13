// هذا ملف الأدوات المشتركة في SmartChapter
// فيه دوال مساعدة للمصادقة، الطلبات، الإشعارات، وشريط التنقل

const API_BASE = '';

// دوال مساعدة للمصادقة

// نرجع التوكن المخزن في المتصفح
function getToken() {
    return localStorage.getItem('token');
}

// نتحقق هل المستخدم مسجل دخول أو لا
function isLoggedIn() {
    return !!getToken();
}

// نقرأ بيانات المستخدم من التخزين المحلي
function getUser() {
    const user = localStorage.getItem('user');
    return user ? JSON.parse(user) : null;
}

// تسجيل خروج: نحذف بيانات الجلسة ونحوّل لصفحة الدخول
function logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    window.location.href = '/auth';
}

// نستخدمها للصفحات اللي لازم فيها تسجيل دخول
function requireAuth() {
    if (!isLoggedIn()) {
        window.location.href = '/auth';
        return false;
    }
    return true;
}

// دوال الاتصال بواجهات API

// نرسل طلب API ونضيف التوكن تلقائيًا إذا موجود
async function apiRequest(url, options = {}) {
    // إذا المستخدم مسجل دخول نضيف Authorization header
    const token = getToken();
    if (token) {
        if (!options.headers) options.headers = {};
        options.headers['Authorization'] = `Bearer ${token}`;
    }

    const response = await fetch(`${API_BASE}${url}`, options);
    const data = await response.json();

    if (!response.ok) {
        // إذا الجلسة انتهت (401) نحذف البيانات ونحوّل للدخول
        if (response.status === 401) {
            localStorage.removeItem('token');
            localStorage.removeItem('user');
            if (window.location.pathname !== '/auth') {
                window.location.href = '/auth';
            }
        }
        throw new Error(data.error || 'حدث خطأ في الاتصال بالسيرفر');
    }
    return data;
}

// نظام الإشعارات السريعة (Toast)

// نعرض تنبيه مؤقت للمستخدم أعلى الصفحة
function showToast(message, type = 'info') {
    const container = document.getElementById('toastContainer');
    if (!container) return;
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;

    const icons = { success: '✅', error: '❌', info: 'ℹ️' };
    toast.innerHTML = `<span>${icons[type] || 'ℹ️'}</span><span>${message}</span>`;

    container.appendChild(toast);

    setTimeout(() => {
        toast.style.opacity = '0';
        toast.style.transform = 'translateX(-20px)';
        setTimeout(() => toast.remove(), 300);
    }, 4000);
}

// أدوات مساعدة عامة

// تنسيق التاريخ بصيغة عربية مناسبة للعرض
function formatDate(dateStr) {
    const date = new Date(dateStr);
    return date.toLocaleDateString('ar-SA', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
}

// تحويل نوع السؤال لنص عربي واضح في الواجهة
function getQuestionTypeName(type) {
    const names = {
        mcq: 'اختيار من متعدد',
        truefalse: 'صح / خطأ',
        essay: 'سؤال مقالي'
    };
    return names[type] || type;
}

// إنشاء عنصر HTML بشكل مختصر
function createElement(tag, className, innerHTML) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (innerHTML) el.innerHTML = innerHTML;
    return el;
}

// إدارة عناصر شريط التنقل

// نحدث شريط التنقل حسب حالة تسجيل الدخول
function updateNavbar() {
    const navLinks = document.getElementById('navLinks');
    if (!navLinks) return;

    // نحذف عنصر المصادقة القديم قبل ما نبنيه من جديد
    const existingAuthLi = navLinks.querySelector('.nav-auth-item');
    if (existingAuthLi) existingAuthLi.remove();

    if (isLoggedIn()) {
        const user = getUser();
        const li = document.createElement('li');
        li.className = 'nav-auth-item';
        li.innerHTML = `
            <div class="nav-user-menu">
                <button class="nav-user-btn" onclick="toggleUserMenu()">
                    <span class="nav-user-avatar">${user ? user.name.charAt(0) : '؟'}</span>
                    <span class="nav-user-name">${user ? user.name : 'المستخدم'}</span>
                </button>
                <div class="nav-user-dropdown" id="userDropdown">
                    <div class="nav-user-info">
                        <span class="nav-user-email">${user ? user.email : ''}</span>
                    </div>
                    <button class="nav-dropdown-item" onclick="logout()">
                        🚪 تسجيل الخروج
                    </button>
                </div>
            </div>
        `;
        navLinks.appendChild(li);
    } else {
        const li = document.createElement('li');
        li.className = 'nav-auth-item';
        li.innerHTML = `<a href="/auth" class="btn btn-primary btn-sm nav-login-btn">🔐 تسجيل الدخول</a>`;
        navLinks.appendChild(li);
    }
}

function toggleUserMenu() {
    const dropdown = document.getElementById('userDropdown');
    if (dropdown) {
        dropdown.classList.toggle('active');
    }
}

// نقفل قائمة المستخدم إذا ضغط براها
document.addEventListener('click', (e) => {
    const dropdown = document.getElementById('userDropdown');
    if (dropdown && !e.target.closest('.nav-user-menu')) {
        dropdown.classList.remove('active');
    }
});

// تأثير بسيط لشريط التنقل وقت التمرير
window.addEventListener('scroll', () => {
    const navbar = document.getElementById('navbar');
    if (navbar) {
        if (window.scrollY > 50) {
            navbar.classList.add('scrolled');
        } else {
            navbar.classList.remove('scrolled');
        }
    }
});

// أول ما الصفحة تتحمل نحدث شريط التنقل
document.addEventListener('DOMContentLoaded', updateNavbar);
