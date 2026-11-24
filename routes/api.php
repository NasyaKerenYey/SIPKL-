<?php

use App\Http\Controllers\Api\AuthController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

Route::get('/user', function (Request $request) {
    return $request->user();
})->middleware('auth:sanctum');

# Auth
Route::post('/v1/login', [AuthController::class, 'login']);   // Login umum
Route::post('/v1/register', [AuthController::class, 'register']); // Register user

Route::middleware('auth:sanctum')->group(function () {
    Route::post('/v1/logout', [AuthController::class, 'logout']);  // Logout dan menghapus token aktif
    Route::get('/v1/me', [AuthController::class, 'me']);       // Mengambil profil pengguna login
});
