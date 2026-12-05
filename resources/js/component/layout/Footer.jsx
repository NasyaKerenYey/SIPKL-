import React from 'react';
import { router } from '@inertiajs/react';
import { isLoggedIn, homePath } from '../../utils/auth';

function Footer() {
  const handleAuthNavigation = (e) => {
    e?.preventDefault?.();
    if (isLoggedIn()) {
      router.visit(homePath());
    } else {
      router.visit('/login');
    }
  };

  const scrollToSection = (id) => (e) => {
    e.preventDefault();
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <footer className="w-full bg-[#0E3B2C] text-white pt-12 sm:pt-16 pb-8 sm:pb-10 px-6 sm:px-12 lg:px-20 font-sans">
      <div className="w-full max-w-[1680px] mx-auto flex flex-col gap-10 sm:gap-12">
        
        {/* Top: Brand & Columns */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10 lg:gap-12">
          
          {/* Brand Info */}
          <div className="lg:col-span-2 flex flex-col gap-4">
            <div className="flex items-center gap-2">
              <span className="text-2xl sm:text-[26px] font-extrabold tracking-tight text-white">
                SIPKL
              </span>
              <span className="w-2 h-2 rounded-[2px] bg-[#F5E000] inline-block" />
            </div>
            <p className="text-[#9FBCAF] text-xs sm:text-sm leading-relaxed max-w-sm">
              Sistem jurnal PKL digital untuk SMK, kampus vokasi, dan mitra industri di Indonesia. Memudahkan presensi, validasi kegiatan, dan penilaian terpadu.
            </p>
            <div className="pt-2">
              <button
                type="button"
                onClick={handleAuthNavigation}
                className="inline-flex items-center gap-2 text-xs font-semibold text-[#F5E000] hover:text-white transition-colors cursor-pointer"
              >
                Masuk ke Portal SIPKL &rarr;
              </button>
            </div>
          </div>

          {/* Col 1: Produk */}
          <div className="flex flex-col gap-3">
            <h4 className="text-[#F5E000] text-xs font-bold tracking-[1.2px] uppercase">
              Produk
            </h4>
            <ul className="flex flex-col gap-2.5 text-xs sm:text-sm text-[#C9D8D0]">
              <li>
                <a href="#fitur" onClick={scrollToSection('fitur')} className="hover:text-white transition-colors">
                  Fitur Unggulan
                </a>
              </li>
              <li>
                <a href="#alur-kerja" onClick={scrollToSection('alur-kerja')} className="hover:text-white transition-colors">
                  Alur Kerja
                </a>
              </li>
              <li>
                <a href="#untuk-sekolah" onClick={scrollToSection('untuk-sekolah')} className="hover:text-white transition-colors">
                  Jurnal Harian
                </a>
              </li>
              <li>
                <a href="#statistik" onClick={scrollToSection('statistik')} className="hover:text-white transition-colors">
                  Statistik & Capaian
                </a>
              </li>
            </ul>
          </div>

          {/* Col 2: Untuk Sekolah */}
          <div className="flex flex-col gap-3">
            <h4 className="text-[#F5E000] text-xs font-bold tracking-[1.2px] uppercase">
              Untuk Sekolah
            </h4>
            <ul className="flex flex-col gap-2.5 text-xs sm:text-sm text-[#C9D8D0]">
              <li>
                <button type="button" onClick={handleAuthNavigation} className="hover:text-white transition-colors text-left cursor-pointer">
                  Dasbor Guru & Siswa
                </button>
              </li>
              <li>
                <button type="button" onClick={handleAuthNavigation} className="hover:text-white transition-colors text-left cursor-pointer">
                  Daftar & Aktivasi Akun
                </button>
              </li>
              <li>
                <a href="#fitur" onClick={scrollToSection('fitur')} className="hover:text-white transition-colors">
                  Laporan Rekap PDF
                </a>
              </li>
              <li>
                <a href="#testimoni" onClick={scrollToSection('testimoni')} className="hover:text-white transition-colors">
                  Testimoni Sekolah
                </a>
              </li>
            </ul>
          </div>

          {/* Col 3: Perusahaan & Mitra */}
          <div className="flex flex-col gap-3">
            <h4 className="text-[#F5E000] text-xs font-bold tracking-[1.2px] uppercase">
              Perusahaan
            </h4>
            <ul className="flex flex-col gap-2.5 text-xs sm:text-sm text-[#C9D8D0]">
              <li>
                <button type="button" onClick={handleAuthNavigation} className="hover:text-white transition-colors text-left cursor-pointer">
                  Portal Mentor Industri
                </button>
              </li>
              <li>
                <button type="button" onClick={handleAuthNavigation} className="hover:text-white transition-colors text-left cursor-pointer">
                  Verifikasi & Tanda Tangan
                </button>
              </li>
              <li>
                <button type="button" onClick={handleAuthNavigation} className="hover:text-white transition-colors text-left cursor-pointer">
                  Input Nilai Magang
                </button>
              </li>
              <li>
                <a href="mailto:info@smkn2pekanbaru.sch.id" className="hover:text-white transition-colors">
                  Hubungi Dukungan
                </a>
              </li>
            </ul>
          </div>

        </div>

        {/* Bottom Divider & Copyright */}
        <div className="border-t border-white/10 pt-6 sm:pt-7 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#8FAEA0]">
          <p className="text-center sm:text-left">
            &copy; {new Date().getFullYear()} SIPKL. Jurnal PKL digital untuk SMK & Vokasi Indonesia.
          </p>
          <div className="flex items-center gap-5 sm:gap-6">
            <a href="#fitur" className="hover:text-white transition-colors">Kebijakan Privasi</a>
            <a href="#alur-kerja" className="hover:text-white transition-colors">Syarat Layanan</a>
            <a href="#testimoni" className="hover:text-white transition-colors">Bantuan</a>
          </div>
        </div>

      </div>
    </footer>
  );
}

export default Footer;
