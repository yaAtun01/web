<?php

use App\Http\Controllers\MediaController;
use App\Http\Controllers\UserController;
use App\Http\Controllers\UserMediaController;
use Illuminate\Support\Facades\Route;

Route::apiResource('/media', MediaController::class);
Route::apiResource('/users', UserController::class);

// Custom routes: relasi Many-to-Many User <-> Media
Route::get('/users/{user}/media', [UserMediaController::class, 'index']);
Route::post('/users/{user}/media/attach', [UserMediaController::class, 'attach']);
Route::delete('/users/{user}/media/detach', [UserMediaController::class, 'detach']);
Route::delete('/users/{user}/media/{media}', [UserMediaController::class, 'detach'])->whereNumber('media');


