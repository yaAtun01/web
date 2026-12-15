<?php

use App\Http\Controllers\BookController;
use App\Http\Controllers\MemberController;
use App\Http\Controllers\AuthController;
use Illuminate\Support\Facades\Route;

Route::apiResource('books', BookController::class);
Route::apiResource('members', MemberController::class);

// authentication middleware to protect specific routes
Route::post('members/{id}/borrow-book', [MemberController::class, 'borrowBook'])
    ->middleware('auth:api');
Route::patch('members/{id}/return-book/{book_id}', [MemberController::class, 'returnBook'])
    ->middleware('auth:api');

// example group middleware (authentication middleware)
Route::group(['middleware' => 'api', 'prefix' => 'auth'], function ($router) {
    Route::post('register', [AuthController::class, 'register']);
    Route::post('login', [AuthController::class, 'login']);
    Route::post('logout', [AuthController::class, 'logout'])->middleware('auth:api');
    Route::get('me', [AuthController::class, 'me'])->middleware('auth:api');
});