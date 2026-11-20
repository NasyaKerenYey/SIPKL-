<?php

use App\Http\Controllers\Api\AuthController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

Route::get('/user', function (Request $request) {
    return $request->user();
})->middleware('auth:sanctum');

# Auth
Route::post('/api/v1/login', [AuthController::class, 'login']);   // Login umum
Route::post('/api/v1/logout');  // Logout dan menghapus token aktif
Route::get('/api/v1/me');       // Mengambil profil pengguna login
