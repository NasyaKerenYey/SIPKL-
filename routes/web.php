<?php

use Illuminate\Support\Facades\Route;

Route::get('/', function () {
    return response()->json(['message' => 'SIPKL API v1']);
});

// Web routes for Inertia frontend (temporarily disabled - API-only backend for now)
// Route::inertia('/', 'LandingPage');
