# PLANNING.md — SIPKL (Laravel + Inertia.js React)

Master Blueprint untuk migrasi dan pembangunan SIPKL ke arsitektur Laravel 13 + Inertia.js (React).
Dibagi peran: Frontend (resources/js/) dan Backend (database, models, controllers, policies, props).

---

## 1. POV Alur Bisnis & Hak Akses Pengguna (User Journeys & RBAC Matrix)

### 1.1 Aktor Sistem & Role
| Role | Keterangan | Tabel Terkait |
|------|-----------|---------------|
| `admin` | Pokja PKL / administrator sekolah | `users` + `admins` |
| `siswa` | Siswa SMK/MAK yang melaksanakan PKL | `users` + `siswas` |
| `guru` | Guru pembimbing PKL di sekolah | `users` + `gurus` |
| `mentor` | Pembimbing industri di DUDI/perusahaan | `users` + `mentors` |

### 1.2 Siklus Hidup PKL (End-to-End)

**Tahap 1: Pendaftaran / Pengajuan Tempat PKL**
- Siswa mengajukan tempat PKL (pilih perusahaan yang tersedia atau usulkan sendiri).
- Sistem mencatat: siswa_id, perusahaan_id, status_pengajuan, tanggal_pengajuan, alasan, file pendukung (opsional).
- Status: `diajuan` → `diterima` / `ditolak` / `direvisi`.

**Tahap 2: Verifikasi & Approval**
- Admin memverifikasi pengajuan: cek kelengkapan berkas, kuota perusahaan, kesesuaian jurusan.
- Admin approve atau tolak dengan catatan alasan.

**Tahap 3: Plotting Pembimbing**
- Admin atau Guru melakukan plotting: menentukan guru pembimbing sekolah dan mentor perusahaan untuk siswa yang sudah disetujui.
- Catatan: siswa_id, guru_id, mentor_id, tanggal_plotting.

**Tahap 4: Jurnal Harian & Absensi**
- Siswa mengisi jurnal harian setiap hari PKL (kegiatan, catatan, foto bukti, lokasi GPS).
- Siswa melakukan absensi harian dengan tracking GPS + foto (verifikasi lokasi dari foto via EXIF/browser geolocation).
- Mentor (DUDI) bisa melihat dan menyetujui jurnal/absensi siswa yang bimbingannya.

**Tahap 5: Monitoring & Bimbingan**
- Guru memantau jurnal dan absensi semua siswa yang dibimbingnya.
- Guru memberikan komentar/bimbingan pada jurnal siswa.
- Mentor memberikan feedback pada jurnal siswa di DUDI.

**Tahap 6: Penilaian Akhir, Upload Laporan, & Sertifikat**
- Siswa upload laporan akhir PKL (PDF).
- Guru dan mentor masing-masing memberikan penilaian akhir.
- Sistem menghasilkan rekap nilai dan sertifikat (download).
- Info halaman: berkas fisik yang harus diisi/diunduh oleh siswa (surat pengantar, dll).

### 1.3 RBAC Matrix (CRUD + Approve/Reject)

| Modul | Admin | Siswa | Guru | Mentor |
|-------|-------|-------|------|--------|
| Users / Auth | CRUD | Read own | Read own | Read own |
| Sekolah | CRUD | Read | Read | Read |
| Perusahaan | CRUD | Read | Read | Read |
| Pengajuan PKL | CRUD + Approve/Reject | Create own, Read own | Read assigned | Read assigned |
| Plotting Pembimbing | CRUD | Read own | CRUD assigned | Read assigned |
| Jurnal Harian | Read all | CRUD own | Read + comment assigned | Read + approve assigned |
| Absensi | Read all | Create own | Read assigned | Read + verify assigned |
| Penilaian | Read all | Read own | Create assigned | Create assigned |
| Laporan Akhir | Read all | Upload own | Read assigned | Read assigned |
| Berkas Info (Download) | CRUD | Read | Read | Read |
| Tahun Ajaran / Periode | CRUD | Read | Read | Read |

---

## 2. POV Arsitektur Database & Relasi Entitas

### 2.1 Tabel Inti (Exist + Baru)

**Exist (sudah ada):**
- `users`: id, name, email, password, role (enum: admin/siswa/guru/mentor), is_active, timestamps
- `siswas`: id, user_id (unique), nis (unique), sekolah_id, jurusan, no_telp, alamat, timestamps
- `gurus`: id, user_id (unique), nip, nuptk, sekolah_id, no_telp, alamat, bidang_keahlian, timestamps
- `admins`: id, user_id (unique), sekolah_id, jabatan, no_telp, timestamps
- `mentors`: id, user_id (unique), perusahaan_id, jabatan, no_telp, timestamps
- `sekolahs`: id, npsn (unique), nama, jenjang (SMK/MAK), alamat, is_active, timestamps
- `perusahaans`: id, nama, bidang_usaha, alamat, no_telp, email, website, latitude, longitude, radius_absensei, is_active, timestamps
- `personal_access_tokens`: Sanctum tokens

**Baru (perlu dibuat):**
- `tahun_ajarans`: id, nama (contoh: 2026/2027), semester (ganjil/genap), tanggal_mulai, tanggal_selesai, is_active, timestamps
- `pengajuan_pkl`: id, siswa_id, perusahaan_id, tahun_ajaran_id, status (diajuan/diterima/ditolak/direvisi), catatan_admin, tanggal_pengajuan, file_pendukung (path), timestamps
- `plotting_pembimbing`: id, pengajuan_pkl_id, siswa_id, guru_id, mentor_id, tanggal_plotting, timestamps
- `jurnal_harian`: id, siswa_id, plotting_pembimbing_id, tanggal, kegiatan, catatan, foto_bukti (path), latitude, longitude, status (draft/disetujui/direvisi), catatan_guru, catatan_mentor, timestamps
- `absensi`: id, siswa_id, plotting_pembimbing_id, tanggal, status (hadir/izin/sakit/alpa), latitude, longitude, foto_bukti (path), verifikasi_mentor (boolean), timestamps
- `penilaian_akhir`: id, siswa_id, guru_id, mentor_id, tahun_ajaran_id, nilai_guru, nilai_mentor, nilai_akhir, catatan, timestamps
- `laporan_pkl`: id, siswa_id, tahun_ajaran_id, file_laporan (path), tanggal_upload, status (belum_dinilai/dinilai), timestamps
- `berkas_info`: id, judul, deskripsi, file_path, tipe (pdf/gambar), is_active, timestamps
- `notifikasi`: id, user_id, judul, pesan, tipe, dibaca (boolean), timestamps

### 2.2 Status Enum
- `users.role`: `admin`, `siswa`, `guru`, `mentor`
- `pengajuan_pkl.status`: `diajuan`, `diterima`, `ditolak`, `direvisi`
- `jurnal_harian.status`: `draft`, `disetujui`, `direvisi`
- `absensi.status`: `hadir`, `izin`, `sakit`, `alpa`
- `sekolahs.jenjang`: `SMK`, `MAK`
- `tahun_ajarans.semester`: `ganjil`, `genap`

### 2.3 ERD Berbasis Teks

```
users (1) ---- (1) siswas
users (1) ---- (1) gurus
users (1) ---- (1) admins
users (1) ---- (1) mentors

sekolahs (1) ---- (N) siswas
sekolahs (1) ---- (N) gurus
sekolahs (1) ---- (N) admins

perusahaans (1) ---- (N) mentors
perusahaans (1) ---- (N) pengajuan_pkl

tahun_ajarans (1) ---- (N) pengajuan_pkl
tahun_ajarans (1) ---- (N) penilaian_akhir
tahun_ajarans (1) ---- (N) laporan_pkl

pengajuan_pkl (1) ---- (1) plotting_pembimbing
pengajuan_pkl (1) ---- (N) jurnal_harian (via siswa)
pengajuan_pkl (1) ---- (N) absensi (via siswa)

plotting_pembimbing (1) ---- (N) jurnal_harian
plotting_pembimbing (1) ---- (N) absensi

siswas (1) ---- (N) jurnal_harian
siswas (1) ---- (N) absensi
siswas (1) ---- (N) penilaian_akhir
siswas (1) ---- (N) laporan_pkl

gurus (1) ---- (N) plotting_pembimbing
gurus (1) ---- (N) penilaian_akhir

mentors (1) ---- (N) plotting_pembimbing
mentors (1) ---- (N) penilaian_akhir

users (1) ---- (N) notifikasi
```

### 2.4 Catatan Migrasi dari Kode Eksisting
- `perusahaans.radius_absensei` (typo) → tetap digunakan untuk geofencing absensi.
- `gurus.guru()` self-relasi pada model adalah kesalahan, akan dihindari di skema baru (tidak diperlukan).
- `users.role` sudah ada enum 4 role, cukup untuk kebutuhan RBAC.

---

## 3. POV Kontrak Data Inertia (Frontend ↔ Backend Props Contract)

### 3.1 Shared Props (seluruh halaman Inertia)
Backend wajib menyertakan ini pada setiap `Inertia::render()`:

```json
{
  "auth": {
    "user": {
      "id": 1,
      "name": "string",
      "email": "string",
      "role": "admin\|siswa\|guru\|mentor",
      "is_active": true
    }
  },
  "flash": {
    "success": "string|null",
    "error": "string|null",
    "warning": "string|null",
    "info": "string|null"
  },
  "csrf_token": "string",
  "app_name": "SIPKL"
}
```

### 3.2 Pagination Props Standar (untuk index/data-table)
```json
{
  "data": [...],
  "pagination": {
    "total": 100,
    "current_page": 1,
    "per_page": 15,
    "last_page": 7,
    "from": 1,
    "to": 15
  },
  "filters": {
    "search": "string|null",
    "status": "string|null",
    "tahun_ajaran_id": "int|null",
    "date_from": "date|null",
    "date_to": "date|null"
  }
}
```

### 3.3 Spesifikasi Routes & Komponen Halaman Inertia

| Route | Method | Controller | Inertia Page Component | Props (besides shared) | Role Akses |
|-------|--------|------------|------------------------|------------------------|------------|
| `/` | GET | WelcomeController | `Pages/Welcome` | none | guest |
| `/login` | GET | AuthController | `Pages/Auth/Login` | none | guest |
| `/dashboard` | GET | DashboardController | `Pages/Dashboard` | stats, recent_journals | all |
| `/pengajuan` | GET | PengajuanController | `Pages/Pengajuan/Index` | pengajuan (paginated) | siswa, admin, guru |
| `/pengajuan/create` | GET | PengajuanController | `Pages/Pengajuan/Create` | perusahaan_list, tahun_ajaran | siswa |
| `/pengajuan/{id}` | GET | PengajuanController | `Pages/Pengajuan/Show` | pengajuan, company | siswa, admin, guru, mentor |
| `/pengajuan/{id}/approve` | POST | PengajuanController | (Inertia redirect) | flash | admin |
| `/pengajuan/{id}/reject` | POST | PengajuanController | (Inertia redirect) | flash | admin |
| `/plotting` | GET | PlottingController | `Pages/Plotting/Index` | plotting_list | admin, guru |
| `/plotting/create` | GET | PlottingController | `Pages/Plotting/Create` | siswa_terverifikasi, guru_list, mentor_list | admin |
| `/jurnal` | GET | JurnalController | `Pages/Jurnal/Index` | jurnal_list (paginated) | siswa, guru, mentor |
| `/jurnal/create` | GET | JurnalController | `Pages/Jurnal/Create` | plotting_data | siswa |
| `/jurnal/{id}/edit` | GET | JurnalController | `Pages/Jurnal/Edit` | jurnal | siswa |
| `/jurnal/{id}/approve` | POST | JurnalController | (Inertia redirect) | flash | guru, mentor |
| `/absensi` | GET | AbsensiController | `Pages/Absensi/Index` | absensi_list | siswa, guru, mentor |
| `/absensi/create` | GET | AbsensiController | `Pages/Absensi/Create` | plotting_data, radius | siswa |
| `/penilaian` | GET | PenilaianController | `Pages/Penilaian/Index` | penilaian_list | guru, mentor, admin |
| `/penilaian/create` | GET | PenilaianController | `Pages/Penilaian/Create` | siswa_list | guru, mentor |
| `/laporan` | GET | LaporanController | `Pages/Laporan/Index` | laporan_list | siswa, guru, mentor, admin |
| `/laporan/upload` | GET | LaporanController | `Pages/Laporan/Upload` | none | siswa |
| `/info` | GET | InfoController | `Pages/Info/Index` | berkas_list | all |
| `/info/{id}/download` | GET | InfoController | (file download) | file_path | all |
| `/users` | GET | UserController | `Pages/Users/Index` | users (paginated) | admin |
| `/perusahaan` | GET | PerusahaanController | `Pages/Perusahaan/Index` | perusahaan_list | admin |
| `/tahun-ajaran` | GET | TahunAjaranController | `Pages/TahunAjaran/Index` | tahun_ajaran_list | admin |

### 3.4 Contoh Struktur Response `Inertia::render()` (Backend)
```php
return Inertia::render('Pengajuan/Index', [
    'pengajuan' => $pengajuan->through(fn($p) => [
        'id' => $p->id,
        'siswa' => $p->siswa->load('user'),
        'perusahaan' => $p->perusahaan,
        'status' => $p->status,
        'tanggal_pengajuan' => $p->tanggal_pengajuan,
        'catatan_admin' => $p->catatan_admin,
    ]),
    'pagination' => $pengajuan->pagination(),
    'filters' => request()->only(['search', 'status', 'tahun_ajaran_id']),
]);
```

---

## 4. POV Arsitektur Frontend (`resources/js/`)

### 4.1 Struktur Direktori
```
resources/js/
├── app.js                    # Entry point (Inertia + React + Vite)
├── bootstrap.js              # Inertia router setup, Axios, Laravel Echo
├── layouts/
│   ├── AppLayout.jsx         # Wrapper utama (sidebar + navbar + outlet)
│   ├── GuestLayout.jsx       # Untuk halaman login/welcome (tanpa sidebar)
│   ├── AdminLayout.jsx       # Layout khusus admin (sidebar admin)
│   ├── SiswaLayout.jsx       # Layout khusus siswa
│   ├── GuruLayout.jsx        # Layout khusus guru
│   └── MentorLayout.jsx      # Layout khusus mentor
├── pages/
│   ├── Welcome.jsx
│   ├── Auth/
│   │   └── Login.jsx
│   ├── Dashboard/
│   │   └── Index.jsx
│   ├── Pengajuan/
│   │   ├── Index.jsx
│   │   ├── Create.jsx
│   │   └── Show.jsx
│   ├── Plotting/
│   │   ├── Index.jsx
│   │   └── Create.jsx
│   ├── Jurnal/
│   │   ├── Index.jsx
│   │   ├── Create.jsx
│   │   └── Edit.jsx
│   ├── Absensi/
│   │   ├── Index.jsx
│   │   └── Create.jsx
│   ├── Penilaian/
│   │   ├── Index.jsx
│   │   └── Create.jsx
│   ├── Laporan/
│   │   ├── Index.jsx
│   │   └── Upload.jsx
│   ├── Info/
│   │   └── Index.jsx
│   ├── Users/
│   │   └── Index.jsx
│   ├── Perusahaan/
│   │   └── Index.jsx
│   └── TahunAjaran/
│       └── Index.jsx
├── components/
│   ├── ui/
│   │   ├── Button.jsx
│   │   ├── Input.jsx
│   │   ├── Modal.jsx
│   │   ├── StatusBadge.jsx
│   │   ├── DataTable.jsx
│   │   ├── StatCard.jsx
│   │   ├── FileUpload.jsx
│   │   ├── Pagination.jsx
│   │   └── FlashMessage.jsx
│   └── role/
│       ├── AdminSidebar.jsx
│       ├── SiswaSidebar.jsx
│       ├── GuruSidebar.jsx
│       └── MentorSidebar.jsx
├── hooks/
│   ├── useAuth.js            # Wrapper useAuth Inertia
│   ├── useFormHelper.js      # Wrapper useForm dengan validasi
│   └── useApi.js             # Axios request helper
├── utils/
│   ├── constants.js          # Role enum, status enum, route names
│   ├── dummyData.js          # Data dummy terpusat (sebelum integrasi backend)
│   ├── formatDate.js         # Helper format tanggal Indonesia
│   ├── formatCurrency.js     # Helper format mata uang
│   └── validation.js         # Aturan validasi sisi klien (regex, required, dll)
└── services/
    ├── authService.js
    ├── pengajuanService.js
    ├── jurnalService.js
    └── absensiService.js
```

### 4.2 Strategi Data Dummy Terpusat
- File `resources/js/utils/dummyData.js` berisi semua data mock (users, siswa, perusahaan, jurnal, absensi, penilaian) sebagai default export.
- Frontend mengimpor dari `dummyData.js` untuk membangun UI tanpa menunggu backend.
- Saat backend menyediakan API, ganti impor dummy dengan `services/*` yang memanggil Axios ke endpoint Laravel.
- Setiap komponen page menggunakan props dari Inertia; jika props kosong (belum ada backend), fallback ke `dummyData`.

### 4.3 State Management
- Inertia `useForm()` untuk semua form (create/edit).
- Inertia `usePage().props` untuk membaca data dari backend.
- React `useState` untuk state lokal UI (modal open/close, filter, loading).
- Tidak perlu Redux/Zustand (Inertia sudah menangani state server-side).

---

## 5. POV Kolaborasi Git & Roadmap Pengerjaan Bertahap

### 5.1 Aturan Main Git (Branch Strategy)
| Branch | Tujuan | Siapa yang push |
|--------|--------|-----------------|
| `master` | Produksi stabil, siap rilis | Hanya via merge dari `staging` |
| `staging` | Integrasi & testing bersama frontend + backend | Merge dari `feature/*` |
| `feature/frontend` | Pengembangan halaman React + Inertia (Frontend) | Frontend developer |
| `feature/backend` | Migrasi, model, controller, policy, props (Backend) | Backend developer |

**Workflow:**
1. Buat branch fitur dari `feature/frontend` atau `feature/backend` (contoh: `feature/frontend/jurnal`).
2. Commit dan push ke branch fitur.
3. Buat Pull Request ke `staging`, code review bersama.
4. Setelah lolos testing di `staging`, merge `staging` ke `master`.
5. Frontend dan backend tidak sentuh file yang sama (`resources/js/` vs `app/`, `database/`, `routes/`), sehingga minim merge conflict.

### 5.2 Roadmap Bertahap (4 Fase)

**Fase 1: Fondasi, Layout, & Auth**
- Setup Inertia.js + React + Tailwind di Laravel.
- Buat layout per role (Admin, Siswa, Guru, Mentor).
- Halaman login, welcome, dashboard dasar.
- Shared props (auth, flash) di semua halaman.
- Data dummy untuk dashboard stats.

**Fase 2: Master Data & Pengajuan PKL**
- CRUD Sekolah, Perusahaan, Tahun Ajaran (Admin).
- CRUD User & role management (Admin).
- Pengajuan PKL (Siswa buat, Admin approve/tolak).
- Plotting pembimbing (Admin/Guru).

**Fase 3: Logbook/Jurnal, Absensi & Bimbingan**
- Jurnal harian (Siswa create/edit, Guru/Mentor lihat & komentar).
- Absensi GPS + foto (Siswa, verifikasi Mentor).
- Monitoring jurnal & absensi (Guru).
- Notifikasi dasar.

**Fase 4: Penilaian, Cetak Dokumen/Surat & Laporan Akhir**
- Penilaian akhir (Guru + Mentor), nilai akhir otomatis.
- Upload laporan akhir (Siswa).
- Halaman Info & download berkas fisik (PDF/gambar).
- Rekap nilai & sertifikat (download).
- Pembersihan data dummy, integrasi penuh ke backend.

---

## 6. POV Edge Cases, Validasi & Risiko Teknis

### 6.1 Validasi Kuota/Kapasitas DUDI (Anti-Overbook)
- Tabel `perusahaans` perlu kolom `kuota_maksimal` (integer) dan `kuota_terpakai` (integer, dihitung dari pengajuan dengan status `diterima`).
- Saat Admin approve pengajuan, cek: `kuota_terpakai < kuota_maksimal`. Jika penuh, tolak dengan pesan "kuota penuh".
- Saat pengajuan ditolak/direvisi, kurangi `kuota_terpakai` jika sebelumnya diterima.

### 6.2 Alur Revisi / Penolakan Pengajuan
- Admin dapat `ditolak` (dengan catatan alasan) atau `direvisi` (siswa harus perbaiki dan mengajukan ulang).
- Siswa menerima notifikasi penolakan/revisi dengan alasan.
- Siswa bisa mengedit pengajuan yang statusnya `diajuan` atau `direvisi`, tidak bisa mengedit yang sudah `diterima`.

### 6.3 Batas Waktu Pengisian Jurnal Harian
- Jurnal hanya bisa diisi untuk tanggal hari ini atau tanggal lalu (tidak boleh masa depan).
- Admin/Guru dapat menentukan batas waktu pengisian (contoh: maksimal 2 hari kebelakang).
- Jika melewati batas, siswa tidak bisa membuat jurnal untuk tanggal tersebut.

### 6.4 Manajemen Unggahan File (PDF/Gambar)
- Tipe file yang diizinkan: PDF (laporan), JPG/PNG (foto bukti jurnal & absensi).
- Maksimal ukuran: PDF 10 MB, gambar 2 MB.
- File disimpan di `storage/app/public/{tipe}/{tahun_ajaran}/` dan diakses via symbolic link `storage`.
- Validasi mimetype di sisi backend (Form Request) dan sisi klien (accept attribute).

### 6.5 Isolasi Data per Tahun Ajaran / Periode PKL
- Setiap data transaksi (pengajuan, jurnal, absensi, penilaian, laporan) terkait ke `tahun_ajaran_id`.
- Frontend menyertakan filter `tahun_ajaran_id` di semua daftar data.
- Backend selalu menambahkan `where('tahun_ajaran_id', $aktif)` atau sesuai pilihan user.
- Tidak ada data yang melintasi tahun ajaran tanpa filter eksplisit.

### 6.6 Absensi GPS + Foto (Tracking Lokasi)
- Absensi requires: latitude, longitude dari browser geolocation API, serta foto bukti.
- Sistem membandingkan lokasi absensi dengan `perusahaans.latitude/longitude` dan `radius_absensei`.
- Jika di luar radius, absensi ditandai `hadir` tapi dengan flag `di_luar_radius` (perlu verifikasi mentor).
- Foto dapat menyimpan EXIF GPS jika dari kamera mobile; verifikasi tambahan oleh mentor.

### 6.7 Risiko Teknis
| Risiko | Mitigasi |
|--------|----------|
| Merge conflict antara frontend & backend | Pemisahan branch per peran, tidak sentuh file yang sama |
| Data dummy tidak sinkron dengan backend | Satu file `dummyData.js` sebagai sumber tunggal |
| Overbooking DUDI | Validasi kuota di controller + database constraint |
| File upload besar | Batasi ukuran & tipe, gunakan storage symbolic link |
| Lokasi GPS tidak akurat | Verifikasi manual oleh mentor, flag di luar radius |
| Role-based access bocor | Middleware + Policy pada setiap route Inertia |

---

## 7. Langkah Selanjutnya (Setelah PLANNING.md Disetujui)
1. Backend: install `laravel/boost`, `inertiajs/inertia-laravel`, buat migration tabel baru (tahun_ajarans, pengajuan_pkl, plotting_pembimbing, jurnal_harian, absensi, penilaian_akhir, laporan_pkl, berkas_info, notifikasi).
2. Frontend: install `@inertiajs/react`, `@inertiajs/vite`, `react-router-dom`, `tailwindcss`, buat struktur direktori dan file dummy data.
3. Keduanya: sync `staging`, integrasi props contract per fitur sesuai Fase 1.
