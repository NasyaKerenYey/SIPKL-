import React from 'react';
import FooterSmk from '../../assets/footersmk.png'; 
import Logo from '../../assets/logo sipkl.png';
import { MapPin, Phone, Mail } from 'lucide-react';

function Footer() {
  return (
    <footer className="w-full min-h-[22rem] h-auto bg-gradient-to-b from-sky-300 via-sky-200 to-sky-100 text-slate-800 pt-20 sm:pt-28 pb-8 overflow-hidden relative z-10 rounded-t-3xl sm:rounded-t-4xl leading-normal">
      
      {/* Konten Utama Footer */}
      <div className="w-full max-w-7xl mx-auto px-4 sm:px-8 lg:px-12 flex flex-col md:flex-row items-center md:items-end justify-between gap-8">
        
        {/* SISI KIRI: Informasi Sekolah, Navigasi & Kontak */}
        <div className="w-full md:w-1/2 lg:w-5/12 z-20 flex flex-col items-center md:items-start text-center md:text-left space-y-4 sm:space-y-5">
          
          {/* Logo & Nama Sistem */}
          <div className="flex items-center gap-3">
            <img src={Logo} alt="Logo SIPKL" className="h-9 sm:h-12 w-auto object-contain" />
            <div>
              <h3 className="text-lg sm:text-2xl font-extrabold font-poppins text-slate-900 tracking-tight">
                SIPKL
              </h3>
              <p className="text-[11px] sm:text-xs font-poppins font-medium text-slate-600">
                SMK Negeri 2 Pekanbaru
              </p>
            </div>
          </div>

          {/* Alamat & Kontak */}
          <div className="space-y-2 text-xs sm:text-sm font-poppins text-slate-700 font-medium">
            <div className="flex items-center justify-center md:justify-start gap-2">
              <MapPin className="w-4 h-4 text-emerald-800 shrink-0" />
              <span>Jl. Pattimura No. 20, Pekanbaru, Riau</span>
            </div>
            <div className="flex items-center justify-center md:justify-start gap-2">
              <Phone className="w-4 h-4 text-emerald-800 shrink-0" />
              <span>(0761) 23456</span>
            </div>
            <div className="flex items-center justify-center md:justify-start gap-2">
              <Mail className="w-4 h-4 text-emerald-800 shrink-0" />
              <span className="break-all">info@smkn2pekanbaru.sch.id</span>
            </div>
          </div>

          {/* Quick Links */}
          <div className="flex items-center justify-center md:justify-start gap-4 text-xs sm:text-sm font-semibold font-poppins text-slate-800 pt-1">
            <a href="#fitur" className="hover:text-emerald-800 transition-colors">Fitur</a>
            <span>•</span>
            <a href="#alur" className="hover:text-emerald-800 transition-colors">Alur Kerja</a>
            <span>•</span>
            <a href="#statistik" className="hover:text-emerald-800 transition-colors">Statistik</a>
          </div>

          {/* Teks Copyright */}
          <p className="text-slate-600 font-poppins text-[11px] sm:text-xs font-medium pt-1">
            &copy; {new Date().getFullYear()} SIPKL SMKN 2 Pekanbaru. All rights reserved.
          </p>
        </div>

        {/* SISI KANAN: Gambar Gedung SMK */}
        <div className="w-full md:w-1/2 lg:w-7/12 flex justify-center md:justify-end items-end relative z-10 mt-2 md:mt-0 overflow-hidden">
          <img 
            src={FooterSmk} 
            alt="Gedung SMK" 
            className="w-full max-w-[280px] sm:max-w-[400px] md:max-w-none md:w-auto md:scale-150 lg:scale-175 md:mr-16 max-h-[180px] sm:max-h-[260px] md:max-h-[380px] block object-contain object-bottom" 
          />
        </div>

      </div>

    </footer>
  );
}

export default Footer;