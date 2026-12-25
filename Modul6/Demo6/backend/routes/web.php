<?php

use Illuminate\Support\Facades\Route;

Route::get('/', function () {
    return response()->json([
        'app' => 'FlipPlay API - Demo Modul 5',
        'docs' => 'Lihat README.md dan postman_collection.json',
    ]);
});
