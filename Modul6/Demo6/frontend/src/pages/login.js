import '../style.css';
import { login, saveSession } from '../api.js';
import {
    bindClearOnInput, clearFieldErrors, hideAlert, renderNavbar,
    setBusy, showAlert, showFieldErrors,
} from '../ui.js';

renderNavbar('login');

const form = document.getElementById('login-form');
const btn = document.getElementById('btn-login');
const alertEl = document.getElementById('login-alert');

bindClearOnInput(form);

// Tampilkan pesan alasan redirect (401 / route guard / register / logout)
const REASON_MESSAGES = {
    expired: ['error', 'Sesi Anda telah berakhir atau token tidak valid. Silakan login kembali.'],
    unauthenticated: ['warn', 'Silakan login terlebih dahulu untuk mengakses halaman tersebut.'],
    forbidden: ['error', 'Akses ditolak. Halaman Creator Studio hanya dapat diakses oleh role creator.'],
    forbidden_admin: ['error', 'Akses ditolak. Halaman Admin Panel hanya dapat diakses oleh role admin.'],
    registered: ['success', 'Registrasi berhasil! Silakan login menggunakan akun baru Anda.'],
    logged_out: ['success', 'Anda telah berhasil logout.'],
};

const reason = new URLSearchParams(window.location.search).get('reason');
if (reason && REASON_MESSAGES[reason]) {
    const [type, msg] = REASON_MESSAGES[reason];
    showAlert(alertEl, type, msg);
}

// Tombol bantu isi akun demo
document.querySelectorAll('[data-fill]').forEach((el) => {
    el.addEventListener('click', () => {
        form.elements.email.value = el.dataset.fill;
        form.elements.password.value = 'password123';
        clearFieldErrors(form);
    });
});

form.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearFieldErrors(form);
    hideAlert(alertEl);
    setBusy(btn, true, 'Memproses...');

    try {
        const { data } = await login(
            form.elements.email.value.trim(),
            form.elements.password.value
        );
        saveSession(data.token, data.user);
        window.location.href = '/index.html';
    } catch (err) {
        if (err.status === 422) {
            showFieldErrors(form, err.errors);
        } else {
            showAlert(alertEl, 'error', err.message);
        }
    } finally {
        setBusy(btn, false, 'Login');
    }
});
