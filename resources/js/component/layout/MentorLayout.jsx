import { useState } from "react";
import { Link, useNavigate } from "../../utils/router";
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
import { clearSession } from "../../utils/auth";
import { getCurrentMentor } from "../../utils/mentorAuth";
import { countJurnalMenunggu } from "../../utils/mentorData";
import MentorSidebar from "./MentorSidebar";

const inisial = (nama) =>
  String(nama || "")
    .split(" ")
    .filter((k) => k && !/\.$|^(Ibu|Bpk)$/.test(k))
    .slice(0, 2)
    .map((k) => k[0])
    .join("")
    .toUpperCase();

function MentorAvatar({
  mentor,
  size = "w-7 h-7 border-[1.5px] md:w-9 md:h-9 md:border-2 lg:w-8 lg:h-8 lg:border-[1.5px]",
}) {
  return (
    <div
      className={`${size} rounded-full overflow-hidden border-emerald-600 bg-emerald-50 flex items-center justify-center shrink-0`}
    >
      {mentor?.foto ? (
        <img
          src={mentor.foto}
          alt={mentor.nama}
          className="w-full h-full object-cover"
        />
      ) : (
        <span className="text-[10px] md:text-xs font-bold text-emerald-700">
          {inisial(mentor?.nama)}
        </span>
      )}
    </div>
  );
}

function MentorProfileCard({ mentor }) {
  return (
    <Link
      to="/mentor/profil"
      className="w-fit flex items-center gap-2 md:gap-2.5 lg:gap-2 bg-white hover:bg-slate-50 rounded-xl border border-slate-200 px-2 py-1 md:px-2.5 md:py-1.5 lg:px-2.5 lg:py-1.5 shadow-sm transition-colors min-w-0 max-w-[170px] md:max-w-[260px] lg:max-w-[210px]"
    >
      <div className="min-w-0 flex-1 text-left">
        <p className="text-[11px] md:text-sm lg:text-xs font-semibold text-slate-800 leading-tight truncate">
          {mentor?.nama}
        </p>
        <p className="text-[10px] md:text-[11px] lg:text-[11px] font-medium leading-tight text-slate-500 flex items-center gap-1 mt-0.5 min-w-0">
          <Building2 className="w-2.5 h-2.5 md:w-3 md:h-3 lg:w-3 lg:h-3 shrink-0 text-slate-400" />
          <span className="truncate">{mentor?.perusahaan?.nama}</span>
        </p>
      </div>
      <MentorAvatar mentor={mentor} />
    </Link>
  );
}

// Kerangka semua halaman mentor: sidebar, header (nama mentor & perusahaan), dan area isi.
export default function MentorLayout({
  title,
  subtitle,
  toastEl,
  avatarOnly = false,
  hideProfile = false,
  children,
}) {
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

  const rightHeader = avatarOnly ? (
    <Link
      to="/mentor/profil"
      aria-label="Profil mentor"
      className="block shrink-0 rounded-full shadow-sm"
    >
      <MentorAvatar mentor={mentor} size="w-9 h-9 border-2" />
    </Link>
  ) : (
    <MentorProfileCard mentor={mentor} />
  );

  return (
    <div className="min-h-screen w-full bg-slate-100 font-poppins text-slate-800">
      {toastEl}

      {isSidebarOpen && (
        <div
          className="fixed inset-0 bg-slate-900/40 z-30 lg:hidden backdrop-blur-sm"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      <MentorSidebar
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
        menu={menu}
        bottom={bottom}
      />

      <div className="lg:pl-32 lg:pr-8">
        <main className="w-full max-w-6xl mx-auto p-4 sm:py-6 lg:px-0 lg:py-8 space-y-5 sm:space-y-6 pb-16">
          <header className="space-y-3 sm:space-y-0 sm:flex sm:items-center sm:justify-between sm:gap-4">
            <div className="flex items-center justify-between sm:justify-start gap-3 min-w-0 flex-1">
              <div className="flex items-center gap-3 min-w-0">
                <button
                  onClick={() => setIsSidebarOpen((v) => !v)}
                  aria-label="Buka menu"
                  className="p-2 text-slate-700 hover:text-emerald-700 lg:hidden rounded-xl bg-white shadow-sm border border-slate-200 cursor-pointer transition-all active:scale-95 shrink-0"
                >
                  {isSidebarOpen ? (
                    <X className="w-6 h-6" />
                  ) : (
                    <Menu className="w-6 h-6" />
                  )}
                </button>
                <div className="hidden sm:block min-w-0">
                  <h1 className="text-xl sm:text-2xl font-bold text-slate-900">
                    {title}
                  </h1>
                  {subtitle && (
                    <p className="text-xs text-slate-500 mt-1 line-clamp-2">
                      {subtitle}
                    </p>
                  )}
                </div>
              </div>

              {!hideProfile && (
                <div className="sm:hidden min-w-0">{rightHeader}</div>
              )}
            </div>

            <div className="sm:hidden min-w-0">
              <h1 className="text-xl font-bold text-slate-900">{title}</h1>
              {subtitle && (
                <p className="text-[11px] text-slate-500 mt-0.5 line-clamp-2">
                  {subtitle}
                </p>
              )}
            </div>

            {!hideProfile && (
              <div className="hidden sm:block shrink-0">{rightHeader}</div>
            )}
          </header>

          {children}
        </main>
      </div>
    </div>
  );
}
