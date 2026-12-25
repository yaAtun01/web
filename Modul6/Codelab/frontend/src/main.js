import './style.css';
import {
    ApiError, getBooks, createBook, updateBook, deleteBook,
    login, logout, getUser, saveSession, clearSession,
} from './api.js';

const $ = (id) => document.getElementById(id);
const els = {
    session: $('session-box'),
    loginPanel: $('login-panel'),
    loginForm: $('login-form'),
    loginBtn: $('btn-login'),
    loginAlert: $('login-alert'),
    bookPanel: $('book-panel'),
    form: $('book-form'),
    formTitle: $('form-title'),
    submit: $('btn-submit'),
    cancelEdit: $('btn-cancel-edit'),
    formAlert: $('form-alert'),
    list: $('book-list'),
    status: $('catalog-status'),
    catalogAlert: $('catalog-alert'),
    pagination: $('pagination'),
    refresh: $('btn-refresh'),
};

let currentPage = 1;
let currentMeta = null;
let books = [];
let highlightId = null;

const isAdmin = () => getUser()?.role === 'admin';

const escapeHtml = (str = '') =>
    String(str).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// ================= UTIL FORM =================
function showAlert(el, type, message) {
    el.className = `alert alert-${type}`;
    el.textContent = message;
}
function hideAlert(el) {
    el.className = 'alert hidden';
    el.textContent = '';
}
function clearFieldErrors(form) {
    form.querySelectorAll('.field-error').forEach((el) => (el.textContent = ''));
    form.querySelectorAll('.invalid').forEach((el) => el.classList.remove('invalid'));
}
function showFieldErrors(form, errors) {
    Object.entries(errors).forEach(([field, messages]) => {
        const errorEl = form.querySelector(`[data-error-for="${field}"]`);
        const input = form.elements[field];
        if (errorEl) errorEl.textContent = [].concat(messages).join(' ');
        if (input) input.classList.add('invalid');
    });
    form.querySelector('.invalid')?.focus();
}
function setBusy(btn, busy, label) {
    btn.disabled = busy;
    if (label) btn.textContent = label;
}

// ================= SESSION / UI ROLE =================
function renderSession() {
    const user = getUser();
    els.loginPanel.classList.toggle('hidden', !!user);
    els.bookPanel.classList.toggle('hidden', !isAdmin());

    els.session.innerHTML = user
        ? `<span>Login sebagai <strong>${escapeHtml(user.name)}</strong> <span class="badge ${isAdmin() ? 'ok' : ''}">${escapeHtml(user.role)}</span></span>
           <button type="button" class="btn btn-light" id="btn-logout">Logout</button>`
        : `<span class="muted">Belum login — hanya bisa melihat katalog</span>`;

    $('btn-logout')?.addEventListener('click', handleLogout);
    if (user && !isAdmin()) {
        showAlert(els.catalogAlert, 'error', 'Akun ini bukan admin: hanya bisa melihat katalog.');
    }
}

async function handleLogin(e) {
    e.preventDefault();
    clearFieldErrors(els.loginForm);
    hideAlert(els.loginAlert);
    setBusy(els.loginBtn, true, 'Memproses...');

    try {
        const { data } = await login(els.loginForm.elements.email.value.trim(), els.loginForm.elements.password.value);
        saveSession(data.token, data.user);
        els.loginForm.reset();
        hideAlert(els.catalogAlert);
        renderSession();
        renderBooks(); // tampilkan tombol edit/hapus
    } catch (err) {
        if (err.status === 422) showFieldErrors(els.loginForm, err.errors);
        else showAlert(els.loginAlert, 'error', err.status === 401 ? 'Email atau password salah.' : err.message);
    } finally {
        setBusy(els.loginBtn, false, 'Login');
    }
}

async function handleLogout() {
    try { await logout(); } catch { /* token mungkin sudah kedaluwarsa, abaikan */ }
    clearSession();
    resetForm();
    hideAlert(els.catalogAlert);
    renderSession();
    renderBooks();
}

// Dipanggil saat API membalas 401/403 pada aksi admin
function handleAuthError(err, alertEl) {
    showAlert(alertEl, 'error', err.message);
    if (err.status === 401) renderSession(); // session sudah dihapus apiFetch -> tampilkan login
}

// ================= KATALOG (GET) =================
function renderLoading() {
    els.status.innerHTML = '';
    els.pagination.innerHTML = '';
    els.list.innerHTML = Array.from({ length: 6 }, () => `<li class="card skeleton"><span></span><span></span><span></span></li>`).join('');
}

function renderError(message) {
    els.list.innerHTML = '';
    els.pagination.innerHTML = '';
    els.status.innerHTML = `
        <div class="state state-error">
            <p><strong>Gagal memuat katalog.</strong></p>
            <p>${escapeHtml(message)}</p>
            <button type="button" class="btn" id="btn-retry">Coba Lagi</button>
        </div>`;
    $('btn-retry').addEventListener('click', () => loadBooks(currentPage));
}

function renderBooks() {
    if (!books.length) {
        els.list.innerHTML = '';
        els.pagination.innerHTML = '';
        els.status.innerHTML = `<div class="state">Belum ada buku di database.</div>`;
        return;
    }

    els.status.innerHTML = currentMeta ? `<p class="muted">Total ${currentMeta.total} buku</p>` : '';
    els.list.innerHTML = books.map((b) => `
        <li class="card ${b.id === highlightId ? 'card-new' : ''}" data-id="${b.id}">
            ${b.file_url ? `<img src="${escapeHtml(b.file_url)}" alt="Sampul ${escapeHtml(b.title)}" class="cover">` : `<div class="cover cover-empty">📘</div>`}
            <h3>${escapeHtml(b.title)}</h3>
            <p class="muted">oleh ${escapeHtml(b.author)}</p>
            <span class="badge ${b.is_available ? 'ok' : 'no'}">${b.is_available ? 'Tersedia' : 'Dipinjam'}</span>
            ${b.member ? `<p class="muted small">Peminjam: ${escapeHtml(b.member.name)}</p>` : ''}
            ${isAdmin() ? `
            <div class="card-actions">
                <button type="button" class="btn btn-sm" data-action="edit" data-id="${b.id}">✏️ Edit</button>
                <button type="button" class="btn btn-sm btn-danger" data-action="delete" data-id="${b.id}">🗑️ Hapus</button>
            </div>` : ''}
        </li>`).join('');

    renderPagination();
}

function renderPagination() {
    const m = currentMeta;
    if (!m || m.last_page <= 1) {
        els.pagination.innerHTML = '';
        return;
    }
    els.pagination.innerHTML = `
        <button type="button" class="btn" data-page="${m.current_page - 1}" ${m.current_page === 1 ? 'disabled' : ''}>‹ Sebelumnya</button>
        <span>Halaman ${m.current_page} / ${m.last_page}</span>
        <button type="button" class="btn" data-page="${m.current_page + 1}" ${m.current_page === m.last_page ? 'disabled' : ''}>Berikutnya ›</button>`;
}

async function loadBooks(page = 1) {
    currentPage = page;
    renderLoading();
    try {
        const { data } = await getBooks(page);
        books = data.data || [];
        currentMeta = data.meta || null;
        // halaman jadi kosong (mis. setelah hapus item terakhir) -> mundur satu halaman
        if (!books.length && page > 1) return loadBooks(page - 1);
        renderBooks();
    } catch (err) {
        renderError(err.message);
    }
}

// ================= FORM TAMBAH (POST) & EDIT (PATCH) =================
function resetForm() {
    els.form.reset();
    els.form.elements.id.value = '';
    clearFieldErrors(els.form);
    els.formTitle.textContent = 'Tambah Buku';
    els.submit.textContent = 'Tambah Buku';
    els.cancelEdit.classList.add('hidden');
}

function startEdit(id) {
    const book = books.find((b) => b.id === id);
    if (!book) return;
    resetForm();
    hideAlert(els.formAlert);
    els.form.elements.id.value = book.id;
    els.form.elements.title.value = book.title;
    els.form.elements.author.value = book.author;
    els.formTitle.textContent = `Edit Buku #${book.id}`;
    els.submit.textContent = 'Simpan Perubahan';
    els.cancelEdit.classList.remove('hidden');
    els.form.elements.title.focus();
}

async function handleSubmit(e) {
    e.preventDefault();
    clearFieldErrors(els.form);
    hideAlert(els.formAlert);

    const id = els.form.elements.id.value;
    const payload = {
        title: els.form.elements.title.value.trim(),
        author: els.form.elements.author.value.trim(),
    };
    setBusy(els.submit, true, 'Menyimpan...');

    try {
        if (id) {
            // PATCH /api/books/{id}
            const { data } = await updateBook(id, payload);
            showAlert(els.formAlert, 'success', `Buku "${data.data.title}" berhasil diperbarui.`);
            highlightId = Number(id);
            resetForm();
            await loadBooks(currentPage);
        } else {
            // POST /api/books
            const { status, data } = await createBook(payload);
            if (status === 201) {
                showAlert(els.formAlert, 'success', `Buku "${data.data.title}" berhasil ditambahkan.`);
                resetForm();
                // API mengurutkan id lama -> baru, jadi buku baru ada di halaman terakhir
                const perPage = currentMeta?.per_page || 10;
                const total = (currentMeta?.total || 0) + 1;
                highlightId = data.data.id;
                await loadBooks(Math.ceil(total / perPage));
            }
        }
        els.list.querySelector('.card-new')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    } catch (err) {
        if (err.status === 422) showFieldErrors(els.form, err.errors); // error per field
        else if (err.status === 401 || err.status === 403) handleAuthError(err, els.formAlert);
        else showAlert(els.formAlert, 'error', err.message);
    } finally {
        setBusy(els.submit, false, els.form.elements.id.value ? 'Simpan Perubahan' : 'Tambah Buku');
    }
}

// ================= HAPUS (DELETE) =================
async function handleDelete(id, btn) {
    const book = books.find((b) => b.id === id);
    // Konfirmasi dulu. Jika dibatalkan -> return, TIDAK ada request terkirim.
    if (!confirm(`Hapus buku "${book?.title ?? id}"?\nTindakan ini tidak bisa dibatalkan.`)) return;

    setBusy(btn, true, 'Menghapus...');
    hideAlert(els.catalogAlert);
    try {
        await deleteBook(id);
        if (Number(els.form.elements.id.value) === id) resetForm();
        showAlert(els.catalogAlert, 'success', `Buku "${book?.title ?? id}" berhasil dihapus.`);
        highlightId = null;
        await loadBooks(currentPage); // ambil ulang dari database
    } catch (err) {
        if (err.status === 401 || err.status === 403) handleAuthError(err, els.catalogAlert);
        else showAlert(els.catalogAlert, 'error', err.message);
        setBusy(btn, false, '🗑️ Hapus');
    }
}

// ================= EVENT =================
els.loginForm.addEventListener('submit', handleLogin);
els.form.addEventListener('submit', handleSubmit);
els.cancelEdit.addEventListener('click', () => { resetForm(); hideAlert(els.formAlert); });
els.form.addEventListener('input', (e) => {
    if (!e.target.name) return;
    e.target.classList.remove('invalid');
    const errorEl = els.form.querySelector(`[data-error-for="${e.target.name}"]`);
    if (errorEl) errorEl.textContent = '';
});
els.refresh.addEventListener('click', () => loadBooks(currentPage));
els.pagination.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-page]');
    if (btn && !btn.disabled) loadBooks(Number(btn.dataset.page));
});
els.list.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-action]');
    if (!btn) return;
    const id = Number(btn.dataset.id);
    if (btn.dataset.action === 'edit') startEdit(id);
    if (btn.dataset.action === 'delete') handleDelete(id, btn);
});

renderSession();
loadBooks();
