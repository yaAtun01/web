# FlipPlay API — Demo Modul 5

Lanjutan API FlipPlay (Modul 3 & 4) dengan **JWT Authentication**, **Role Authorization**, **Creator Studio**, **File Upload** poster film, dan **CORS**.

## Setup

1. Nyalakan MySQL (Laragon/XAMPP) dan buat database `flipplay_modul5`.
2. Di folder `Modul5/Demo5/backend`:

```bash
php artisan migrate:fresh --seed
php artisan storage:link
php artisan serve
```

Akun hasil seeder (password `password123`):

| Role | Email |
|---|---|
| creator | creator@flipplay.test |
| user | user@flipplay.test |

## Endpoint

### Autentikasi (4 endpoint wajib)
| Method | Endpoint | Akses |
|---|---|---|
| POST | `/api/auth/register` | Public (`role`: `user` default / `creator`) |
| POST | `/api/auth/login` | Public → mengembalikan JWT |
| POST | `/api/auth/logout` | Protected (Bearer) |
| GET | `/api/me` | Protected (Bearer) |

### Katalog (Public)
| GET | `/api/films?search=&genre=` | GET | `/api/films/{id}` |
|---|---|---|---|

### Creator Studio (auth:api + role:creator)
| Method | Endpoint | Keterangan |
|---|---|---|
| GET | `/api/creator/films` | Film milik creator |
| POST | `/api/creator/films` | form-data, `poster` opsional |
| GET | `/api/creator/films/{id}` | Detail |
| PATCH | `/api/creator/films/{id}` | Upload poster baru: kirim **POST** + `_method=PATCH` |
| DELETE | `/api/creator/films/{id}` | Hapus film + file poster |

## Middleware
- `auth:api` → autentikasi JWT (401 jika token tidak ada/invalid).
- `role:creator` → [RoleMiddleware](app/Http/Middleware/RoleMiddleware.php), 403 jika role tidak sesuai.
- Creator hanya bisa mengubah/menghapus film miliknya sendiri.

## Upload Poster
- Validasi: `image|mimes:jpg,jpeg,png,webp|max:5120` (maks 5 MB).
- Disimpan di `storage/app/public/posters`, URL publik: `http://127.0.0.1:8000/storage/posters/<file>` (field `poster_url`).

## CORS
Frontend FlipPlay (Live Server `http://127.0.0.1:5500`) beda origin dengan API (`:8000`). Origin diizinkan lewat `CORS_ALLOWED_ORIGINS` di `.env`, header `Authorization` diizinkan untuk Bearer Token. Lihat [config/cors.php](config/cors.php).

## Pengujian Postman
Import `postman_collection.json`. Jalankan **Login User** & **Login Creator** dulu — token otomatis tersimpan ke `userToken` / `creatorToken`. Pada request upload, pilih file di field `poster`.
