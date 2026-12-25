# Codelab Modul 6 — Integrasi Frontend (Vite) ke REST API Perpustakaan

```
Modul6/Codelab/
├── backend/    # Laravel (lanjutan Codelab Modul 4–5) + role admin
└── frontend/   # Vite + JavaScript murni
```

## 1. Backend
```bash
cd backend
# MySQL aktif, buat database: perpustakaan_modul6
php artisan migrate:fresh --seed
php artisan storage:link
php artisan serve        # http://127.0.0.1:8000
```

Akun seeder (password `password123`):

| Role | Email | Hak akses |
|---|---|---|
| admin | admin@perpus.test | GET, POST, PATCH, DELETE buku |
| user | user@perpus.test | hanya GET (POST/PATCH/DELETE → 403) |

| Method | Endpoint | Akses |
|---|---|---|
| GET | `/api/books`, `/api/books/{id}` | Public |
| POST | `/api/auth/login` | Public |
| POST | `/api/books` | `auth:api` + `role:admin` |
| PATCH | `/api/books/{id}` | `auth:api` + `role:admin` |
| DELETE | `/api/books/{id}` | `auth:api` + `role:admin` |

CORS (`backend/config/cors.php`) mengizinkan `http://localhost:5173` dan `http://127.0.0.1:5173`.

## 2. Frontend
```bash
cd frontend
npm install
npm run dev              # http://localhost:5173
```
Base URL API ada di `frontend/.env` → `VITE_API_BASE_URL`.

### Struktur
| File | Isi |
|---|---|
| `src/config.js` | `API_BASE_URL` (dari `.env`) — satu variabel terpusat |
| `src/api.js` | **`apiFetch()`** — satu-satunya fungsi fetch: base URL, token Bearer, header, `response.ok`, error 401/403/422 |
| `src/main.js` | Login, katalog (loading/error), form POST/PATCH (error 422 per field), hapus dengan `confirm()` |

### Pengujian
1. Buka halaman → skeleton loading → buku dari database.
2. Login admin → isi form → buku baru langsung muncul (disorot biru).
3. Judul kosong → error tampil di bawah input Judul.
4. Klik **Hapus** → `confirm()`. Batal = tidak ada request (cek tab Network). OK = buku hilang dari daftar & database.
5. Klik **Edit** → form terisi → **Simpan Perubahan** (PATCH).
6. Error 401 = token tidak ada/kedaluwarsa (otomatis diminta login ulang); 403 = akun bukan admin.
