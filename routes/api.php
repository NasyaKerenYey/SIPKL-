<?php

use App\Http\Controllers\Api\Admin\AdminController;
use App\Http\Controllers\Api\Admin\GuruController;
use App\Http\Controllers\Api\Admin\MentorController;
use App\Http\Controllers\Api\Admin\PerusahaanController;
use App\Http\Controllers\Api\Admin\PklPeriodController;
use App\Http\Controllers\Api\Admin\PlacementController;
use App\Http\Controllers\Api\Admin\SekolahController;
use App\Http\Controllers\Api\Admin\SiswaController;
use App\Http\Controllers\Api\Admin\UserController;
use App\Http\Controllers\Api\AuthController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

Route::get('/user', function (Request $request) {
    return $request->user();
})->middleware('auth:sanctum');

Route::post('/v1/login', [AuthController::class, 'login'])->middleware('throttle:5,1');
Route::post('/v1/register', [AuthController::class, 'register']);

Route::middleware(['auth:sanctum', 'active'])->group(function () {
    Route::post('/v1/logout', [AuthController::class, 'logout']);
    Route::get('/v1/me', [AuthController::class, 'me']);
});

Route::middleware(['auth:sanctum', 'active', 'role:admin'])->prefix('admin')->group(function () {
    Route::apiResource('users', UserController::class);
    Route::apiResource('sekolahs', SekolahController::class);
    Route::apiResource('perusahaans', PerusahaanController::class);
    Route::apiResource('mentors', MentorController::class);
    Route::apiResource('guru', GuruController::class);
    Route::apiResource('siswa', SiswaController::class);
    Route::apiResource('periods', PklPeriodController::class);
    
    // Placements
    Route::post('placements/{placement}/transfer', [PlacementController::class, 'transfer']);
    Route::post('placements/{placement}/terminate', [PlacementController::class, 'terminate']);
    Route::apiResource('placements', PlacementController::class);
});
