<?php

use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

// Pintu masuk & Aktivasi (dialihkan ke login tunggal)
Route::inertia('/', 'LandingPage');
Route::inertia('/login', 'Login');
Route::redirect('/activate', '/login');
Route::redirect('/aktivasi', '/login');
Route::redirect('/mentor/login', '/login');
Route::redirect('/perusahaan/login', '/login');

// Siswa
Route::inertia('/dashboard', 'Dashboard');
Route::inertia('/profile', 'ProfileSiswa');
Route::inertia('/absensi', 'Absensi');
Route::inertia('/jurnal', 'Journal');
Route::inertia('/nilai', 'Nilai');
Route::inertia('/info', 'Info');

// Portal DUDI / Mentor Industri
Route::inertia('/mentor/dashboard', 'mentor/MentorDashboard');
Route::inertia('/mentor', 'mentor/MentorSiswa');
Route::inertia('/mentor/absensi', 'mentor/MentorAbsensi');
Route::inertia('/mentor/jurnal', 'mentor/MentorJurnal');
Route::inertia('/mentor/nilai', 'mentor/MentorNilai');
Route::inertia('/mentor/lapor', 'mentor/MentorLapor');
Route::inertia('/mentor/profil', 'mentor/MentorProfil');

// Alias /perusahaan -> portal DUDI aktif
Route::redirect('/perusahaan', '/mentor/dashboard');
Route::redirect('/perusahaan/dashboard', '/mentor/dashboard');
Route::redirect('/perusahaan/siswa', '/mentor');
Route::redirect('/perusahaan/profil', '/mentor/profil');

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

// 404 Fallback
Route::fallback(fn () => Inertia::render('Error', ['status' => 404])
    ->toResponse(request())
    ->setStatusCode(404));
