import '../style.css';
import { getFilms, getPosterUrl } from '../api.js';
import { escapeHtml, renderNavbar } from '../ui.js';

renderNavbar('home');

const els = {
    form: document.getElementById('filter-form'),
    search: document.getElementById('search-input'),
    genre: document.getElementById('genre-select'),
    refresh: document.getElementById('btn-refresh'),
    status: document.getElementById('catalog-status'),
    grid: document.getElementById('film-grid'),
    pagination: document.getElementById('pagination'),
    modal: document.getElementById('detail-modal'),
    modalContent: document.getElementById('modal-content'),
};

let state = { page: 1, search: '', genre: '' };
let films = [];

function renderLoading() {
    els.status.innerHTML = '';
    els.pagination.innerHTML = '';
    els.grid.innerHTML = Array.from({ length: 8 }, () =>
        `<li class="card skeleton"><span></span><span></span><span></span></li>`
    ).join('');
}

function renderError(message) {
    els.grid.innerHTML = '';
    els.pagination.innerHTML = '';
    els.status.innerHTML = `
        <div class="state state-error">
            <p><strong>Gagal memuat katalog FlipPlay.</strong></p>
            <p>${escapeHtml(message)}</p>
            <button type="button" class="btn btn-outline btn-sm" id="btn-retry">Coba Lagi</button>
        </div>`;
    document.getElementById('btn-retry').addEventListener('click', () => loadCatalog(state.page));
}

function renderCatalog(meta) {
    if (!films.length) {
        els.grid.innerHTML = '';
        els.pagination.innerHTML = '';
        els.status.innerHTML = `<div class="state">Belum ada film yang cocok dengan pencarian Anda.</div>`;
        return;
    }

    els.status.innerHTML = meta ? `<p class="muted small">Menampilkan ${films.length} dari ${meta.total} film</p>` : '';
    els.grid.innerHTML = films.map((f) => {
        f.poster_url = getPosterUrl(f);
        return `
        <li class="card">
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
                <p class="muted small">${f.duration} menit${f.creator ? ` • oleh ${escapeHtml(f.creator.name)}` : ''}</p>
                <div class="card-actions">
                    <button type="button" class="btn btn-outline btn-sm" data-detail="${f.id}">Detail</button>
                    ${f.poster_url ? `<a class="btn btn-outline btn-sm" href="${escapeHtml(f.poster_url)}" target="_blank" rel="noopener">Poster ↗</a>` : ''}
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

function openDetail(id) {
    const f = films.find((item) => item.id === id);
    if (!f) return;

    els.modalContent.innerHTML = `
        ${f.poster_url ? `<img src="${escapeHtml(f.poster_url)}" alt="Poster ${escapeHtml(f.title)}">` : ''}
        <div class="panel-head">
            <h2>${escapeHtml(f.title)}</h2>
            <span class="rating">★ ${Number(f.rating).toFixed(1)}</span>
        </div>
        <p class="muted small">${escapeHtml(f.genre || 'General')} • ${f.duration} menit${f.creator ? ` • Creator: ${escapeHtml(f.creator.name)}` : ''}</p>
        <p>${escapeHtml(f.synopsis || 'Belum ada sinopsis untuk film ini.')}</p>
        <div class="row" style="margin-top: 16px;">
            ${f.poster_url ? `<a class="btn btn-outline btn-sm" href="${escapeHtml(f.poster_url)}" target="_blank" rel="noopener">Buka URL Poster ↗</a>` : ''}
            <button type="button" class="btn btn-primary btn-sm" id="btn-close-modal">Tutup</button>
        </div>`;
    document.getElementById('btn-close-modal').addEventListener('click', () => els.modal.close());
    els.modal.showModal();
}

function bindPosterFallbacks() {
    els.grid.querySelectorAll('.poster-wrap img').forEach((img) => {
        img.addEventListener('error', () => {
            img.parentElement.innerHTML = '<div class="poster-empty">🎬</div>';
        }, { once: true });
    });
}

async function loadCatalog(page = 1) {
    state.page = page;
    renderLoading();
    try {
        const { data } = await getFilms(state);
        films = data.data || [];
        renderCatalog(data.meta);
    } catch (err) {
        renderError(err.message);
    }
}

els.form.addEventListener('submit', (e) => {
    e.preventDefault();
    state.search = els.search.value.trim();
    state.genre = els.genre.value;
    loadCatalog(1);
});

els.genre.addEventListener('change', () => {
    state.genre = els.genre.value;
    loadCatalog(1);
});

els.refresh.addEventListener('click', () => loadCatalog(state.page));

els.pagination.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-page]');
    if (btn && !btn.disabled) loadCatalog(Number(btn.dataset.page));
});

els.grid.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-detail]');
    if (btn) openDetail(Number(btn.dataset.detail));
});

els.modal.addEventListener('click', (e) => {
    if (e.target === els.modal) els.modal.close();
});

loadCatalog(1);
