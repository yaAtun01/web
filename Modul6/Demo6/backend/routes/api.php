<?php

use App\Http\Controllers\AdminController;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\CreatorStudioController;
use App\Http\Controllers\FilmController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| PUBLIC ROUTES (tanpa token)
|--------------------------------------------------------------------------
*/
Route::prefix('auth')->group(function () {
    Route::post('register', [AuthController::class, 'register']);
    Route::post('login', [AuthController::class, 'login']);
});

Route::get('films', [FilmController::class, 'index']);
Route::get('films/{film}', [FilmController::class, 'show']);

/*
|--------------------------------------------------------------------------
| PROTECTED ROUTES (wajib Bearer Token JWT) - middleware authentication
|--------------------------------------------------------------------------
*/
Route::middleware('auth:api')->group(function () {
    Route::get('me', [AuthController::class, 'me']);
    Route::post('auth/logout', [AuthController::class, 'logout']);

    /*
    | CREATOR STUDIO - middleware authorization (hanya role creator)
    */
    Route::middleware('role:creator')->prefix('creator')->group(function () {
        Route::apiResource('films', CreatorStudioController::class)->names('creator.films');
    });

    /*
    | ADMIN PANEL - middleware authorization (hanya role admin)
    */
    Route::middleware('role:admin')->prefix('admin')->group(function () {
        Route::get('users', [AdminController::class, 'index']);
        Route::post('creators', [AdminController::class, 'registerCreator']);
        Route::patch('users/{user}/role', [AdminController::class, 'updateRole']);
        Route::delete('users/{user}', [AdminController::class, 'destroy']);
    });
});
