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

// Perusahaan (Portal Mitra Industri Terpadu - 6 Menu tanpa Absensi)
Route::redirect('/perusahaan', '/perusahaan/dashboard');
Route::inertia('/perusahaan/dashboard', 'perusahaan/PerusahaanDashboard');
Route::inertia('/perusahaan/siswa', 'perusahaan/PerusahaanSiswa');
Route::inertia('/perusahaan/jurnal', 'perusahaan/PerusahaanJurnal');
Route::inertia('/perusahaan/nilai', 'perusahaan/PerusahaanNilai');
Route::redirect('/perusahaan/penilaian', '/perusahaan/nilai');
Route::inertia('/perusahaan/lapor', 'perusahaan/PerusahaanLapor');
Route::redirect('/perusahaan/laporan', '/perusahaan/lapor');
Route::inertia('/perusahaan/profil', 'perusahaan/PerusahaanProfil');

// Kompatibilitas route lama /mentor
Route::redirect('/mentor', '/perusahaan/dashboard');
Route::redirect('/mentor/dashboard', '/perusahaan/dashboard');

// Guru pembimbing
Route::redirect('/guru', '/guru/dashboard');
Route::inertia('/guru/ganti-password', 'guru/GuruGantiPassword');
Route::inertia('/guru/dashboard', 'guru/GuruDashboard');
Route::inertia('/guru/siswa', 'guru/GuruSiswa');
Route::inertia('/guru/nilai', 'guru/GuruNilai');
Route::inertia('/guru/laporan', 'guru/GuruLapor');
Route::inertia('/guru/profil', 'guru/GuruProfil');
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
