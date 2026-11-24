<?php

use Illuminate\Support\Facades\Route;

// Pintu masuk
Route::inertia('/', 'LandingPage');
Route::inertia('/login', 'Login');
Route::redirect('/mentor/login', '/login');

// Siswa
Route::inertia('/dashboard', 'Dashboard');
Route::inertia('/profile', 'ProfileSiswa');
Route::inertia('/absensi', 'Absensi');
Route::inertia('/jurnal', 'Journal');
Route::inertia('/info', 'Info');

// Mentor
Route::inertia('/mentor', 'mentor/MentorSiswa');
Route::inertia('/mentor/jurnal', 'mentor/MentorJurnal');
Route::inertia('/mentor/nilai', 'mentor/MentorNilai');
Route::inertia('/mentor/lapor', 'mentor/MentorLapor');