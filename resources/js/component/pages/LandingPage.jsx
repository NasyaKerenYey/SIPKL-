import React, { useState } from 'react';
import { Head, Link, usePage } from '@inertiajs/react';
import Footer from '../layout/Footer';

const PARTNER_SCHOOLS = [
  'SMK NEGERI 1 JAKARTA',
  'SMK TELKOM MALANG',
  'SMKN 2 BANDUNG',
  'POLITEKNIK NEGERI',
  'SMK BINA KARYA',
];

const FEATURES = [
  {
    title: 'Jurnal harian terstruktur',
    description:
      'Format tanggal, kegiatan, jam kerja, dan foto bukti sudah tersedia. Siswa tinggal mengisi, tanpa bingung apa yang harus ditulis.',
    icon: (
      <svg className="w-5 h-5 text-[#1B5E3A]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8">
        <rect x="4" y="4" width="16" height="16" rx="3" />
        <path d="M8 9h8M8 13h8M8 17h5" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    title: 'Tanda tangan digital',
    description:
      'Pembimbing industri memberi persetujuan cukup sekali ketuk dari ponsel. Riwayat persetujuan tercatat rapi.',
    icon: (
      <svg className="w-5 h-5 text-[#1B5E3A]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8">
        <path d="M16.5 3.5a2.121 2.121 0 113 3L7 19l-4 1 1-4L16.5 3.5z" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M13 20h7" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    title: 'Rekap otomatis',
    description:
      'Nilai, kehadiran, dan capaian kompetensi terhitung otomatis menjadi laporan akhir siap cetak PDF resmi.',
    icon: (
      <svg className="w-5 h-5 text-[#1B5E3A]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8">
        <path d="M4 19h16M7 16v-5M12 16V8M17 16v-8" strokeLinecap="round" />
      </svg>
    ),
  },
];

const STEPS = [
  {
    num: '01',
    title: 'Buat kelas & undang siswa',
    description:
      'Guru membuat kelas PKL, menetapkan pembimbing, lalu mengirim tautan undangan ke siswa.',
  },
  {
    num: '02',
    title: 'Isi jurnal tiap hari',
    description:
      'Siswa mencatat kegiatan, mengunggah foto bukti, dan mengirim jurnal untuk disetujui.',
  },
  {
    num: '03',
    title: 'Setujui & unduh laporan',
    description:
      'Pembimbing menyetujui, memberi masukan, dan mengunduh laporan PDF di akhir periode.',
  },
];

const INITIAL_ENTRIES = [
  {
    id: 1,
    day: '12',
    month: 'AGT',
    title: 'Setup database & migrasi gudang',
    time: '08.00 – 16.00 · 8 jam',
    status: 'approved',
  },
  {
    id: 2,
    day: '13',
    month: 'AGT',
    title: 'Pendampingan pengujian barang masuk',
    time: '08.00 – 16.30 · 8,5 jam',
    status: 'approved',
  },
  {
    id: 3,
    day: '14',
    month: 'AGT',
    title: 'Menyusun laporan mingguan divisi',
    time: '08.00 – 15.00 · 7 jam',
    status: 'pending',
  },
];

const STATS = [
  { value: '320+', label: 'Siswa aktif' },
  { value: '24', label: 'Sekolah mitra' },
  { value: '12.400', label: 'Entri jurnal' },
  { value: '98%', label: 'Disetujui tepat waktu' },
];

export default function LandingPage() {
  const { props } = usePage();
  const isLoggedIn = Boolean(props?.auth?.user);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [entries, setEntries] = useState(INITIAL_ENTRIES);

  const approvedCount = entries.filter((e) => e.status === 'approved').length;

  const toggleEntryStatus = (id) => {
    setEntries((prev) =>
      prev.map((item) =>
        item.id === id
          ? { ...item, status: item.status === 'approved' ? 'pending' : 'approved' }
          : item
      )
    );
  };

  return (
    <div className="min-h-screen bg-[#FAFAF8] text-[#111827] antialiased selection:bg-[#F5E000] selection:text-[#111827]">
      <Head title="SIPKL — Jurnal PKL Digital untuk SMK & Mahasiswa" />

      {/* NAVBAR */}
      <header className="sticky top-0 z-50 bg-[#FAFAF8]/95 backdrop-blur-md border-b border-gray-200/70">
        <div className="w-full max-w-[1680px] mx-auto px-5 sm:px-8 lg:px-12 xl:px-16 h-16 md:h-18 flex items-center justify-between">
          <Link href="/" className="inline-flex items-center gap-1.5 font-extrabold text-xl tracking-tight text-[#111827]">
            <span>SIPKL</span>
            <span className="w-2 h-2 rounded-full bg-[#F5E000] inline-block" />
          </Link>

          <nav className="hidden lg:flex items-center gap-8 text-sm font-medium text-gray-600">
            <a href="#fitur" className="hover:text-[#1B5E3A] transition-colors">Fitur</a>
            <a href="#alur-kerja" className="hover:text-[#1B5E3A] transition-colors">Alur Kerja</a>
            <a href="#untuk-sekolah" className="hover:text-[#1B5E3A] transition-colors">Untuk Sekolah</a>
            <a href="#testimoni" className="hover:text-[#1B5E3A] transition-colors">Testimoni</a>
          </nav>

          <div className="hidden lg:flex items-center gap-5">
            {isLoggedIn ? (
              <Link
                href="/dashboard"
                className="inline-flex items-center justify-center px-4 py-2 rounded-lg bg-[#1B5E3A] hover:bg-[#154A2E] text-white text-sm font-semibold transition-colors"
              >
                Ke Dashboard
              </Link>
            ) : (
              <>
                <Link href="/login" className="text-sm font-semibold text-gray-700 hover:text-[#1B5E3A] transition-colors">
                  Masuk
                </Link>
                <Link
                  href="/login"
                  className="inline-flex items-center justify-center px-4 py-2 rounded-lg bg-[#1B5E3A] hover:bg-[#154A2E] text-white text-sm font-semibold transition-colors shadow-xs"
                >
                  Mulai Jurnal
                </Link>
              </>
            )}
          </div>

          <div className="flex lg:hidden items-center gap-3">
            <Link
              href={isLoggedIn ? '/dashboard' : '/login'}
              className="hidden md:inline-flex items-center justify-center px-4 py-2 rounded-lg bg-[#1B5E3A] hover:bg-[#154A2E] text-white text-sm font-semibold transition-colors"
            >
              {isLoggedIn ? 'Dashboard' : 'Mulai Jurnal'}
            </Link>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label="Buka menu navigasi"
              className="p-2 rounded-lg text-gray-700 hover:bg-gray-200/60 transition-colors"
            >
              {mobileMenuOpen ? (
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              ) : (
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4 7h16M4 12h16M4 17h16" />
                </svg>
              )}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="lg:hidden bg-white border-b border-gray-200 px-4 sm:px-6 py-4 space-y-3 shadow-lg">
            <div className="flex flex-col space-y-2.5 text-sm font-medium text-gray-700">
              <a href="#fitur" onClick={() => setMobileMenuOpen(false)} className="py-1.5 hover:text-[#1B5E3A]">Fitur</a>
              <a href="#alur-kerja" onClick={() => setMobileMenuOpen(false)} className="py-1.5 hover:text-[#1B5E3A]">Alur Kerja</a>
              <a href="#untuk-sekolah" onClick={() => setMobileMenuOpen(false)} className="py-1.5 hover:text-[#1B5E3A]">Untuk Sekolah</a>
              <a href="#testimoni" onClick={() => setMobileMenuOpen(false)} className="py-1.5 hover:text-[#1B5E3A]">Testimoni</a>
            </div>
            <div className="pt-3 border-t border-gray-100 flex flex-col sm:flex-row gap-2.5">
              <Link
                href="/login"
                className="w-full sm:w-auto text-center px-4 py-2.5 rounded-lg border border-gray-200 text-sm font-semibold text-gray-800 hover:bg-gray-50"
              >
                Masuk
              </Link>
              <Link
                href={isLoggedIn ? '/dashboard' : '/login'}
                className="w-full sm:w-auto text-center px-4 py-2.5 rounded-lg bg-[#1B5E3A] text-white text-sm font-semibold hover:bg-[#154A2E]"
              >
                {isLoggedIn ? 'Ke Dashboard' : 'Mulai Jurnal'}
              </Link>
            </div>
          </div>
        )}
      </header>

      {/* HERO SECTION */}
      <section className="pt-10 pb-14 md:pt-14 md:pb-16 lg:pt-16 lg:pb-20">
        <div className="w-full max-w-[1680px] mx-auto px-5 sm:px-8 lg:px-12 xl:px-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-6 space-y-6">
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white border border-gray-200/90 shadow-2xs text-xs font-medium text-gray-700">
                <svg className="w-3.5 h-3.5 text-[#1B5E3A]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                </svg>
                <span>Jurnal PKL digital untuk SMK &amp; Mahasiswa</span>
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-[54px] font-extrabold tracking-tight text-[#111827] leading-[1.1]">
                Jurnal PKL yang rapi, dari hari pertama sampai selesai.
              </h1>

              <p className="text-base sm:text-lg text-gray-600 leading-relaxed max-w-xl">
                Isi jurnal harian, unggah bukti kegiatan, dan dapatkan tanda tangan pembimbing — semuanya dalam satu tempat. Tanpa buku tulis yang hilang.
              </p>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-1">
                <Link
                  href={isLoggedIn ? '/dashboard' : '/login'}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-[#1B5E3A] hover:bg-[#154A2E] text-white text-sm font-semibold transition-all shadow-sm"
                >
                  <span>Mulai Jurnal</span>
                  <span aria-hidden="true">→</span>
                </Link>
                <a
                  href="#demo-jurnal"
                  className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-white hover:bg-gray-50 text-gray-800 border border-gray-200 text-sm font-semibold transition-all"
                >
                  <svg className="w-4 h-4 text-[#1B5E3A]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                    <circle cx="12" cy="12" r="9" />
                    <path d="M10 9l5 3-5 3V9z" fill="currentColor" stroke="none" />
                  </svg>
                  <span>Lihat Demo</span>
                </a>
              </div>

              <div className="flex items-center gap-3 pt-2">
                <div className="flex -space-x-2">
                  <span className="w-7 h-7 rounded-full bg-[#1B5E3A] ring-2 ring-[#FAFAF8] inline-flex items-center justify-center text-[10px] font-bold text-white">AN</span>
                  <span className="w-7 h-7 rounded-full bg-[#2E7D52] ring-2 ring-[#FAFAF8] inline-flex items-center justify-center text-[10px] font-bold text-white">RS</span>
                  <span className="w-7 h-7 rounded-full bg-[#F5E000] ring-2 ring-[#FAFAF8] inline-flex items-center justify-center text-[10px] font-bold text-[#111827]">DF</span>
                  <span className="w-7 h-7 rounded-full bg-[#14472C] ring-2 ring-[#FAFAF8] inline-flex items-center justify-center text-[10px] font-bold text-white">MP</span>
                </div>
                <p className="text-xs sm:text-sm text-gray-500 font-medium">
                  Dipakai <strong className="text-gray-800">320+ siswa</strong> di <strong className="text-gray-800">24 sekolah mitra</strong>
                </p>
              </div>
            </div>

            <div className="lg:col-span-6 relative">
              <div className="relative rounded-2xl overflow-hidden bg-[#E7ECE8] border border-gray-200/80 shadow-lg aspect-4/3">
                <img
                  src="https://images.unsplash.com/photo-1517842645767-c639042777db?auto=format&fit=crop&w=1000&q=80"
                  alt="Siswa menulis catatan PKL di meja kerja bersama laptop"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/25 via-transparent to-transparent" />
              </div>

              <div className="mt-4 sm:mt-0 sm:absolute sm:-bottom-5 sm:-left-4 bg-white rounded-xl p-4 shadow-lg border border-gray-100 w-full sm:w-64">
                <div className="flex items-center justify-between text-xs font-semibold mb-2">
                  <span className="text-gray-600">Progres PKL</span>
                  <span className="text-[#111827] font-extrabold">78%</span>
                </div>
                <div className="w-full h-2 rounded-full bg-gray-100 overflow-hidden mb-2">
                  <div className="h-full bg-[#1B5E3A] rounded-full" style={{ width: '78%' }} />
                </div>
                <p className="text-[11px] text-gray-500 flex items-center gap-1.5">
                  <span className="w-3.5 h-3.5 rounded-full bg-[#1B5E3A]/15 text-[#1B5E3A] inline-flex items-center justify-center text-[9px] font-bold">✓</span>
                  <span>14 dari 18 minggu selesai</span>
                </p>
              </div>

              <div className="mt-2.5 sm:mt-0 sm:absolute sm:bottom-4 sm:-right-3 bg-[#F5E000] text-[#111827] rounded-xl px-4 py-3 shadow-md flex items-center gap-2.5">
                <span className="w-7 h-7 rounded-full bg-[#111827]/10 inline-flex items-center justify-center">
                  <svg className="w-4 h-4 text-[#111827]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.2">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </span>
                <div>
                  <p className="text-xs font-extrabold leading-tight">Terverifikasi</p>
                  <p className="text-[11px] text-[#111827]/80 font-medium">Pembimbing industri</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* PARTNER SCHOOLS BAR */}
      <section className="border-y border-gray-200/80 bg-white py-5">
        <div className="w-full max-w-[1680px] mx-auto px-5 sm:px-8 lg:px-12 xl:px-16 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <p className="text-xs text-gray-500 font-medium shrink-0">
            Dipercaya pembimbing &amp; siswa dari
          </p>
          <div className="flex flex-wrap items-center gap-x-8 gap-y-2.5">
            {PARTNER_SCHOOLS.map((school) => (
              <span
                key={school}
                className="text-xs sm:text-[13px] font-bold tracking-wider text-gray-500/90 uppercase"
              >
                {school}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION: KENAPA SIPKL */}
      <section id="fitur" className="py-16 md:py-24">
        <div className="w-full max-w-[1680px] mx-auto px-5 sm:px-8 lg:px-12 xl:px-16">
          <div className="flex items-center gap-2 text-[11px] font-bold tracking-widest uppercase text-[#1B5E3A] mb-3">
            <span className="w-4 h-[2px] bg-[#1B5E3A]" />
            <span>KENAPA SIPKL</span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-end mb-12">
            <h2 className="lg:col-span-6 text-3xl sm:text-4xl font-extrabold tracking-tight text-[#111827] leading-tight">
              Satu tempat untuk semua urusan PKL.
            </h2>
            <p className="lg:col-span-6 text-sm sm:text-base text-gray-600 leading-relaxed">
              SIPKL menggantikan buku jurnal yang mudah hilang dengan catatan digital yang bisa diakses kapan saja, oleh siswa maupun pembimbing.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {FEATURES.map((item) => (
              <div
                key={item.title}
                className="bg-white rounded-2xl p-6 sm:p-7 border border-gray-200/80 shadow-2xs hover:shadow-md transition-shadow"
              >
                <div className="w-10 h-10 rounded-xl bg-[#1B5E3A]/10 flex items-center justify-center mb-5">
                  {item.icon}
                </div>
                <h3 className="text-lg font-bold text-[#111827] mb-2">{item.title}</h3>
                <p className="text-sm text-gray-600 leading-relaxed">{item.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION: ALUR KERJA (DARK GREEN) */}
      <section id="alur-kerja" className="bg-[#1B5E3A] text-white py-16 md:py-24">
        <div className="w-full max-w-[1680px] mx-auto px-5 sm:px-8 lg:px-12 xl:px-16">
          <div className="flex items-center gap-2 text-[11px] font-bold tracking-widest uppercase text-[#F5E000] mb-3">
            <span className="w-4 h-[2px] bg-[#F5E000]" />
            <span>ALUR KERJA</span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-end mb-12">
            <h2 className="lg:col-span-6 text-3xl sm:text-4xl font-extrabold tracking-tight leading-tight">
              Tiga langkah, dan PKL-mu tercatat.
            </h2>
            <p className="lg:col-span-6 text-sm sm:text-base text-white/80 leading-relaxed">
              Tidak perlu pelatihan khusus. Guru dapat mengundang siswa dan mulai dalam kurang dari 10 menit.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 lg:gap-10">
            {STEPS.map((step) => (
              <div
                key={step.num}
                className="pt-6 border-t border-white/15 space-y-3"
              >
                <span className="block text-xs font-extrabold tracking-wider text-[#F5E000]">
                  {step.num}
                </span>
                <h3 className="text-lg sm:text-xl font-bold text-white">{step.title}</h3>
                <p className="text-sm text-white/80 leading-relaxed">{step.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION: JURNAL HARIAN INTERACTIVE PREVIEW */}
      <section id="demo-jurnal" className="py-16 md:py-24">
        <div className="w-full max-w-[1680px] mx-auto px-5 sm:px-8 lg:px-12 xl:px-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-5 space-y-5">
              <div className="flex items-center gap-2 text-[11px] font-bold tracking-widest uppercase text-[#1B5E3A]">
                <span className="w-4 h-[2px] bg-[#1B5E3A]" />
                <span>JURNAL HARIAN</span>
              </div>

              <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#111827] leading-tight">
                Menulis jurnal serasa mengetik pesan.
              </h2>

              <p className="text-sm sm:text-base text-gray-600 leading-relaxed">
                Satu layar untuk catatan dan dokumentasi. Tampilkan kegiatan, unggah foto bukti dari kamera ponsel, dan kirim tanpa perlu membuka laptop.
              </p>

              <ul className="space-y-3 pt-1 text-sm text-gray-700 font-medium">
                <li className="flex items-center gap-3">
                  <span className="w-6 h-6 rounded-lg bg-[#1B5E3A]/10 text-[#1B5E3A] inline-flex items-center justify-center shrink-0">
                    <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                      <circle cx="12" cy="12" r="9" />
                      <path d="M12 7v5l3 2" strokeLinecap="round" />
                    </svg>
                  </span>
                  <span>Bagian dibuat dengan jam mulai &amp; selesai</span>
                </li>
                <li className="flex items-center gap-3">
                  <span className="w-6 h-6 rounded-lg bg-[#1B5E3A]/10 text-[#1B5E3A] inline-flex items-center justify-center shrink-0">
                    <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                      <path d="M3 9a2 2 0 012-2h2l2-2h6l2 2h2a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
                      <circle cx="12" cy="13" r="3" />
                    </svg>
                  </span>
                  <span>Foto bukti langsung dari kamera ponsel</span>
                </li>
                <li className="flex items-center gap-3">
                  <span className="w-6 h-6 rounded-lg bg-[#1B5E3A]/10 text-[#1B5E3A] inline-flex items-center justify-center shrink-0">
                    <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                      <path d="M8 10h8M8 14h5m-9 6l4-4h11a2 2 0 002-2V6a2 2 0 00-2-2H5a2 2 0 00-2 2v14z" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </span>
                  <span>Catatan revisi dari pembimbing</span>
                </li>
              </ul>
            </div>

            <div className="lg:col-span-7">
              <div className="bg-white rounded-2xl border border-gray-200 shadow-xl p-5 sm:p-6">
                <div className="flex items-start justify-between gap-4 pb-4 border-b border-gray-100">
                  <div>
                    <span className="block text-[10px] font-bold tracking-widest uppercase text-gray-400">
                      CATATAN MINGGUAN
                    </span>
                    <h3 className="text-base sm:text-lg font-extrabold text-[#111827] mt-0.5">
                      Minggu ke-3 · Agustus 2025
                    </h3>
                  </div>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#1B5E3A]/10 text-[#1B5E3A] text-xs font-bold">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#1B5E3A]" />
                    {approvedCount}/{entries.length} disetujui
                  </span>
                </div>

                <div className="divide-y divide-gray-100 my-2">
                  {entries.map((entry) => (
                    <div
                      key={entry.id}
                      onClick={() => toggleEntryStatus(entry.id)}
                      title="Klik untuk simulasi ubah status persetujuan"
                      className="py-3.5 flex items-center justify-between gap-3 cursor-pointer hover:bg-gray-50/80 rounded-xl px-2 transition-colors"
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <div className="w-11 h-11 rounded-xl bg-[#FAFAF8] border border-gray-200 flex flex-col items-center justify-center shrink-0">
                          <span className="text-sm font-extrabold text-[#111827] leading-none">{entry.day}</span>
                          <span className="text-[9px] font-bold text-gray-400 uppercase mt-0.5">{entry.month}</span>
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-[#111827] truncate">{entry.title}</p>
                          <p className="text-xs text-gray-500 mt-0.5">{entry.time}</p>
                        </div>
                      </div>

                      {entry.status === 'approved' ? (
                        <span className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#1B5E3A]/10 text-[#1B5E3A] text-xs font-bold">
                          ✓ Disetujui
                        </span>
                      ) : (
                        <span className="shrink-0 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#F5E000]/35 text-[#111827] text-xs font-bold">
                          <span className="w-1.5 h-1.5 rounded-full bg-amber-600" />
                          Menunggu
                        </span>
                      )}
                    </div>
                  ))}
                </div>

                <div className="pt-4 border-t border-gray-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <p className="text-xs text-gray-500 font-medium">
                    Total durasi: <strong className="text-gray-800">23,5 jam</strong> dalam 1 minggu
                  </p>
                  <Link
                    href={isLoggedIn ? '/jurnal' : '/login'}
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-[#1B5E3A] hover:bg-[#154A2E] text-white text-xs font-semibold transition-colors"
                  >
                    <span>+ Tambah entri</span>
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* YELLOW STATS BANNER */}
      <section className="bg-[#F5E000] text-[#111827] py-12 md:py-14">
        <div className="w-full max-w-[1680px] mx-auto px-5 sm:px-8 lg:px-12 xl:px-16">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-8">
            {STATS.map((stat) => (
              <div key={stat.label}>
                <p className="text-3xl sm:text-4xl font-extrabold tracking-tight">{stat.value}</p>
                <p className="text-xs sm:text-sm font-semibold text-[#111827]/80 mt-1">{stat.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION: TESTIMONI */}
      <section id="testimoni" className="py-16 md:py-24">
        <div className="w-full max-w-[1680px] mx-auto px-5 sm:px-8 lg:px-12 xl:px-16">
          <div className="flex items-center gap-2 text-[11px] font-bold tracking-widest uppercase text-[#1B5E3A] mb-6">
            <span className="w-4 h-[2px] bg-[#1B5E3A]" />
            <span>KATA MEREKA</span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
            <div className="lg:col-span-7 space-y-6">
              <blockquote className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#111827] leading-snug">
                “Dulu saya harus kumpulkan 12 buku jurnal di akhir semester. Sekarang saya buka satu dasbor dan tahu siapa yang tertinggal.”
              </blockquote>

              <div className="flex items-center gap-3.5">
                <div className="w-11 h-11 rounded-full bg-[#1B5E3A] text-white font-bold text-sm flex items-center justify-center shrink-0">
                  RS
                </div>
                <div>
                  <p className="text-sm font-bold text-[#111827]">Retno Suryani, S.Pd.</p>
                  <p className="text-xs text-gray-500">Koordinator PKL · SMKN 2 Bandung</p>
                </div>
              </div>
            </div>

            <div className="lg:col-span-5 space-y-4">
              <div className="bg-[#F3F3EF] rounded-2xl p-5 sm:p-6 space-y-3">
                <p className="text-sm text-gray-700 leading-relaxed">
                  “Siswa jadi lebih disiplin karena jurnal langsung terlihat pembimbing. Tidak ada lagi cerita jurnal hilang.”
                </p>
                <div className="flex items-center gap-2 text-xs font-semibold text-gray-600">
                  <span className="w-5 h-5 rounded-md bg-white border border-gray-200 inline-flex items-center justify-center text-[#1B5E3A]">
                    <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                      <path d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                    </svg>
                  </span>
                  <span>Arifin · Guru Pembimbing</span>
                </div>
              </div>

              <div className="bg-[#F3F3EF] rounded-2xl p-5 sm:p-6 space-y-3">
                <p className="text-sm text-gray-700 leading-relaxed">
                  “Akses dari HP cukup. Tinggal baca jurnal, klik setuju, dan perusahaan tidak perlu tanda tangan manual.”
                </p>
                <div className="flex items-center gap-2 text-xs font-semibold text-gray-600">
                  <span className="w-5 h-5 rounded-md bg-white border border-gray-200 inline-flex items-center justify-center text-[#1B5E3A]">
                    <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                      <path d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                    </svg>
                  </span>
                  <span>Hendra · Pembimbing Industri</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* BOTTOM CTA BANNER */}
      <section id="untuk-sekolah" className="pb-16 md:pb-24">
        <div className="w-full max-w-[1680px] mx-auto px-5 sm:px-8 lg:px-12 xl:px-16">
          <div className="bg-[#1B5E3A] rounded-2xl p-8 sm:p-10 lg:p-12 text-white flex flex-col lg:flex-row lg:items-center lg:justify-between gap-8">
            <div className="space-y-3 max-w-xl">
              <span className="block text-[11px] font-bold tracking-widest uppercase text-[#F5E000]">
                GRATIS UNTUK 1 KELAS
              </span>
              <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight leading-tight">
                Mulai jurnal PKL pertamamu hari ini.
              </h2>
              <p className="text-sm sm:text-base text-white/80 leading-relaxed">
                Buat kelas, undang siswa, dan lihat jurnal pertama masuk dalam 10 menit. Tanpa kartu kredit.
              </p>
            </div>

            <div className="flex flex-col items-stretch sm:items-start lg:items-center gap-2.5 shrink-0">
              <Link
                href={isLoggedIn ? '/dashboard' : '/login'}
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-[#F5E000] hover:bg-[#e6d200] text-[#111827] text-sm font-extrabold transition-colors shadow-sm"
              >
                <span>Buat Kelas Sekarang</span>
                <span aria-hidden="true">→</span>
              </Link>
              <Link
                href="/login"
                className="text-xs text-white/75 hover:text-white text-center transition-colors"
              >
                Sudah punya akun? <span className="underline">Masuk di sini</span>
              </Link>
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
