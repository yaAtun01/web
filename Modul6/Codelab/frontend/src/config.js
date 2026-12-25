// ============================================================
// KONFIGURASI TERPUSAT
// Base URL dibaca dari file .env (VITE_API_BASE_URL)
// ============================================================
export const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000/api').replace(/\/+$/, '');

export const TOKEN_KEY = 'perpus_token';
export const USER_KEY = 'perpus_user';
