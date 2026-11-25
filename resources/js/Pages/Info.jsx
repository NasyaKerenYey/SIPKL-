import React, { useState } from 'react';
import Sidebar from '../component/layout/Sidebar';
import { 
  BookOpen, 
  ShieldAlert, 
  CheckCircle2, 
  FileText, 
  Download, 
  HelpCircle,
  Clock,
  Building2,
  FileCheck,
  Menu,
  X
} from 'lucide-react';

const daftarDokumen = [
  {
    id: 1,
    title: "Buku Pedoman PKL 2026",
    desc: "Panduan teknis pelaksanaan, etika, dan tata cara penilaian PKL SMKN 2 Pekanbaru.",
    size: "2.4 MB",
    type: "PDF",
    path: "/docs/pedoman-pkl.pdf",
    color: "bg-rose-100 text-rose-600"
  },
  {
    id: 2,
    title: "Template Surat Izin Orang Tua",
    desc: "Formulir fisik persetujuan orang tua/wali siswa PKL.",
    size: "450 KB",
    type: "PDF",
    path: "/docs/template-izin-ortu.pdf",
    color: "bg-emerald-100 text-emerald-600"
  },
  {
    id: 3,
    title: "Form Identitas Industri (IDUKA)",
    desc: "Formulir pendataan profil tempat PKL dan pembimbing lapangan.",
    size: "620 KB",
    type: "PDF",
    path: "/docs/template-iduka.pdf",
    color: "bg-sky-100 text-sky-600"
  },
  {
    id: 4,
    title: "Format Laporan Akhir PKL",
    desc: "Struktur penulisan dan penyusunan laporan akhir kegiatan PKL.",
    size: "1.1 MB",
    type: "DOCX",
    path: "/docs/format-laporan.docx",
    color: "bg-amber-100 text-amber-600"
  }
];

function Info() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  return (
    <div className="min-h-screen w-full bg-slate-100 font-poppins text-slate-800 overflow-x-hidden">
      <Sidebar isOpen={isSidebarOpen} onClose={() => setIsSidebarOpen(false)} />

      <div className="md:pl-24 w-full">
        <main className="w-full max-w-5xl mx-auto p-4 sm:p-6 lg:p-8 space-y-5 sm:space-y-6 overflow-x-hidden">
          
          {/* HEADER HALAMAN */}
          <header className="flex items-start gap-3">
            <button
              type="button"
              onClick={() => setIsSidebarOpen((v) => !v)}
              aria-label={isSidebarOpen ? "Tutup menu" : "Buka menu"}
              aria-expanded={isSidebarOpen}
              className="p-2 text-slate-700 hover:text-emerald-700 md:hidden rounded-xl bg-white shadow-sm border border-slate-200 cursor-pointer transition-all active:scale-95 min-h-[44px] min-w-[44px] flex items-center justify-center shrink-0"
            >
              {isSidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
            <div>
              <h1 className="text-xl sm:text-2xl font-bold text-slate-900">Pusat Informasi & Pedoman PKL</h1>
              <p className="text-xs text-slate-500 mt-1">
                Informasi umum, aturan keselamatan kerja, dan berkas resmi Praktik Kerja Lapangan SMKN 2 Pekanbaru.
              </p>
            </div>
          </header>

        {/* 1. KATA PENGANTAR */}
        <div className="bg-white p-6 rounded-3xl shadow-xs border border-slate-100 space-y-3">
          <div className="flex items-center gap-2.5 text-emerald-600 font-bold text-sm">
            <BookOpen className="w-5 h-5" />
            <h2>Kata Pengantar</h2>
          </div>
          <p className="text-xs text-slate-600 leading-relaxed">
            Praktik Kerja Lapangan (PKL) merupakan program wajib Kurikulum Merdeka bagi siswa SMKN 2 Pekanbaru untuk mengaplikasikan teori dan keterampilan langsung di Dunia Usaha / Dunia Industri (DU/DI). Melalui portal SIPKL ini, seluruh pencatatan kehadiran, jurnal harian, hingga pelaporan proyek dilakukan secara terintegrasi dan transparan.
          </p>
        </div>

        {/* 2. ATURAN & ETIKA UTAMA (GRID RINGKAS) */}
        <div className="bg-white p-6 rounded-3xl shadow-xs border border-slate-100 space-y-4">
          <div className="flex items-center gap-2.5 text-amber-600 font-bold text-sm">
            <ShieldAlert className="w-5 h-5" />
            <h2>Aturan & Etika Peserta PKL</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs text-slate-700">
            <div className="flex items-start gap-3 bg-slate-50 p-3.5 rounded-2xl border border-slate-100">
              <Clock className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <div>
                <h3 className="font-bold text-slate-800">Kedisiplinan & Presensi</h3>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Hadir tepat waktu sesuai jam kerja mitra industri dan wajib melakukan absensi selfie di portal SIPKL.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 bg-slate-50 p-3.5 rounded-2xl border border-slate-100">
              <Building2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <div>
                <h3 className="font-bold text-slate-800">Pakaian & Penampilan</h3>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Mengenakan seragam sekolah/praktik yang rapi dan mematuhi standar K3 di tempat PKL.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 bg-slate-50 p-3.5 rounded-2xl border border-slate-100">
              <FileCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <div>
                <h3 className="font-bold text-slate-800">Pengisian Jurnal</h3>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Mengisi jurnal kegiatan harian serta melampirkan dokumentasi foto jika ada pengerjaan proyek spesifik.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 bg-slate-50 p-3.5 rounded-2xl border border-slate-100">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <div>
                <h3 className="font-bold text-slate-800">Etika & Kerahasiaan</h3>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Menjaga sopan santun, nama baik sekolah, serta kerahasiaan data/dokumen internal mitra industri.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* 3. PUSAT UNDUH DOKUMEN PDF & TEMPLATE */}
        <div className="bg-white p-6 rounded-3xl shadow-xs border border-slate-100 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900">Berkas & Unduhan Dokumen Resmi</h2>
            <span className="text-[11px] text-slate-400 font-medium">Klik unduh untuk menyimpan berkas</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {daftarDokumen.map((doc) => (
              <div 
                key={doc.id} 
                className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl border border-slate-200/80 hover:border-emerald-500/50 transition-all group"
              >
                <div className="flex items-center gap-3">
                  <div className={`p-2.5 rounded-xl ${doc.color} shrink-0`}>
                    <FileText className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-xs font-bold text-slate-800 group-hover:text-emerald-700 transition-colors">
                      {doc.title}
                    </h3>
                    <p className="text-[10px] text-slate-400 mt-0.5">
                      {doc.type} • {doc.size}
                    </p>
                  </div>
                </div>

                <a 
                  href={doc.path} 
                  download 
                  className="p-2.5 bg-white hover:bg-emerald-600 text-slate-600 hover:text-white border border-slate-200 hover:border-emerald-600 rounded-xl transition-all shadow-xs min-h-[44px] min-w-[44px] flex items-center justify-center shrink-0"
                  title="Unduh Berkas"
                  aria-label={`Unduh ${doc.title}`}
                >
                  <Download className="w-4 h-4" />
                </a>
              </div>
            ))}
          </div>
        </div>

          {/* 4. KONTAK BANTUAN */}
          <div className="bg-emerald-800 text-white p-5 sm:p-6 rounded-3xl flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm">
            <div className="space-y-1">
              <div className="flex items-center gap-2 font-bold text-sm">
                <HelpCircle className="w-5 h-5 text-emerald-300 shrink-0" />
                <h2>Butuh Bantuan Kendala Sistem?</h2>
              </div>
              <p className="text-xs text-emerald-100">
                Jika mengalami kendala presensi, jurnal, atau akun, hubungi Tim Pokja PKL SMKN 2 Pekanbaru.
              </p>
            </div>
            <a
              href="https://wa.me/6281234567890"
              target="_blank"
              rel="noreferrer"
              className="px-4 py-2.5 min-h-[44px] bg-white text-emerald-900 font-bold text-xs rounded-xl hover:bg-emerald-50 transition-colors shrink-0 flex items-center justify-center text-center w-full sm:w-auto"
            >
              Hubungi Pokja PKL
            </a>
          </div>

        </main>
      </div>
    </div>
  );
}

export default Info;