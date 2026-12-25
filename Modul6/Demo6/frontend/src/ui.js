import { clearSession, getToken, getUser, isAdmin, isCreator, logout } from './api.js';

export const escapeHtml = (str = '') =>
    String(str).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function showAlert(el, type, message) {
    if (!el) return;
    el.className = `alert alert-${type}`;
    el.textContent = message;
}

export function hideAlert(el) {
    if (!el) return;
    el.className = 'alert hidden';
    el.textContent = '';
}

export function clearFieldErrors(form) {
    form.querySelectorAll('.field-error').forEach((el) => (el.textContent = ''));
    form.querySelectorAll('.invalid').forEach((el) => el.classList.remove('invalid'));
}

export function showFieldErrors(form, errors = {}) {
    Object.entries(errors).forEach(([field, messages]) => {
        const errorEl = form.querySelector(`[data-error-for="${field}"]`);
        const input = form.elements[field];
        if (errorEl) errorEl.textContent = [].concat(messages).join(' ');
        if (input) input.classList.add('invalid');
    });
    form.querySelector('.invalid')?.focus();
}

export function bindClearOnInput(form) {
    form.addEventListener('input', (e) => {
        if (!e.target.name) return;
        e.target.classList.remove('invalid');
        const errorEl = form.querySelector(`[data-error-for="${e.target.name}"]`);
        if (errorEl) errorEl.textContent = '';
    });
}

export function setBusy(btn, busy, label) {
    if (!btn) return;
    btn.disabled = busy;
    if (label) btn.textContent = label;
}

/**
 * Render navbar sesuai status login & role.
 * Menu Creator Studio HANYA muncul jika role === 'creator'.
 */
export function renderNavbar(activePage) {
    const nav = document.getElementById('navbar');
    if (!nav) return;

    const user = getToken() ? getUser() : null;
    const creator = isCreator();
    const admin = isAdmin();

    nav.innerHTML = `
        <div class="nav-inner">
            <a class="brand" href="/index.html">
                <span class="brand-dot">▶</span> Flip<span>Play</span>
            </a>
            <nav class="nav-links" aria-label="Navigasi utama">
                <a href="/index.html" class="${activePage === 'home' ? 'active' : ''}">Katalog</a>
                ${creator ? `<a href="/studio.html" class="${activePage === 'studio' ? 'active' : ''}">Creator Studio</a>` : ''}
                ${admin ? `<a href="/admin.html" class="${activePage === 'admin' ? 'active' : ''}">Admin Panel</a>` : ''}
            </nav>
            <div class="nav-auth">
                ${user ? `
                    <span class="user-pill">
                        ${escapeHtml(user.name)}
                        <span class="badge badge-${user.role}">${escapeHtml(user.role)}</span>
                    </span>
                    <button type="button" class="btn btn-outline btn-sm" id="nav-logout">Logout</button>
                ` : `
                    <a href="/login.html" class="btn btn-outline btn-sm ${activePage === 'login' ? 'active' : ''}">Login</a>
                    <a href="/register.html" class="btn btn-primary btn-sm ${activePage === 'register' ? 'active' : ''}">Register</a>
                `}
            </div>
        </div>
    `;

    const logoutBtn = document.getElementById('nav-logout');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', async () => {
            setBusy(logoutBtn, true, 'Keluar...');
            try {
                await logout();
            } catch {
                // Token mungkin sudah tidak valid di server; tetap hapus sesi lokal
            }
            clearSession();
            window.location.href = '/login.html?reason=logged_out';
        });
    }
}
