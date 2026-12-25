# FlipPlay — Demo Modul 6 (Integrasi Frontend & REST API)

Integrasi frontend Vite + JavaScript murni dengan backend REST API **FlipPlay** (lanjutan Demo Modul 5) yang dilengkapi autentikasi JWT, otorisasi role (`user` & `creator`), Creator Studio CRUD, upload poster (`FormData`), serta penanganan loading state dan error.

## Struktur Folder

```text
Modul6/Demo6/
├── backend/                  # Laravel API FlipPlay (lanjutan Demo Modul 5)
│   ├── .env.example
│   └── postman_collection.json
├── frontend/                 # Vite + Vanilla JS Multi-Page
│   ├── .env.example
│   ├── index.html            # Halaman utama katalog FlipPlay
│   ├── login.html            # Halaman login
│   ├── register.html         # Halaman registrasi
│   ├── studio.html           # Creator Studio (route guard khusus role creator)
│   └── src/
│       ├── config.js         # Base URL terpusat (VITE_API_BASE_URL)
│       ├── api.js            # apiFetch() terpusat (JWT, FormData, handler 401/403/422)
│       ├── ui.js             # Navbar berbasis role & helper form/alert
│       └── pages/            # home.js, login.js, register.js, studio.js
└── README.md
```

---

## Cara Menjalankan

### 1. Backend (Laravel API)
1. Nyalakan MySQL (Laragon / XAMPP) dan pastikan database `flipplay_modul5` tersedia.
2. Masuk ke folder `backend`:
   ```powershell
   cd Modul6\Demo6\backend
   ```
3. Jika pertama kali menjalankan dari clone baru:
   ```powershell
   copy .env.example .env
   php artisan key:generate
   php artisan jwt:secret
   ```
   Sesuaikan `DB_DATABASE`, `DB_USERNAME`, `DB_PASSWORD`, dan `CORS_ALLOWED_ORIGINS` di `.env`.
4. Jalankan migrasi, seeder, symlink storage, dan server:
   ```powershell
   php artisan migrate:fresh --seed
   php artisan storage:link
   php artisan config:clear
   php artisan serve
   ```
   Backend berjalan di `http://127.0.0.1:8000`.

### 2. Frontend (Vite)
1. Masuk ke folder `frontend`:
   ```powershell
   cd Modul6\Demo6\frontend
   ```
2. Salin `.env.example` menjadi `.env` jika belum ada (default: `VITE_API_BASE_URL=http://127.0.0.1:8000/api`).
3. Install dependency dan jalankan dev server:
   ```powershell
   npm install
   npm run dev
   ```
   Frontend berjalan di `http://localhost:5173`.

---

## Akun Demo (Hasil Seeder)

Password semua akun demo: **`password123`**

| Role | Email | Hak Akses |
| :--- | :--- | :--- |
| `creator` | `creator@flipplay.test` | Katalog publik + akses penuh **Creator Studio** (CRUD film & upload poster) |
| `creator` | `creator2@flipplay.test` | Creator kedua (hanya bisa edit/hapus film miliknya sendiri) |
| `user` | `user@flipplay.test` | Katalog publik (menu Creator Studio disembunyikan; akses langsung dialihkan) |
| `user` | `user2@flipplay.test` | User kedua |

---

## Dokumentasi Endpoint API

Base URL: `http://127.0.0.1:8000/api`

| Method | Endpoint | Auth | Role | Deskripsi |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Public | - | Registrasi pengguna baru (`role`: `user` default / `creator`) |
| `POST` | `/api/auth/login` | Public | - | Login dan mendapatkan JWT Bearer Token + data user |
| `POST` | `/api/auth/logout` | Bearer JWT | Semua | Logout dan membatalkan token aktif |
| `GET` | `/api/me` | Bearer JWT | Semua | Mengambil profil pengguna yang sedang login |
| `GET` | `/api/films` | Public | - | Daftar katalog film (mendukung `?search=`, `?genre=`, `?page=`) |
| `GET` | `/api/films/{id}` | Public | - | Detail satu film beserta URL poster publik (`poster_url`) |
| `GET` | `/api/creator/films` | Bearer JWT | `creator` | Daftar film milik creator yang sedang login |
| `POST` | `/api/creator/films` | Bearer JWT | `creator` | Tambah film baru + upload `poster` (`multipart/form-data`, maks 5 MB) |
| `GET` | `/api/creator/films/{id}` | Bearer JWT | `creator` | Detail satu film milik creator |
| `PATCH` | `/api/creator/films/{id}` | Bearer JWT | `creator` | Ubah data film (untuk ganti poster kirim `POST` + `_method=PATCH`) |
| `DELETE` | `/api/creator/films/{id}` | Bearer JWT | `creator` | Hapus film beserta file poster dari storage |

---

## Pengujian dengan Postman

File koleksi Postman tersedia di [`backend/postman_collection.json`](backend/postman_collection.json).
1. Import `backend/postman_collection.json` ke Postman.
2. Jalankan request **Login User** dan **Login Creator** terlebih dahulu — token otomatis tersimpan ke variabel koleksi `userToken` dan `creatorToken`.
3. Uji alur autentikasi, public vs protected route, role-based access (`403` untuk `user` di Creator Studio), CRUD film, dan upload poster (`form-data`).

---

## Alur Pengujian Frontend

1. Buka `http://localhost:5173` → katalog film tampil dari database API.
2. Daftar di `/register.html` sebagai `user` lalu login di `/login.html` → menu **Creator Studio** tidak muncul.
3. Buka `/studio.html` langsung saat login sebagai `user` → otomatis dialihkan ke `/login.html` dengan pesan akses ditolak.
4. Logout, lalu login sebagai `creator@flipplay.test` → menu **Creator Studio** muncul.
5. Di `/studio.html`:
   - Kirim form kosong → error validasi `422` tampil per field.
   - Isi data valid + pilih gambar poster → unggah lewat `FormData` → film baru tampil di Studio & Halaman Utama lengkap dengan poster publik.
   - Uji **Edit** dan **Hapus** film.
6. Hapus `flipplay_token` di DevTools (`Application → Local Storage`) lalu coba aksi di Creator Studio → backend balas `401`, otomatis dialihkan ke `/login.html` dengan pesan sesi berakhir.
7. Login kembali lalu klik **Logout** → token dihapus & request logout dikirim ke API; akses protected setelahnya ditolak.
