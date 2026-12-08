import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, router, usePage } from "@inertiajs/react";
import {
  Bell,
  BookOpen,
  CalendarClock,
  ClipboardCheck,
  Info,
  LayoutGrid,
  LogOut,
  Menu,
  Search,
  UserCircle,
  X,
} from "lucide-react";
import { Outlet } from "../../utils/router";
import { clearSession } from "../../utils/auth";
import { api } from "../../utils/api";
import useProfile from "../../hooks/useProfile";
import PeriodFloatingAlert from "../ui/PeriodFloatingAlert";
import useJurnalStats from "../../hooks/useJurnalStats";

const MENU_SISWA = [
  {
    icon: LayoutGrid,
    label: "Beranda",
    path: "/dashboard",
    match: (u) => u === "/dashboard" || u === "/",
  },
  {
    icon: BookOpen,
    label: "Jurnal",
    path: "/jurnal",
    match: (u) => u.startsWith("/jurnal"),
  },
  {
    icon: ClipboardCheck,
    label: "Penilaian",
    path: "/nilai",
    match: (u) => u.startsWith("/nilai"),
  },
  {
    icon: Info,
    label: "Info",
    path: "/info",
    match: (u) => u.startsWith("/info"),
  },
  {
    icon: CalendarClock,
    label: "Absensi",
    path: "/absensi",
    badge: "Soon",
    match: (u) => u.startsWith("/absensi"),
  },
];

const MOBILE_TABS = [
  {
    icon: LayoutGrid,
    label: "Beranda",
    path: "/dashboard",
    match: (u) => u === "/dashboard" || u === "/",
  },
  {
    icon: BookOpen,
    label: "Jurnal",
    path: "/jurnal",
    match: (u) => u.startsWith("/jurnal"),
  },
  {
    icon: ClipboardCheck,
    label: "Penilaian",
    path: "/nilai",
    match: (u) => u.startsWith("/nilai"),
  },
  {
    icon: Info,
    label: "Info",
    path: "/info",
    match: (u) => u.startsWith("/info"),
  },
];

function getInitials(name) {
  const parts = String(name || "S").trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "S";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

function formatTodayHeader() {
  return new Date().toLocaleDateString("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export default function StudentLayout({ children }) {
  const { url } = usePage();
  const pathname = url.split("?")[0];
  const [buka, setBuka] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [profileOpen, setProfileOpen] = useState(false);
  const profileRef = useRef(null);

  const { profile } = useProfile();
  const jurnal = useJurnalStats();

  const isSunday = new Date().getDay() === 0;
  const belumJurnal = !isSunday && !jurnal.filledToday;
  const adaNotif = belumJurnal;

  const [toast, setToast] = useState({ show: false, message: "" });
  const timerRef = useRef(null);
  useEffect(() => () => clearTimeout(timerRef.current), []);

  useEffect(() => {
    const handleOutside = (e) => {
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setProfileOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const handleBell = useCallback(() => {
    clearTimeout(timerRef.current);
    setToast({
      show: true,
      message: belumJurnal
        ? "Jurnal harian hari ini belum diisi. Yuk catat kegiatanmu!"
        : "Jurnal hari ini sudah tercatat. Tidak ada notifikasi baru.",
    });
    timerRef.current = setTimeout(() => {
      setToast((t) => ({ ...t, show: false }));
    }, 3000);
  }, [belumJurnal]);

  const keluar = async () => {
    setBuka(false);
    setProfileOpen(false);
    await api("/api/v1/logout", { method: "POST" });
    clearSession();
    router.visit("/login", { replace: true });
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const q = searchQuery.trim();
    router.visit(q ? `/jurnal?q=${encodeURIComponent(q)}` : "/jurnal");
  };

  const nama = profile?.name || "Peserta PKL";
  const namaDepan = nama.trim().split(/\s+/)[0] || "Siswa";
  const kelasInfo = [profile?.kelas, profile?.jurusan].filter(Boolean).join(" · ") || "Siswa PKL";
  const perusahaan = profile?.penempatan?.perusahaan || null;
  const inisial = getInitials(nama);
  const isDashboard = pathname === "/dashboard" || pathname === "/";

  const headerMeta = useMemo(() => {
    if (isDashboard) {
      return {
        title: `Selamat datang, ${namaDepan}`,
        subtitle: perusahaan
          ? `${formatTodayHeader()} · PKL di ${perusahaan}`
          : `${formatTodayHeader()} · Praktik Kerja Lapangan`,
      };
    }
    if (pathname.startsWith("/jurnal")) {
      return {
        title: "Jurnal Kegiatan",
        subtitle: "Catatan aktivitas harian dan proyek selama PKL",
      };
    }
    if (pathname.startsWith("/nilai")) {
      return {
        title: "Penilaian PKL",
        subtitle: "Rekap evaluasi pembimbing industri dan sekolah",
      };
    }
    if (pathname.startsWith("/info")) {
      return {
        title: "Informasi PKL",
        subtitle: "Detail penempatan DUDI, jadwal kerja, dan panduan",
      };
    }
    if (pathname.startsWith("/absensi")) {
      return {
        title: "Absensi PKL",
        subtitle: "Fitur kehadiran sedang dalam tahap pengembangan",
      };
    }
    if (pathname.startsWith("/profile")) {
      return {
        title: "Profil Siswa",
        subtitle: "Informasi akun peserta PKL dan pengaturan keamanan",
      };
    }
    return {
      title: "SIPKL Siswa",
      subtitle: formatTodayHeader(),
    };
  }, [isDashboard, namaDepan, perusahaan, pathname]);

  return (
    <div className="min-h-screen bg-[#F6F7F5] text-[#111827] antialiased print:bg-white">
      {/* Toast Notifikasi */}
      <div
        role="status"
        aria-live="polite"
        className={`fixed top-16 lg:top-4 right-4 left-4 sm:left-auto z-[70] transition-all duration-300 print:hidden ${
          toast.show
            ? "opacity-100 translate-y-0"
            : "opacity-0 -translate-y-4 pointer-events-none"
        }`}
      >
        <div className="bg-slate-900 text-white px-4 py-3 rounded-2xl shadow-xl flex items-center gap-3 sm:w-fit sm:ml-auto">
          <Bell className="w-4 h-4 text-emerald-400 shrink-0" />
          <span className="text-xs font-medium">{toast.message}</span>
        </div>
      </div>

      {/* Sidebar Dark Forest Green */}
      <aside
        aria-label="Sidebar Navigasi Siswa"
        className={`fixed inset-y-0 left-0 z-40 flex w-60 flex-col justify-between bg-[#0D3B22] px-3.5 py-5 text-white transition-transform duration-300 print:hidden ${
          buka ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        }`}
      >
        <div>
          <div className="flex items-start justify-between px-2.5 pb-6">
            <Link
              href="/dashboard"
              onClick={() => setBuka(false)}
              className="block"
            >
              <div className="inline-flex items-center gap-1.5 text-xl font-extrabold tracking-tight text-white">
                <span>SIPKL</span>
                <span className="h-2 w-2 rounded-full bg-[#F5E000]" />
              </div>
              <p className="mt-0.5 text-xs font-medium text-emerald-300/80">
                Siswa PKL
              </p>
            </Link>
            <button
              type="button"
              onClick={() => setBuka(false)}
              aria-label="Tutup menu"
              className="rounded-lg p-1 text-white/70 hover:bg-white/10 lg:hidden cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <p className="px-3 text-[11px] font-bold uppercase tracking-wider text-emerald-300/55">
            MENU
          </p>

          <nav className="mt-2.5 flex flex-col gap-1.5">
            {MENU_SISWA.map(({ icon: Icon, label, path, badge, match }) => {
              const aktif = match(pathname);
              return (
                <Link
                  key={label}
                  href={path}
                  onClick={() => setBuka(false)}
                  className={`flex items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 text-sm transition-all ${
                    aktif
                      ? "bg-[#235D3A] font-semibold text-white shadow-2xs"
                      : "font-medium text-emerald-100/80 hover:bg-white/10 hover:text-white"
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-3">
                    <Icon
                      className={`h-[18px] w-[18px] shrink-0 ${
                        aktif ? "text-[#F5E000]" : "text-emerald-200/75"
                      }`}
                    />
                    <span className="truncate">{label}</span>
                  </span>
                  {badge && (
                    <span className="rounded-full bg-[#F5E000]/20 px-2 py-0.5 text-[10px] font-bold text-[#F5E000]">
                      {badge}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>
        </div>

      </aside>

      {buka && (
        <div
          className="fixed inset-0 z-30 bg-black/40 lg:hidden"
          onClick={() => setBuka(false)}
        />
      )}

      {/* Main Content Wrapper */}
      <div className="lg:pl-60">
        {/* Topbar Sticky */}
        <header className="sticky top-0 z-20 border-b border-gray-200/80 bg-white/95 px-4 py-3 backdrop-blur-xs sm:px-6 lg:px-8 lg:py-3.5 print:hidden">
          <div className="mx-auto flex w-full max-w-[1440px] items-center justify-between gap-4">
            {/* Kiri: Hamburger + Logo Mobile/Tablet ATAU Judul Desktop */}
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setBuka(true)}
                aria-label="Buka menu"
                className="rounded-lg border border-gray-200 bg-white p-2 text-gray-700 hover:bg-gray-50 lg:hidden cursor-pointer shrink-0"
              >
                <Menu className="h-4 w-4" />
              </button>

              <Link
                href="/dashboard"
                className="inline-flex items-center gap-1.5 text-base font-extrabold tracking-tight text-[#111827] lg:hidden"
              >
                <span>SIPKL</span>
                <span className="h-1.5 w-1.5 rounded-full bg-[#F5E000]" />
              </Link>

              <div className="hidden lg:block min-w-0">
                <h1 className="text-xl font-extrabold tracking-tight text-[#111827] truncate">
                  {headerMeta.title}
                </h1>
                <p className="text-xs text-gray-500 truncate">{headerMeta.subtitle}</p>
              </div>
            </div>

            {/* Kanan: Search Jurnal (Desktop), Bell, dan Avatar Chip */}
            <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
              <form onSubmit={handleSearchSubmit} className="relative hidden lg:block">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari jurnal..."
                  className="w-64 xl:w-72 rounded-xl border border-gray-200/90 bg-[#F6F7F5] py-2 pl-9 pr-4 text-xs text-gray-700 placeholder:text-gray-400 focus:border-[#1B5E3A] focus:bg-white focus:outline-none"
                />
              </form>

              <button
                type="button"
                onClick={handleBell}
                aria-label={adaNotif ? "Notifikasi: jurnal hari ini belum diisi" : "Notifikasi"}
                className="relative flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-gray-200 bg-white text-gray-600 transition hover:bg-gray-50"
              >
                <Bell className="h-4 w-4" />
                {adaNotif && (
                  <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-amber-500" />
                )}
              </button>

              <div className="relative" ref={profileRef}>
                <button
                  type="button"
                  onClick={() => setProfileOpen((p) => !p)}
                  aria-label="Menu profil siswa"
                  className="flex cursor-pointer items-center gap-2.5 rounded-xl px-1.5 py-1 hover:bg-gray-100/80 transition-colors"
                >
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-[#E8F3EC] text-xs font-extrabold text-[#1B5E3A]">
                    {profile?.avatar ? (
                      <img src={profile.avatar} alt={nama} className="h-full w-full object-cover" />
                    ) : (
                      inisial
                    )}
                  </div>
                  <div className="hidden lg:block text-left">
                    <p className="text-xs font-bold text-[#111827] leading-tight">{nama}</p>
                    <p className="text-[11px] text-gray-500 leading-tight">{kelasInfo}</p>
                  </div>
                </button>

                {profileOpen && (
                  <div className="absolute right-0 mt-2 w-52 rounded-2xl border border-gray-200 bg-white p-1.5 shadow-lg">
                    <div className="border-b border-gray-100 px-3 py-2">
                      <p className="truncate text-xs font-bold text-[#111827]">{nama}</p>
                      <p className="truncate text-[11px] text-gray-500">{kelasInfo}</p>
                    </div>
                    <Link
                      href="/profile"
                      onClick={() => setProfileOpen(false)}
                      className="mt-1 flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-gray-700 hover:bg-gray-50"
                    >
                      <UserCircle className="h-4 w-4 text-gray-500" />
                      <span>Profil Saya</span>
                    </Link>
                    <button
                      type="button"
                      onClick={keluar}
                      className="flex w-full cursor-pointer items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-rose-600 hover:bg-rose-50"
                    >
                      <LogOut className="h-4 w-4" />
                      <span>Keluar</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </header>

        {/* Sub-header Mobile & Tablet (di halaman non-Dashboard, judul muncul di sini) */}
        {!isDashboard && (
          <div className="mx-auto w-full max-w-[1440px] px-4 pt-5 sm:px-6 lg:hidden print:hidden">
            <h1 className="text-xl font-extrabold tracking-tight text-[#111827] sm:text-2xl">
              {headerMeta.title}
            </h1>
            <p className="text-xs text-gray-500">{headerMeta.subtitle}</p>
          </div>
        )}

        {/* Area Konten Utama */}
        <main className="px-4 pb-24 pt-5 sm:px-6 sm:pt-6 lg:px-8 lg:pb-10 print:p-0">
          <div className="mx-auto w-full max-w-[1440px]">
            <PeriodFloatingAlert profileHref="/profile" />
            {children ?? <Outlet />}
          </div>
        </main>
      </div>

      {/* Bottom Tab Navigation Khusus Mobile (< 640px) */}
      <nav
        aria-label="Navigasi Bawah Mobile"
        className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-around border-t border-gray-200/90 bg-white/95 px-2 py-2 backdrop-blur-xs sm:hidden print:hidden"
      >
        {MOBILE_TABS.map(({ icon: Icon, label, path, match }) => {
          const aktif = match(pathname);
          return (
            <Link
              key={label}
              href={path}
              className={`flex flex-1 flex-col items-center justify-center gap-1 py-1 text-[11px] font-semibold transition-colors ${
                aktif ? "text-[#0D3B22]" : "text-gray-400 hover:text-gray-600"
              }`}
            >
              <Icon className={`h-5 w-5 ${aktif ? "text-[#0D3B22]" : "text-gray-400"}`} />
              <span>{label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
