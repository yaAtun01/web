import { API_BASE_URL, TOKEN_KEY, USER_KEY } from './config.js';

export function getPosterUrl(film) {
    if (!film) return null;

    const posterUrl = film.poster_url;
    const posterPath = film.poster_path;
    if (!posterUrl && !posterPath) return null;

    let url = posterUrl || posterPath;
    if (/^https?:\/\//i.test(url)) return url;

    const origin = API_BASE_URL.replace(/\/api\/?$/, '');
    if (url.startsWith('/')) return `${origin}${url}`;
    if (url.startsWith('storage/')) return `${origin}/${url}`;
    return `${origin}/storage/${url}`;
}

// ================= SESSION =================
export const getToken = () => localStorage.getItem(TOKEN_KEY);

export function getUser() {
    try {
        return JSON.parse(localStorage.getItem(USER_KEY) || 'null');
    } catch {
        return null;
    }
}

export const isCreator = () => Boolean(getToken() && getUser()?.role === 'creator');
export const isAdmin = () => Boolean(getToken() && getUser()?.role === 'admin');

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
    constructor(message, status, errors = {}) {
        super(message);
        this.name = 'ApiError';
        this.status = status;
        this.errors = errors;
    }
}

// ================= CENTRALIZED FETCH =================
/**
 * Satu pintu untuk semua request API FlipPlay.
 * - Mendukung JSON maupun FormData (upload poster)
 * - Otomatis melampirkan Authorization: Bearer <token>
 * - Jika 401 pada protected route -> hapus sesi & arahkan ke /login.html?reason=expired
 */
export async function apiFetch(path, { method = 'GET', body, headers = {}, redirectOn401 = true } = {}) {
    const token = getToken();
    const isFormData = body instanceof FormData;
    const finalHeaders = { Accept: 'application/json', ...headers };

    if (body !== undefined && !isFormData) {
        finalHeaders['Content-Type'] = 'application/json';
    }
    if (token) {
        finalHeaders.Authorization = `Bearer ${token}`;
    }

    let response;
    try {
        response = await fetch(`${API_BASE_URL}${path}`, {
            method,
            headers: finalHeaders,
            body: body === undefined ? undefined : isFormData ? body : JSON.stringify(body),
        });
    } catch {
        throw new ApiError(
            'Gagal terhubung ke server API. Pastikan backend berjalan (php artisan serve) dan CORS mengizinkan origin frontend.',
            0
        );
    }

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
        let message = data.message || `Request gagal (HTTP ${response.status})`;

        if (response.status === 401 && redirectOn401) {
            clearSession();
            window.location.href = '/login.html?reason=expired';
            throw new ApiError('Sesi berakhir atau token tidak valid. Silakan login kembali.', 401);
        }

        if (response.status === 403) {
            message = data.message || 'Akses ditolak. Fitur ini khusus untuk role creator.';
        }

        throw new ApiError(message, response.status, data.errors || {});
    }

    return { status: response.status, data };
}

// ================= AUTH ENDPOINTS =================
export const register = (payload) =>
    apiFetch('/auth/register', { method: 'POST', body: payload, redirectOn401: false });

export const login = (email, password) =>
    apiFetch('/auth/login', { method: 'POST', body: { email, password }, redirectOn401: false });

export const logout = () =>
    apiFetch('/auth/logout', { method: 'POST', redirectOn401: false });

export const getMe = () => apiFetch('/me');

// ================= PUBLIC CATALOG =================
export function getFilms({ page = 1, search = '', genre = '' } = {}) {
    const params = new URLSearchParams({ page: String(page) });
    if (search) params.set('search', search);
    if (genre) params.set('genre', genre);
    return apiFetch(`/films?${params}`, { redirectOn401: false });
}

export const getFilm = (id) => apiFetch(`/films/${id}`, { redirectOn401: false });

// ================= CREATOR STUDIO (auth:api + role:creator) =================
export const getCreatorFilms = (page = 1) => apiFetch(`/creator/films?page=${page}`);

export const createCreatorFilm = (formData) =>
    apiFetch('/creator/films', { method: 'POST', body: formData });

// PHP tidak mem-parse multipart pada PATCH; kirim POST + _method=PATCH
export function updateCreatorFilm(id, formData) {
    formData.set('_method', 'PATCH');
    return apiFetch(`/creator/films/${id}`, { method: 'POST', body: formData });
}

export const deleteCreatorFilm = (id) =>
    apiFetch(`/creator/films/${id}`, { method: 'DELETE' });

// ================= ADMIN PANEL (auth:api + role:admin) =================
export const getAdminUsers = () => apiFetch('/admin/users');

export const registerCreatorAccount = (payload) =>
    apiFetch('/admin/creators', { method: 'POST', body: payload });

export const updateUserRole = (id, role) =>
    apiFetch(`/admin/users/${id}/role`, { method: 'PATCH', body: { role } });

export const deleteAdminUser = (id) =>
    apiFetch(`/admin/users/${id}`, { method: 'DELETE' });
