<?php

use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

// Halaman Publik
Route::get('/', function () {
    return Inertia::render('LandingPage');
})->name('landing');

Route::get('/login', function () {
    return Inertia::render('Login');
})->name('login');

// Halaman Siswa
Route::get('/dashboard', fn () => Inertia::render('Dashboard'))->name('dashboard');
Route::get('/profile', fn () => Inertia::render('ProfileSiswa'))->name('profile');
Route::get('/absensi', fn () => Inertia::render('Absensi'))->name('absensi');
Route::get('/jurnal', fn () => Inertia::render('Journal'))->name('jurnal');
Route::get('/info', fn () => Inertia::render('Info'))->name('info');

Route::get('/nilai', fn () => Inertia::render('HalamanSementara', [
    'peran' => 'Nilai',
    'pesan' => 'Halaman Nilai masih dalam pengerjaan.',
    'kembali' => '/dashboard',
]))->name('nilai');

Route::get('/settings', fn () => Inertia::render('HalamanSementara', [
    'peran' => 'Pengaturan',
    'pesan' => 'Halaman Pengaturan masih dalam pengerjaan.',
    'kembali' => '/dashboard',
]))->name('settings');

// Halaman Perusahaan
Route::prefix('/perusahaan')->name('perusahaan.')->group(function () {
    Route::get('/', fn () => redirect()->route('perusahaan.dashboard'))->name('index');
    Route::get('/dashboard', fn () => Inertia::render('Perusahaan/Dashboard'))->name('dashboard');
    Route::get('/siswa', fn () => Inertia::render('Perusahaan/Siswa'))->name('siswa');
    Route::get('/jurnal', fn () => Inertia::render('Perusahaan/Jurnal'))->name('jurnal');
    Route::get('/nilai', fn () => Inertia::render('Perusahaan/Nilai'))->name('nilai');
    Route::get('/lapor', fn () => Inertia::render('Perusahaan/Lapor'))->name('lapor');
});

// Halaman Role Lain
Route::get('/guru', fn () => Inertia::render('HalamanSementara', ['peran' => 'Guru Pembimbing']))->name('guru');
Route::get('/admin', fn () => Inertia::render('HalamanSementara', ['peran' => 'Admin']))->name('admin');

// Fallback (pengganti <Route path="*" />)
Route::fallback(function () {
    return redirect('/');
});
