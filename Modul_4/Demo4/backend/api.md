# Dokumentasi Testing API di Postman — FlipPlay Backend

Dokumentasi lengkap cara melakukan request API backend Laravel (CRUD `Media`, CRUD `Users`, serta custom controller relasi Many-to-Many `User <-> Media` dengan **Eager Loading**, **Attach**, dan **Detach**) menggunakan **Postman**.

---

## 1. Persiapan Sebelum Testing

1. Pastikan layanan **MySQL** berjalan dan database `demo_modul4` tersedia (sesuai `.env`).
2. Jalankan migrasi & seeder (opsional jika ingin reset data awal):
   ```bash
   cd backend
   php artisan migrate:fresh --seed
   ```
3. Jalankan server lokal Laravel:
   ```bash
   php artisan serve
   ```
4. **Base URL**:
   ```
   http://127.0.0.1:8000/api
   ```

### Header Wajib di Postman
Di setiap request Postman, buka tab **Headers** lalu tambahkan:

| Key | Value | Keterangan |
|---|---|---|
| `Accept` | `application/json` | Wajib agar validasi/error selalu dibalas format JSON |
| `Content-Type` | `application/json` | Wajib untuk request yang mengirim **Body -> raw -> JSON** |

> **Cara isi Body di Postman**: Pilih tab **Body** → pilih **raw** → ubah dropdown sebelah kanan dari `Text` menjadi **`JSON`**.

---

## 2. Data Awal Hasil Seeder (`DatabaseSeeder`)

Setelah `php artisan migrate:fresh --seed`, database otomatis terisi:

### Tabel `users` (Password semua user: `password123`)
| ID | Name | Email | Media Awal (Pivot `media_user`) |
|---|---|---|---|
| `1` | Test User | `test@example.com` | Media ID `1`, `2` |
| `2` | Budi Santoso | `budi@example.com` | Media ID `2`, `3`, `4` |
| `3` | Siti Rahma | `siti@example.com` | Media ID `5` |

### Tabel `media`
| ID | Name | Rating | Episode |
|---|---|---|---|
| `1` | Sousou no Frieren | `9.4` | `28 Episode` |
| `2` | Fullmetal Alchemist: Brotherhood | `9.25` | `64 Episode` |
| `3` | Attack on Titan | `9.1` | `87 Episode` |
| `4` | Jujutsu Kaisen | `8.85` | `47 Episode` |
| `5` | Spy x Family | `8.6` | `37 Episode` |

---

## 3. Ringkasan Semua Endpoint API

| No | Fitur | Method | Endpoint | Controller |
|---|---|---|---|---|
| 1 | Ambil media milik user (Eager Loading) | `GET` | `/api/users/{user}/media` | `UserMediaController@index` |
| 2 | Attach media ke user | `POST` | `/api/users/{user}/media/attach` | `UserMediaController@attach` |
| 3 | Detach media dari user (via Body JSON) | `DELETE` | `/api/users/{user}/media/detach` | `UserMediaController@detach` |
| 4 | Detach media dari user (via URL Param) | `DELETE` | `/api/users/{user}/media/{media}` | `UserMediaController@detach` |
| 5 | List semua media | `GET` | `/api/media` | `MediaController@index` |
| 6 | Detail media | `GET` | `/api/media/{id}` | `MediaController@show` |
| 7 | Tambah media baru | `POST` | `/api/media` | `MediaController@store` |
| 8 | Update media | `PUT` / `PATCH` | `/api/media/{id}` | `MediaController@update` |
| 9 | Hapus media | `DELETE` | `/api/media/{id}` | `MediaController@destroy` |
| 10 | List semua user (+ eager load media) | `GET` | `/api/users` | `UserController@index` |
| 11 | Detail user (+ eager load media) | `GET` | `/api/users/{id}` | `UserController@show` |
| 12 | Tambah user baru | `POST` | `/api/users` | `UserController@store` |
| 13 | Update user | `PUT` / `PATCH` | `/api/users/{id}` | `UserController@update` |
| 14 | Hapus user | `DELETE` | `/api/users/{id}` | `UserController@destroy` |

---

## 4. Custom Controller — Relasi User & Media (`UserMediaController`)

### 4.1 Get Media by User (Eager Loading)
Mengambil seluruh data media yang terhubung dengan user tertentu menggunakan `User::with('media')->find($userId)`.

- **Method**: `GET`
- **URL**: `http://127.0.0.1:8000/api/users/1/media`
- **Body**: *(kosong / none)*

**Contoh Response (`200 OK`)**:
```json
{
    "success": true,
    "message": "Data media milik user berhasil diambil.",
    "data": {
        "user": {
            "id": 1,
            "name": "Test User",
            "email": "test@example.com"
        },
        "total_media": 2,
        "media": [
            {
                "id": 1,
                "name": "Sousou no Frieren",
                "path": "/media/sousou-no-frieren.mp4",
                "description": "Setelah mengalahkan Raja Iblis bersama kelompok pahlawannya...",
                "rating": 9.4,
                "episode": "28 Episode",
                "pivot": {
                    "user_id": 1,
                    "media_id": 1
                }
            },
            {
                "id": 2,
                "name": "Fullmetal Alchemist: Brotherhood",
                "path": "/media/fmab.mp4",
                "description": "Dua bersaudara alkemis, Edward dan Alphonse Elric...",
                "rating": 9.25,
                "episode": "64 Episode",
                "pivot": {
                    "user_id": 1,
                    "media_id": 2
                }
            }
        ]
    }
}
```

**Jika User Tidak Ada (`404 Not Found`)**:
```json
{
    "success": false,
    "message": "User tidak ditemukan."
}
```

---

### 4.2 Attach Media ke User (`POST`)
Menghubungkan 1 media atau banyak media sekaligus ke user ke dalam tabel pivot `media_user`.

- **Method**: `POST`
- **URL**: `http://127.0.0.1:8000/api/users/1/media/attach`
- **Headers**: `Accept: application/json`, `Content-Type: application/json`

**Body JSON — Opsi A (Attach 1 Media)**:
```json
{
    "media_id": 3
}
```

**Body JSON — Opsi B (Attach Banyak Media Sekaligus)**:
```json
{
    "media_ids": [4, 5]
}
```

**Contoh Response Sukses (`201 Created`)**:
```json
{
    "success": true,
    "message": "Media berhasil dihubungkan (attach) ke user.",
    "attached_media_ids": [3],
    "data": {
        "id": 1,
        "name": "Test User",
        "email": "test@example.com",
        "media": [
            { "id": 1, "name": "Sousou no Frieren" },
            { "id": 2, "name": "Fullmetal Alchemist: Brotherhood" },
            { "id": 3, "name": "Attack on Titan" }
        ]
    }
}
```

**Jika Media Sudah Terhubung Sebelumnya (`409 Conflict`)**:
```json
{
    "success": false,
    "message": "Media sudah terhubung dengan user ini."
}
```

**Jika `media_id` Tidak Valid / Tidak Ada (`422 Unprocessable Entity`)**:
```json
{
    "message": "Media tidak ditemukan.",
    "errors": {
        "media_id": [
            "Media tidak ditemukan."
        ]
    }
}
```

---

### 4.3 Detach Media dari User via JSON Body (`DELETE`)
Melepas 1 atau beberapa media dari user menggunakan body JSON.

- **Method**: `DELETE`
- **URL**: `http://127.0.0.1:8000/api/users/1/media/detach`
- **Headers**: `Accept: application/json`, `Content-Type: application/json`

**Body JSON — Opsi A (Detach 1 Media)**:
```json
{
    "media_id": 3
}
```

**Body JSON — Opsi B (Detach Banyak Media Sekaligus)**:
```json
{
    "media_ids": [4, 5]
}
```

**Contoh Response Sukses (`200 OK`)**:
```json
{
    "success": true,
    "message": "Media berhasil dilepas (detach) dari user.",
    "detached_media_ids": [3],
    "data": {
        "id": 1,
        "name": "Test User",
        "email": "test@example.com",
        "media": [
            { "id": 1, "name": "Sousou no Frieren" },
            { "id": 2, "name": "Fullmetal Alchemist: Brotherhood" }
        ]
    }
}
```

---

### 4.4 Detach Media dari User via URL Parameter (`DELETE`)
Alternatif melepas 1 media langsung lewat URL tanpa perlu isi body JSON.

- **Method**: `DELETE`
- **URL**: `http://127.0.0.1:8000/api/users/1/media/2`
- **Body**: *(kosong / none)*

**Contoh Response Sukses (`200 OK`)**:
```json
{
    "success": true,
    "message": "Media berhasil dilepas (detach) dari user.",
    "detached_media_ids": [2],
    "data": {
        "id": 1,
        "name": "Test User",
        "email": "test@example.com",
        "media": [
            { "id": 1, "name": "Sousou no Frieren" }
        ]
    }
}
```

**Jika Media Memang Tidak Terhubung dengan User (`404 Not Found`)**:
```json
{
    "success": false,
    "message": "Media tidak terhubung dengan user ini."
}
```

---

## 5. CRUD Media (`MediaController`)

### 5.1 List Semua Media
- **Method**: `GET`
- **URL**: `http://127.0.0.1:8000/api/media`
- **Body**: *(kosong)*
- **Response**: `200 OK` (daftar semua media beserta relasi `users`)

### 5.2 Detail Media
- **Method**: `GET`
- **URL**: `http://127.0.0.1:8000/api/media/1`
- **Body**: *(kosong)*
- **Response**: `200 OK` atau `404 Not Found`

### 5.3 Tambah Media Baru
- **Method**: `POST`
- **URL**: `http://127.0.0.1:8000/api/media`
- **Headers**: `Accept: application/json`, `Content-Type: application/json`

**Aturan Validasi**:
| Field | Wajib? | Tipe & Aturan |
|---|---|---|
| `name` | Ya | `string`, maks 255 karakter |
| `path` | Ya | `string`, maks 255 karakter |
| `description` | Ya | `string` (teks panjang diperbolehkan) |
| `rating` | Ya | `numeric`, antara `0` sampai `10` |
| `episode` | Ya | `string`, maks 100 karakter |

**Body JSON**:
```json
{
    "name": "One Piece",
    "path": "/media/one-piece.mp4",
    "description": "Petualangan Monkey D. Luffy bersama kru Topi Jerami mencari harta karun legendaris One Piece.",
    "rating": 9.3,
    "episode": "1100+ Episode"
}
```

**Contoh Response (`201 Created`)**:
```json
{
    "success": true,
    "message": "Data media berhasil ditambahkan.",
    "data": {
        "id": 6,
        "name": "One Piece",
        "path": "/media/one-piece.mp4",
        "description": "Petualangan Monkey D. Luffy bersama kru Topi Jerami mencari harta karun legendaris One Piece.",
        "rating": 9.3,
        "episode": "1100+ Episode",
        "created_at": "2026-11-26T06:30:00.000000Z",
        "updated_at": "2026-11-26T06:30:00.000000Z"
    }
}
```

### 5.4 Update Media (Full atau Parsial)
- **Method**: `PUT` atau `PATCH`
- **URL**: `http://127.0.0.1:8000/api/media/1`
- **Headers**: `Accept: application/json`, `Content-Type: application/json`

**Body JSON (contoh update sebagian field saja)**:
```json
{
    "rating": 9.6,
    "episode": "28 Episode (S1 Tamat)"
}
```

**Body JSON (contoh update semua field)**:
```json
{
    "name": "Sousou no Frieren (Remastered)",
    "path": "/media/frieren-hd.mp4",
    "description": "Kisah perjalanan Frieren memahami arti kehidupan manusia.",
    "rating": 9.6,
    "episode": "28 Episode"
}
```

### 5.5 Hapus Media
- **Method**: `DELETE`
- **URL**: `http://127.0.0.1:8000/api/media/6`
- **Body**: *(kosong)*
- **Response (`200 OK`)**:
```json
{
    "success": true,
    "message": "Data media berhasil dihapus."
}
```

---

## 6. CRUD User (`UserController`)

### 6.1 List Semua User (dengan Eager Loading `media`)
- **Method**: `GET`
- **URL**: `http://127.0.0.1:8000/api/users`
- **Body**: *(kosong)*

### 6.2 Detail User (dengan Eager Loading `media`)
- **Method**: `GET`
- **URL**: `http://127.0.0.1:8000/api/users/1`
- **Body**: *(kosong)*

### 6.3 Tambah User Baru
- **Method**: `POST`
- **URL**: `http://127.0.0.1:8000/api/users`
- **Headers**: `Accept: application/json`, `Content-Type: application/json`

**Body JSON**:
```json
{
    "name": "Andi Pratama",
    "email": "andi@example.com",
    "password": "password123"
}
```

**Aturan Validasi**:
- `name`: wajib, `string`, maks 255 karakter
- `email`: wajib, format `email`, unik di tabel `users`
- `password`: wajib, `string`, minimal 6 karakter (otomatis di-hash)

### 6.4 Update User
- **Method**: `PUT` atau `PATCH`
- **URL**: `http://127.0.0.1:8000/api/users/4`
- **Headers**: `Accept: application/json`, `Content-Type: application/json`

**Body JSON**:
```json
{
    "name": "Andi Pratama Updated",
    "email": "andi.new@example.com"
}
```

### 6.5 Hapus User
- **Method**: `DELETE`
- **URL**: `http://127.0.0.1:8000/api/users/4`
- **Body**: *(kosong)*

---

## 7. Urutan Testing Cepat di Postman (Rekomendasi)

Ikuti urutan ini untuk memastikan seluruh fitur berjalan normal:

1. **`GET /api/users/1/media`** → Pastikan muncul 2 media awal milik User 1 (`id: 1` dan `id: 2`).
2. **`POST /api/users/1/media/attach`** dengan body `{"media_id": 3}` → Status `201 Created`, sekarang User 1 punya 3 media (`1, 2, 3`).
3. **`POST /api/users/1/media/attach`** lagi dengan body `{"media_id": 3}` → Pastikan dibalas `409 Conflict` (proteksi duplikat bekerja).
4. **`GET /api/users/1/media`** → Pastikan `total_media` sekarang `3` dan Attack on Titan muncul.
5. **`DELETE /api/users/1/media/detach`** dengan body `{"media_id": 3}` → Status `200 OK`, media `3` terlepas.
6. **`DELETE /api/users/1/media/2`** (tanpa body) → Status `200 OK`, media `2` terlepas.
7. **`POST /api/media`** → Tambah media baru (misal *One Piece*), lalu uji `GET /api/media`, `PUT /api/media/{id}`, dan `DELETE /api/media/{id}`.
