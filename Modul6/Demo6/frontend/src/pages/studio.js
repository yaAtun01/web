import '../style.css';
import {
    createCreatorFilm, deleteCreatorFilm, getCreatorFilms, getPosterUrl,
    getToken, getUser, updateCreatorFilm,
} from '../api.js';
import {
    bindClearOnInput, clearFieldErrors, escapeHtml, hideAlert,
    renderNavbar, setBusy, showAlert, showFieldErrors,
} from '../ui.js';

// ================= ROUTE GUARD =================
// Jika dibuka langsung tanpa login atau bukan role creator -> alihkan ke login
const token = getToken();
const user = getUser();
if (!token || !user) {
    window.location.replace('/login.html?reason=unauthenticated');
    throw new Error('Redirecting unauthenticated user');
}
if (user.role !== 'creator') {
    window.location.replace('/login.html?reason=forbidden');
    throw new Error('Redirecting non-creator user');
}

renderNavbar('studio');

const els = {
    form: document.getElementById('film-form'),
    formTitle: document.getElementById('form-title'),
    formAlert: document.getElementById('form-alert'),
    submit: document.getElementById('btn-submit'),
    cancel: document.getElementById('btn-cancel'),
    posterInput: document.getElementById('poster'),
    preview: document.getElementById('poster-preview'),
    list: document.getElementById('studio-list'),
    status: document.getElementById('studio-status'),
    studioAlert: document.getElementById('studio-alert'),
    pagination: document.getElementById('pagination'),
    refresh: document.getElementById('btn-refresh'),
};

bindClearOnInput(els.form);

let currentPage = 1;
let films = [];
let highlightId = null;

// Preview poster sebelum diunggah
els.posterInput.addEventListener('change', () => {
    const file = els.posterInput.files[0];
    if (!file) {
        els.preview.classList.add('hidden');
        els.preview.innerHTML = '';
        return;
    }
    const url = URL.createObjectURL(file);
    els.preview.classList.remove('hidden');
    els.preview.innerHTML = `<img src="${url}" alt="Preview poster">`;
});

// ================= READ =================
function renderLoading() {
    els.status.innerHTML = '';
    els.pagination.innerHTML = '';
    els.list.innerHTML = Array.from({ length: 4 }, () =>
        `<li class="card skeleton"><span></span><span></span><span></span></li>`
    ).join('');
}

function renderError(message) {
    els.list.innerHTML = '';
    els.pagination.innerHTML = '';
    els.status.innerHTML = `
        <div class="state state-error">
            <p><strong>Gagal memuat daftar film Anda.</strong></p>
            <p>${escapeHtml(message)}</p>
            <button type="button" class="btn btn-outline btn-sm" id="btn-retry">Coba Lagi</button>
        </div>`;
    document.getElementById('btn-retry').addEventListener('click', () => loadStudioFilms(currentPage));
}

function renderList(meta) {
    if (!films.length) {
        els.list.innerHTML = '';
        els.pagination.innerHTML = '';
        els.status.innerHTML = `<div class="state">Belum ada film. Tambahkan film pertama Anda di formulir sebelah kiri.</div>`;
        return;
    }

    els.status.innerHTML = meta ? `<p class="muted small">Total ${meta.total} film Anda</p>` : '';
    els.list.innerHTML = films.map((f) => {
        f.poster_url = getPosterUrl(f);
        return `
        <li class="card ${f.id === highlightId ? 'card-highlight' : ''}">
            <div class="poster-wrap">
                ${f.poster_url
                    ? `<img src="${escapeHtml(f.poster_url)}" alt="Poster ${escapeHtml(f.title)}" loading="lazy">`
                    : `<div class="poster-empty">🎬</div>`}
            </div>
            <div class="card-body">
                <h3>${escapeHtml(f.title)}</h3>
                <div class="meta-row">
                    <span class="badge">${escapeHtml(f.genre || 'General')}</span>
                    <span class="rating">★ ${Number(f.rating).toFixed(1)}</span>
                </div>
                <p class="muted small">${f.duration} menit</p>
                ${f.poster_url ? `<a class="small" href="${escapeHtml(f.poster_url)}" target="_blank" rel="noopener">Lihat Poster Publik ↗</a>` : ''}
                <div class="card-actions">
                    <button type="button" class="btn btn-outline btn-sm" data-action="edit" data-id="${f.id}">Edit</button>
                    <button type="button" class="btn btn-danger btn-sm" data-action="delete" data-id="${f.id}">Hapus</button>
                </div>
            </div>
        </li>`;
    }).join('');
    bindPosterFallbacks();

    if (meta && meta.last_page > 1) {
        els.pagination.innerHTML = `
            <button type="button" class="btn btn-outline btn-sm" data-page="${meta.current_page - 1}" ${meta.current_page === 1 ? 'disabled' : ''}>‹ Sebelumnya</button>
            <span class="muted small">Halaman ${meta.current_page} / ${meta.last_page}</span>
            <button type="button" class="btn btn-outline btn-sm" data-page="${meta.current_page + 1}" ${meta.current_page === meta.last_page ? 'disabled' : ''}>Berikutnya ›</button>`;
    } else {
        els.pagination.innerHTML = '';
    }
}

function bindPosterFallbacks() {
    els.list.querySelectorAll('.poster-wrap img').forEach((img) => {
        img.addEventListener('error', () => {
            img.parentElement.innerHTML = '<div class="poster-empty">🎬</div>';
        }, { once: true });
    });
}

async function loadStudioFilms(page = 1) {
    currentPage = page;
    renderLoading();
    try {
        const { data } = await getCreatorFilms(page);
        films = data.data || [];
        if (!films.length && page > 1) return loadStudioFilms(page - 1);
        renderList(data.meta);
    } catch (err) {
        if (err.status === 401) return; // sudah diarahkan ke login oleh apiFetch
        if (err.status === 403) {
            window.location.replace('/login.html?reason=forbidden');
            return;
        }
        renderError(err.message);
    }
}

// ================= CREATE / UPDATE (FormData) =================
function resetForm() {
    els.form.reset();
    els.form.elements.id.value = '';
    clearFieldErrors(els.form);
    els.preview.classList.add('hidden');
    els.preview.innerHTML = '';
    els.formTitle.textContent = 'Tambah Film Baru';
    els.submit.textContent = 'Simpan Film';
    els.cancel.classList.add('hidden');
}

function startEdit(id) {
    const f = films.find((item) => item.id === id);
    if (!f) return;
    resetForm();
    hideAlert(els.formAlert);
    els.form.elements.id.value = f.id;
    els.form.elements.title.value = f.title;
    els.form.elements.duration.value = f.duration;
    els.form.elements.rating.value = f.rating;
    els.form.elements.genre.value = f.genre || '';
    els.form.elements.synopsis.value = f.synopsis || '';
    if (f.poster_url) {
        els.preview.classList.remove('hidden');
        els.preview.innerHTML = `<img src="${escapeHtml(f.poster_url)}" alt="Poster saat ini">`;
    }
    els.formTitle.textContent = `Edit Film #${f.id}`;
    els.submit.textContent = 'Simpan Perubahan';
    els.cancel.classList.remove('hidden');
    els.form.elements.title.focus();
}

function buildFormData() {
    const fd = new FormData();
    fd.append('title', els.form.elements.title.value.trim());
    fd.append('duration', els.form.elements.duration.value);
    fd.append('rating', els.form.elements.rating.value);
    const genre = els.form.elements.genre.value.trim();
    if (genre) fd.append('genre', genre);
    const synopsis = els.form.elements.synopsis.value.trim();
    if (synopsis) fd.append('synopsis', synopsis);
    const posterFile = els.posterInput.files[0];
    if (posterFile) fd.append('poster', posterFile);
    return fd;
}

els.form.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearFieldErrors(els.form);
    hideAlert(els.formAlert);

    const id = els.form.elements.id.value;
    const fd = buildFormData();
    setBusy(els.submit, true, 'Menyimpan...');

    try {
        if (id) {
            const { data } = await updateCreatorFilm(id, fd);
            highlightId = Number(id);
            resetForm();
            showAlert(els.formAlert, 'success', `Film "${data.data.title}" berhasil diperbarui.`);
            await loadStudioFilms(currentPage);
        } else {
            const { data } = await createCreatorFilm(fd);
            highlightId = data.data.id;
            resetForm();
            showAlert(els.formAlert, 'success', `Film "${data.data.title}" berhasil ditambahkan.`);
            await loadStudioFilms(1);
        }
    } catch (err) {
        if (err.status === 401) return; // diarahkan ke login
        if (err.status === 422) {
            showFieldErrors(els.form, err.errors);
        } else {
            showAlert(els.formAlert, 'error', err.message);
        }
    } finally {
        setBusy(els.submit, false, els.form.elements.id.value ? 'Simpan Perubahan' : 'Simpan Film');
    }
});

// ================= DELETE =================
async function handleDelete(id, btn) {
    const f = films.find((item) => item.id === id);
    if (!confirm(`Hapus film "${f?.title ?? id}"?\nTindakan ini tidak dapat dibatalkan.`)) return;

    setBusy(btn, true, 'Menghapus...');
    hideAlert(els.studioAlert);
    try {
        await deleteCreatorFilm(id);
        if (Number(els.form.elements.id.value) === id) resetForm();
        highlightId = null;
        showAlert(els.studioAlert, 'success', `Film "${f?.title ?? id}" berhasil dihapus.`);
        await loadStudioFilms(currentPage);
    } catch (err) {
        if (err.status === 401) return;
        showAlert(els.studioAlert, 'error', err.message);
        setBusy(btn, false, 'Hapus');
    }
}

els.cancel.addEventListener('click', () => {
    resetForm();
    hideAlert(els.formAlert);
});

els.refresh.addEventListener('click', () => loadStudioFilms(currentPage));

els.pagination.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-page]');
    if (btn && !btn.disabled) loadStudioFilms(Number(btn.dataset.page));
});

els.list.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-action]');
    if (!btn) return;
    const id = Number(btn.dataset.id);
    if (btn.dataset.action === 'edit') startEdit(id);
    if (btn.dataset.action === 'delete') handleDelete(id, btn);
});

loadStudioFilms(1);
