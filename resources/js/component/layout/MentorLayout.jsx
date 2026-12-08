import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "../../utils/router";
import {
  BarChart3,
  Bell,
  FileText,
  Flag,
  House,
  LogOut,
  Menu,
  Search,
  User,
  Users,
} from "lucide-react";
import { clearSession, isLoggedIn, onAuthChange } from "../../utils/auth";
import { getCurrentMentor } from "../../utils/mentorAuth";
import { countJurnalMenunggu } from "../../utils/mentorData";
import MentorSidebar from "./MentorSidebar";
import PeriodFloatingAlert from "../ui/PeriodFloatingAlert";

const inisial = (nama) => {
  const parts = String(nama || "Mentor")
    .trim()
    .split(/\s+/)
    .filter((k) => k && !/\.$|^(Ibu|Bpk)$/.test(k));
  if (parts.length === 0) return "MT";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
};

function MentorProfileCard({ mentor }) {
  const namaPerusahaan =
    typeof mentor?.perusahaan === "string"
      ? mentor.perusahaan
      : mentor?.perusahaan?.nama || "Pembimbing Industri";

  return (
    <Link
      to="/mentor/profil"
      className="flex items-center gap-2.5 rounded-xl border border-slate-200/80 bg-white px-2.5 py-1.5 transition hover:border-emerald-300 hover:bg-slate-50"
    >
      <div className="flex h-7 w-7 shrink-0 items-center justify-center overflow-hidden rounded-full bg-emerald-800 text-xs font-bold text-white">
        {mentor?.foto ? (
          <img src={mentor.foto} alt={mentor?.nama || "Mentor"} className="h-full w-full object-cover" />
        ) : (
          inisial(mentor?.nama)
        )}
      </div>
      <div className="hidden text-left sm:block">
        <p className="text-xs font-bold leading-tight text-slate-900">
          {mentor?.nama || "Mentor Industri"}
        </p>
        <p className="text-[10px] font-medium text-slate-500">
          {namaPerusahaan}
        </p>
      </div>
    </Link>
  );
}

export default function MentorLayout({
  title,
  subtitle,
  toastEl,
  avatarOnly = false,
  hideProfile = false,
  hideSearch = false,
  searchValue,
  onSearchChange,
  children,
}) {
  const navigate = useNavigate();
  const location = useLocation();
  const cleanUrl = String(location?.pathname || "").split("?")[0];
  const isProfilPage =
    cleanUrl === "/mentor/profil" || cleanUrl.startsWith("/mentor/profil/");

  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [internalSearch, setInternalSearch] = useState("");
  const [notifOpen, setNotifOpen] = useState(false);
  const [, setSyncTick] = useState(0);
  useEffect(() => {
    const onSync = () => setSyncTick((t) => t + 1);
    window.addEventListener("mentor-data-changed", onSync);
    return () => window.removeEventListener("mentor-data-changed", onSync);
  }, []);
  const searchInputRef = useRef(null);
  const [, setAuthTick] = useState(0);
  useEffect(() => onAuthChange(() => {
    if (!isLoggedIn()) {
      window.location.replace("/login");
      return;
    }
    setAuthTick((t) => t + 1);
  }), []);
  const mentor = getCurrentMentor();
  const pending = mentor ? countJurnalMenunggu(mentor.id) : 0;

  const query = searchValue !== undefined ? searchValue : internalSearch;
  const handleSearchInput = (val) => {
    if (onSearchChange) onSearchChange(val);
    else setInternalSearch(val);
  };

  useEffect(() => {
    const onKeyDown = (e) => {
      if (
        e.key === "/" &&
        !e.ctrlKey &&
        !e.metaKey &&
        !e.altKey &&
        !/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName || "")
      ) {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const logout = () => {
    setIsSidebarOpen(false);
    clearSession();
    navigate("/login", { replace: true });
  };

  const menu = [
    { icon: House, label: "Beranda", path: "/mentor/dashboard" },
    { icon: Users, label: "Siswa", path: "/mentor", end: true },
    { icon: FileText, label: "Jurnal", path: "/mentor/jurnal", badge: pending },
    { icon: BarChart3, label: "Nilai", path: "/mentor/nilai" },
    { icon: Flag, label: "Lapor", path: "/mentor/lapor" },
    { icon: User, label: "Profil", path: "/mentor/profil" },
  ];
  const bottom = [{ icon: LogOut, label: "Keluar", onClick: logout }];

  const showSearch = !hideSearch && !isProfilPage;
  const showProfile = !hideProfile && !isProfilPage;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800">
      {toastEl}

      <MentorSidebar
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
        menu={menu}
        bottom={bottom}
        mentor={mentor}
      />

      {isSidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/40 lg:hidden"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 border-b border-slate-200/80 bg-white/95 px-4 py-3.5 backdrop-blur-xs sm:px-8">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-4">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                onClick={() => setIsSidebarOpen(true)}
                aria-label="Buka menu"
                className="shrink-0 rounded-xl border border-slate-200 bg-slate-50 p-2 text-slate-700 hover:bg-slate-100 lg:hidden"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div className="min-w-0">
                <h1 className="truncate text-lg font-extrabold tracking-tight text-slate-900 sm:text-xl">
                  {title}
                </h1>
                {subtitle && (
                  <p className="hidden truncate text-xs text-slate-500 sm:block">
                    {subtitle}
                  </p>
                )}
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2.5 sm:gap-3">
              {showSearch && (
                <div className="relative hidden md:block">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    ref={searchInputRef}
                    type="text"
                    value={query}
                    onChange={(e) => handleSearchInput(e.target.value)}
                    placeholder="Cari siswa atau jurnal"
                    aria-label="Cari siswa atau jurnal"
                    className="w-64 rounded-xl border border-slate-200 bg-slate-50/70 py-2 pl-9 pr-8 text-xs text-slate-700 placeholder:text-slate-400 focus:border-emerald-400 focus:bg-white focus:outline-none xl:w-72"
                  />
                  <kbd className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 rounded border border-slate-200 bg-white px-1.5 py-0.5 text-[10px] font-semibold text-slate-400">
                    /
                  </kbd>
                </div>
              )}

              <div className="relative">
                <button
                  type="button"
                  onClick={() => setNotifOpen((prev) => !prev)}
                  aria-label="Notifikasi validasi jurnal"
                  className="relative flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:border-emerald-300 hover:bg-slate-50"
                >
                  <Bell className="h-4 w-4" />
                  {pending > 0 && (
                    <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-amber-500 ring-2 ring-white" />
                  )}
                </button>

                {notifOpen && (
                  <div className="absolute right-0 mt-2 w-80 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-lg">
                    <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                      <p className="text-xs font-bold text-slate-900">
                        Validasi Jurnal ({pending})
                      </p>
                      <button
                        type="button"
                        onClick={() => setNotifOpen(false)}
                        className="text-[11px] font-semibold text-slate-400 hover:text-slate-600"
                      >
                        Tutup
                      </button>
                    </div>
                    <div className="mt-2.5">
                      {pending === 0 ? (
                        <p className="py-3 text-center text-xs text-slate-400">
                          Semua jurnal siswa sudah divalidasi.
                        </p>
                      ) : (
                        <Link
                          to="/mentor/jurnal"
                          onClick={() => setNotifOpen(false)}
                          className="block rounded-xl border border-slate-100 bg-slate-50/70 p-2.5 text-xs transition hover:border-emerald-200 hover:bg-emerald-50/40"
                        >
                          <p className="font-bold text-slate-900">
                            {pending} jurnal menunggu persetujuan
                          </p>
                          <p className="mt-0.5 text-[11px] text-slate-500">
                            Klik untuk membuka halaman validasi jurnal siswa.
                          </p>
                        </Link>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {showProfile &&
                (avatarOnly ? (
                  <Link
                    to="/mentor/profil"
                    aria-label="Profil mentor"
                    className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-50 text-xs font-bold text-emerald-700"
                  >
                    {inisial(mentor?.nama)}
                  </Link>
                ) : (
                  <MentorProfileCard mentor={mentor} />
                ))}
            </div>
          </div>
        </header>

        <main className="px-4 py-6 sm:px-8 sm:py-7">
          <div className="mx-auto max-w-6xl space-y-5 sm:space-y-6">
            <PeriodFloatingAlert profileHref="/mentor/profil" />
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
