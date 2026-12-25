<?php

/*
| CORS FlipPlay API
| Frontend FlipPlay (Modul 3) dijalankan via VS Code Live Server
| (http://127.0.0.1:5500) sedangkan API berjalan di http://127.0.0.1:8000.
| Karena beda origin (port berbeda), origin frontend harus diizinkan.
*/

return [

    'paths' => ['api/*', 'storage/*'],

    'allowed_methods' => ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],

    'allowed_origins' => array_filter(array_map('trim', explode(',', env(
        'CORS_ALLOWED_ORIGINS',
        'http://localhost:5173,http://127.0.0.1:5173,http://127.0.0.1:5500,http://localhost:5500'
    )))),

    'allowed_origins_patterns' => [],

    // Authorization wajib diizinkan agar Bearer Token bisa dikirim dari browser
    'allowed_headers' => ['Content-Type', 'Authorization', 'Accept', 'X-Requested-With'],

    'exposed_headers' => ['Authorization'],

    'max_age' => 3600,

    // Token dikirim lewat header Authorization (bukan cookie)
    'supports_credentials' => false,

];
