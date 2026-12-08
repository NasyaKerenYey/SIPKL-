<?php

use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

// Pintu masuk
Route::inertia('/', 'LandingPage');
Route::inertia('/login', 'Login');
Route::inertia('/aktivasi', 'ActivateAccount');
Route::redirect('/mentor/login', '/login');

// Siswa
Route::inertia('/dashboard', 'Dashboard');
Route::inertia('/profile', 'ProfileSiswa');
Route::inertia('/absensi', 'Absensi');
Route::inertia('/jurnal', 'Journal');
Route::inertia('/nilai', 'Nilai');
Route::inertia('/info', 'Info');

// Mentor
Route::inertia('/mentor/dashboard', 'mentor/MentorDashboard');
Route::inertia('/mentor', 'mentor/MentorSiswa');
Route::inertia('/mentor/absensi', 'mentor/MentorAbsensi');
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
Route::inertia('/guru/nilai', 'guru/GuruNilai');
Route::inertia('/guru/laporan', 'guru/GuruLapor');
Route::inertia('/guru/profil', 'guru/GuruProfil');

// Admin
Route::inertia('/admin/login', 'admin/AdminLogin');
Route::redirect('/admin/dashboard', '/admin');
Route::inertia('/admin', 'admin/AdminDashboard');
Route::inertia('/admin/akun', 'admin/AdminAkun');
Route::inertia('/admin/perusahaan', 'admin/AdminPerusahaan');
Route::inertia('/admin/penempatan', 'admin/AdminPenempatan');
Route::inertia('/admin/monitoring', 'admin/AdminMonitoring');
Route::inertia('/admin/periode', 'admin/AdminPeriode');
Route::inertia('/admin/profil', 'admin/AdminProfil');

// Alamat yang tidak dikenal: halaman 404 yang rapi, URL di address bar tetap apa adanya
Route::fallback(fn () => Inertia::render('Error', ['status' => 404])
    ->toResponse(request())
    ->setStatusCode(404));
