import { API_BASE_URL, TOKEN_KEY, USER_KEY } from './config.js';

// ================= PENYIMPANAN TOKEN =================
export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const getUser = () => JSON.parse(localStorage.getItem(USER_KEY) || 'null');

export function saveSession(token, user) {
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function clearSession() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
}

// ================= ERROR =================
export class ApiError extends Error {
    /**
     * status 0   = Failed to fetch (server mati / CORS)
     * status 401 = token tidak ada / salah / kedaluwarsa
     * status 403 = role tidak diizinkan (bukan admin)
     * status 422 = validasi gagal -> errors per field
     */
    constructor(message, status, errors = {}) {
        super(message);
        this.name = 'ApiError';
        this.status = status;
        this.errors = errors;
    }
}

// ================= SATU-SATUNYA FUNGSI FETCH =================
/**
 * Semua request ke API WAJIB lewat fungsi ini.
 * Base URL, header, token Bearer, JSON body, dan pengecekan response.ok
 * hanya ditulis di sini.
 */
export async function apiFetch(path, { method = 'GET', body, headers = {} } = {}) {
    const token = getToken();
    const finalHeaders = { Accept: 'application/json', ...headers };

    if (body !== undefined) finalHeaders['Content-Type'] = 'application/json';
    if (token) finalHeaders.Authorization = `Bearer ${token}`;

    let response;
    try {
        response = await fetch(`${API_BASE_URL}${path}`, {
            method,
            headers: finalHeaders,
            body: body !== undefined ? JSON.stringify(body) : undefined,
        });
    } catch {
        throw new ApiError(
            'Failed to fetch: server tidak berjalan (php artisan serve) atau origin frontend belum diizinkan di config/cors.php.',
            0
        );
    }

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
        let message = data.message || `Request gagal (HTTP ${response.status})`;
        if (response.status === 401) {
            clearSession(); // token tidak valid -> paksa login ulang
            message = 'Sesi berakhir atau token tidak valid. Silakan login ulang sebagai admin.';
        } else if (response.status === 403) {
            message = 'Akses ditolak. Aksi ini hanya untuk admin.';
        }
        throw new ApiError(message, response.status, data.errors || {});
    }

    return { status: response.status, data };
}

// ================= ENDPOINT (semua memakai apiFetch) =================
export const login = (email, password) => apiFetch('/auth/login', { method: 'POST', body: { email, password } });
export const logout = () => apiFetch('/auth/logout', { method: 'POST' });

export const getBooks = (page = 1) => apiFetch(`/books?page=${page}`);
export const createBook = (payload) => apiFetch('/books', { method: 'POST', body: payload });
export const updateBook = (id, payload) => apiFetch(`/books/${id}`, { method: 'PATCH', body: payload });
export const deleteBook = (id) => apiFetch(`/books/${id}`, { method: 'DELETE' });
