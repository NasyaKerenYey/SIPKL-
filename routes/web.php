<?php

use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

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
Route::inertia('/mentor/profil', 'mentor/MentorProfil');

// Guru pembimbing
Route::redirect('/guru', '/guru/dashboard');
Route::inertia('/guru/ganti-password', 'guru/GuruGantiPassword');
Route::inertia('/guru/dashboard', 'guru/GuruDashboard');
Route::inertia('/guru/siswa', 'guru/GuruSiswa');
Route::get('/guru/siswa/{id}', fn (string $id) => Inertia::render('guru/GuruSiswaDetail', [
    'params' => ['id' => $id],
]));
Route::inertia('/guru/laporan', 'guru/GuruLapor');
Route::inertia('/guru/profil', 'guru/GuruProfil');