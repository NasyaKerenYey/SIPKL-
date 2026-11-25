import { useState } from "react";
import { useNavigate } from '../../utils/router';
import {
  BarChart3,
  Building2,
  FileText,
  Flag,
  LogOut,
  Menu,
  User,
  Users,
  X,
} from "lucide-react";
import LogoSipkl from "../../assets/logo sipkl.png";
import { clearSession } from "../../utils/auth";
import { getCurrentMentor } from "../../utils/mentorAuth";
import { countJurnalMenunggu } from "../../utils/mentorData";
import Sidebar from "./Sidebar";

// Kerangka semua halaman mentor: sidebar, header (nama mentor & perusahaan), dan area isi.
export default function MentorLayout({ title, subtitle, toastEl, children }) {
  const navigate = useNavigate();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const mentor = getCurrentMentor();
  const pending = mentor ? countJurnalMenunggu(mentor.id) : 0;

  const logout = () => {
    clearSession();
    navigate("/login", { replace: true });
  };

  const menu = [
    { icon: Users, label: "Siswa", path: "/mentor", end: true },
    { icon: FileText, label: "Jurnal", path: "/mentor/jurnal", badge: pending },
    { icon: BarChart3, label: "Nilai", path: "/mentor/nilai" },
    { icon: Flag, label: "Lapor", path: "/mentor/lapor" },
    { icon: User, label: "Profil", path: "/mentor/profil" },
  ];
  const bottom = [{ icon: LogOut, label: "Keluar", onClick: logout }];

  return (
    <div className="min-h-screen w-full bg-slate-100 font-poppins text-slate-800">
      {toastEl}

      {isSidebarOpen && (
        <div
          className="fixed inset-0 bg-slate-900/40 z-30 lg:hidden backdrop-blur-sm"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      <Sidebar
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
        menu={menu}
        bottom={bottom}
      />

      <div className="lg:pl-24">
        <main className="w-full max-w-5xl mx-auto p-4 sm:p-6 lg:p-8 space-y-5 sm:space-y-6 pb-16">
          <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3 min-w-0">
              <button
                onClick={() => setIsSidebarOpen((v) => !v)}
                aria-label="Buka menu"
                className="p-2 text-slate-700 hover:text-emerald-700 lg:hidden rounded-xl bg-white shadow-sm border border-slate-200 cursor-pointer transition-all active:scale-95 shrink-0"
              >
                {isSidebarOpen ? (
                  <X className="w-5 h-5" />
                ) : (
                  <Menu className="w-5 h-5" />
                )}
              </button>
              <div className="min-w-0">
                <h1 className="text-xl sm:text-2xl font-bold text-slate-900">
                  {title}
                </h1>
                {subtitle && (
                  <p className="text-xs text-slate-500 mt-1">{subtitle}</p>
                )}
              </div>
            </div>

            <div className="flex items-center justify-between sm:justify-start gap-3 bg-white rounded-2xl border border-slate-200 px-3.5 py-2 sm:px-4 shadow-xs w-full sm:w-auto min-w-0">
              <img
                src={LogoSipkl}
                alt="SIPKL"
                className="h-7 w-auto object-contain hidden sm:block shrink-0"
              />
              <div className="min-w-0 text-left sm:text-right">
                <p className="text-xs font-bold text-slate-800 leading-tight truncate">
                  {mentor?.nama}
                </p>
                <p className="text-[11px] text-slate-500 flex items-center gap-1 justify-start sm:justify-end">
                  <Building2 className="w-3 h-3 shrink-0" />
                  <span className="truncate">{mentor?.perusahaan?.nama}</span>
                </p>
              </div>
            </div>
          </header>

          {children}
        </main>
      </div>
    </div>
  );
}
