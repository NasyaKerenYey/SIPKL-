import { useEffect, useMemo, useRef, useState } from "react";
import { Link, router, usePage } from "@inertiajs/react";
import {
  Bell,
  Briefcase,
  Building2,
  CalendarRange,
  GraduationCap,
  LayoutGrid,
  LogOut,
  Menu,
  Plus,
  Search,
  SlidersHorizontal,
  UserCheck,
  UserCircle,
  Users,
  X,
} from "lucide-react";
import { Outlet } from "../../utils/router";
import { getAdminSession, logoutAdmin } from "../../utils/adminAuth";
import { isLoggedIn, onAuthChange } from "../../utils/auth";
import {
  loadAdminState,
  onAdminDataChange,
  syncAdminFromApi,
} from "../../utils/adminData";

const MENU_ADMIN = [
  {
    icon: LayoutGrid,
    label: "Dashboard",
    path: "/admin",
    match: (u) => u === "/admin" || u === "/admin/dashboard",
  },
  {
    icon: Users,
    label: "Siswa",
    path: "/admin/akun?role=siswa",
    match: (u, full) =>
      u.startsWith("/admin/akun") && !full.includes("role=guru") && !full.includes("role=mentor"),
  },
  {
    icon: GraduationCap,
    label: "Guru",
    path: "/admin/akun?role=guru",
    match: (u, full) => u.startsWith("/admin/akun") && full.includes("role=guru"),
  },
  {
    icon: UserCheck,
    label: "Mentor",
    path: "/admin/akun?role=mentor",
    match: (u, full) => u.startsWith("/admin/akun") && full.includes("role=mentor"),
  },
  {
    icon: Building2,
    label: "Perusahaan",
    path: "/admin/perusahaan",
    match: (u) => u.startsWith("/admin/perusahaan"),
  },
  {
    icon: Briefcase,
    label: "Penempatan & Penilaian",
    path: "/admin/penempatan",
    match: (u) => u.startsWith("/admin/penempatan") || u.startsWith("/admin/monitoring"),
  },
  {
    icon: CalendarRange,
    label: "Periode",
    path: "/admin/profil",
    match: (u) => u.startsWith("/admin/profil"),
  },
];

function getInitials(name) {
  const parts = String(name || "A").trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "A";
  return parts[0][0].toUpperCase();
}

export default function AdminLayout() {
  const { url } = usePage();
  const cleanUrl = url.split("?")[0];
  const isAkunPage = cleanUrl.startsWith("/admin/akun");
  const isGuruMode = isAkunPage && url.includes("role=guru");
  const isMentorMode = isAkunPage && url.includes("role=mentor");

  const [admin, setAdmin] = useState(() => getAdminSession());
  const [buka, setBuka] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchFocused, setSearchFocused] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [adminState, setAdminState] = useState(() => loadAdminState());

  const searchInputRef = useRef(null);
  const profileRef = useRef(null);
  const notifRef = useRef(null);

  useEffect(() => {
    return onAuthChange(() => {
      if (!isLoggedIn()) {
        window.location.replace("/login");
        return;
      }
      setAdmin(getAdminSession());
    });
  }, []);

  useEffect(() => {
    syncAdminFromApi();
    return onAdminDataChange(() => setAdminState(loadAdminState()));
  }, []);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setProfileOpen(false);
      }
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const currentMeta = useMemo(() => {
    if (isMentorMode) {
      return {
        title: "Mentor Industri",
        subtitle: "Verifikasi dan kelola pembimbing lapangan dari DUDI",
        placeholder: "Cari nama mentor atau perusahaan",
      };
    }
    if (isGuruMode) {
      return {
        title: "Guru",
        subtitle: "Data guru pembimbing PKL · TA 2026/2027",
        placeholder: "Cari nama, NIP, atau bidang keahlian",
      };
    }
    if (isAkunPage) {
      return {
        title: "Siswa",
        subtitle: "Data siswa PKL · TA 2026/2027",
        placeholder: "Cari nama, NISN, atau kelas",
      };
    }
    if (cleanUrl.startsWith("/admin/perusahaan")) {
      return {
        title: "Perusahaan (DUDI)",
        subtitle: "Mitra industri, jadwal kerja, dan geofencing GPS",
        placeholder: "Cari nama DUDI atau alamat",
      };
    }
    if (cleanUrl.startsWith("/admin/penempatan") || cleanUrl.startsWith("/admin/monitoring")) {
      return {
        title: "Penempatan & Penilaian",
        subtitle: "Ploting siswa PKL, surat masuk, mutasi DUDI, dan nilai",
        placeholder: "Cari siswa, DUDI, atau pembimbing",
      };
    }
    if (cleanUrl.startsWith("/admin/profil")) {
      return {
        title: "Periode & Profil",
        subtitle: "Pengaturan periode PKL aktif dan akun administrator",
        placeholder: "Cari siswa, NIS, atau DUDI",
      };
    }
    return {
      title: "Dashboard",
      subtitle: "Ringkasan program PKL · TA 2026/2027",
      placeholder: "Cari siswa, NIS, atau DUDI",
    };
  }, [cleanUrl, isAkunPage, isGuruMode, isMentorMode]);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return (adminState.users || [])
      .filter(
        (u) =>
          String(u.name || "").toLowerCase().includes(q) ||
          String(u.email || "").toLowerCase().includes(q) ||
          String(u.nisn || "").toLowerCase().includes(q) ||
          String(u.kelas || "").toLowerCase().includes(q)
      )
      .slice(0, 6);
  }, [searchQuery, adminState.users]);

  const warnings = adminState.peringatanDini || [];

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const q = searchQuery.trim();
    setSearchFocused(false);
    const roleParam = isMentorMode ? "mentor" : isGuruMode ? "guru" : "siswa";
    const base = `/admin/akun?role=${roleParam}`;
    router.visit(q ? `${base}&q=${encodeURIComponent(q)}` : base);
  };

  const keluar = async () => {
    setBuka(false);
    setProfileOpen(false);
    await logoutAdmin();
    router.visit("/login", { replace: true });
  };

  return (
    <div className="min-h-screen bg-[#F6F7F5] text-[#111827] antialiased">
      {/* Sidebar Dark Forest Green */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-60 flex-col justify-between bg-[#0D3B22] px-3.5 py-5 text-white transition-transform duration-300 ${
          buka ? "translate-x-0" : "-translate-x-full xl:translate-x-0"
        }`}
      >
        <div>
          <div className="flex items-center justify-between px-2.5 pb-6">
            <Link
              href="/admin"
              onClick={() => setBuka(false)}
              className="inline-flex items-center gap-1.5 text-lg font-extrabold tracking-tight text-white"
            >
              <span>SIPKL</span>
              <span className="h-2 w-2 rounded-full bg-[#F5E000]" />
            </Link>
            <button
              type="button"
              onClick={() => setBuka(false)}
              className="rounded-lg p-1 text-white/70 hover:bg-white/10 xl:hidden"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <p className="px-3 text-[10px] font-bold uppercase tracking-widest text-white/40">
            MENU
          </p>

          <nav className="mt-2.5 flex flex-col gap-1">
            {MENU_ADMIN.map(({ icon: Icon, label, path, match }) => {
              const aktif = match(cleanUrl, url);
              return (
                <Link
                  key={label}
                  href={path}
                  onClick={() => setBuka(false)}
                  className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] font-medium transition-all ${
                    aktif
                      ? "bg-white/12 font-semibold text-white shadow-2xs"
                      : "text-white/70 hover:bg-white/8 hover:text-white"
                  }`}
                >
                  <Icon className={`h-4 w-4 shrink-0 ${aktif ? "text-white" : "text-white/60"}`} />
                  <span>{label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Bottom Profile & Logout */}
        <div className="space-y-2 border-t border-white/10 pt-3.5">
          <Link
            href="/admin/profil"
            onClick={() => setBuka(false)}
            className="flex items-center gap-2.5 rounded-xl bg-white/8 px-3 py-2.5 transition hover:bg-white/12"
          >
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#F5E000] text-xs font-extrabold text-[#111827]">
              {getInitials(admin?.name)}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-bold text-white">
                {admin?.name || "Admin Pokja"}
              </p>
              <p className="truncate text-[10px] text-white/60">Administrator</p>
            </div>
          </Link>

          <button
            type="button"
            onClick={keluar}
            className="flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-white/70 transition hover:bg-white/8 hover:text-white"
          >
            <LogOut className="h-4 w-4 shrink-0" />
            <span>Keluar</span>
          </button>
        </div>
      </aside>

      {buka && (
        <div
          className="fixed inset-0 z-30 bg-black/40 xl:hidden"
          onClick={() => setBuka(false)}
        />
      )}

      {/* Main Wrapper */}
      <div className="xl:pl-60">
        {/* Topbar */}
        <header className="sticky top-0 z-20 border-b border-gray-200/80 bg-white/95 px-4 py-3 backdrop-blur-xs sm:px-6 xl:px-8 xl:py-3.5">
          <div className="mx-auto flex w-full max-w-[1680px] items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setBuka(true)}
                aria-label="Buka menu"
                className="rounded-lg border border-gray-200 bg-white p-2 text-gray-700 hover:bg-gray-50 xl:hidden"
              >
                <Menu className="h-4 w-4" />
              </button>

              <Link
                href="/admin"
                className="inline-flex items-center gap-1.5 text-base font-extrabold tracking-tight text-[#111827] xl:hidden"
              >
                <span>SIPKL</span>
                <span className="h-1.5 w-1.5 rounded-full bg-[#F5E000]" />
              </Link>

              <div className="hidden xl:block">
                <h1 className="text-xl font-extrabold tracking-tight text-[#111827]">
                  {currentMeta.title}
                </h1>
                <p className="text-xs text-gray-500">{currentMeta.subtitle}</p>
              </div>
            </div>

            <div className="flex items-center gap-2.5 sm:gap-3">
              {/* Desktop Search */}
              <div className="relative hidden xl:block">
                <form onSubmit={handleSearchSubmit} className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-gray-400" />
                  <input
                    ref={searchInputRef}
                    type="text"
                    value={searchQuery}
                    onFocus={() => setSearchFocused(true)}
                    onBlur={() => setTimeout(() => setSearchFocused(false), 180)}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={currentMeta.placeholder}
                    className="w-80 rounded-xl border border-gray-200/90 bg-[#F6F7F5] py-2 pl-9 pr-4 text-xs text-gray-700 placeholder:text-gray-400 focus:border-[#1B5E3A] focus:bg-white focus:outline-none"
                  />
                </form>

                {searchFocused && searchQuery.trim() !== "" && (
                  <div className="absolute right-0 mt-2 w-80 rounded-2xl border border-gray-200 bg-white p-2 shadow-lg">
                    {searchResults.length === 0 ? (
                      <p className="px-3 py-4 text-center text-xs text-gray-400">
                        Tidak ada hasil untuk "{searchQuery}"
                      </p>
                    ) : (
                      searchResults.map((u) => (
                        <Link
                          key={u.id}
                          href={`/admin/akun?role=${u.role}&q=${encodeURIComponent(u.email || u.name)}`}
                          className="flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-xs hover:bg-gray-50"
                        >
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-gray-900">{u.name}</p>
                            <p className="truncate text-[11px] text-gray-500">{u.nisn || u.email}</p>
                          </div>
                          <span className="rounded-full bg-[#1B5E3A]/10 px-2 py-0.5 text-[10px] font-bold uppercase text-[#1B5E3A]">
                            {u.role}
                          </span>
                        </Link>
                      ))
                    )}
                  </div>
                )}
              </div>

              {/* Notifikasi */}
              <div className="relative" ref={notifRef}>
                <button
                  type="button"
                  onClick={() => setNotifOpen((prev) => !prev)}
                  aria-label="Notifikasi"
                  className="relative flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-gray-200 bg-white text-gray-600 transition hover:bg-gray-50"
                >
                  <Bell className="h-4 w-4" />
                  <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-amber-500" />
                </button>

                {notifOpen && (
                  <div className="absolute right-0 mt-2 w-80 rounded-2xl border border-gray-200 bg-white p-3.5 shadow-lg">
                    <div className="flex items-center justify-between border-b border-gray-100 pb-2">
                      <p className="text-xs font-bold text-gray-900">
                        Notifikasi ({warnings.length || 3})
                      </p>
                      <button
                        type="button"
                        onClick={() => setNotifOpen(false)}
                        className="text-[11px] text-gray-400 hover:text-gray-600"
                      >
                        Tutup
                      </button>
                    </div>
                    <div className="mt-2.5 space-y-2">
                      {(warnings.length > 0
                        ? warnings
                        : [
                            { id: "1", judul: "2 akun pakai password sementara", deskripsi: "Verifikasi login siswa", tautan: "/admin/akun?role=siswa" },
                            { id: "2", judul: "3 jurnal menunggu > 3 hari", deskripsi: "Perlu tanda tangan pembimbing", tautan: "/admin/monitoring" },
                          ]
                      ).map((w) => (
                        <Link
                          key={w.id}
                          href={w.tautan}
                          onClick={() => setNotifOpen(false)}
                          className="block rounded-xl bg-gray-50 p-2.5 text-xs hover:bg-[#1B5E3A]/5"
                        >
                          <p className="font-bold text-gray-900">{w.judul}</p>
                          <p className="mt-0.5 text-[11px] text-gray-500">{w.deskripsi}</p>
                        </Link>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Circular Profile Icon + Dropdown */}
              <div className="relative" ref={profileRef}>
                <button
                  type="button"
                  onClick={() => setProfileOpen((prev) => !prev)}
                  aria-label="Menu profil"
                  className="flex h-9 w-9 cursor-pointer items-center justify-center overflow-hidden rounded-full bg-[#0D3B22] text-xs font-extrabold text-[#F5E000] ring-2 ring-transparent transition hover:ring-[#1B5E3A]/30"
                >
                  {admin?.foto ? (
                    <img
                      src={admin.foto}
                      alt={admin?.name || "Admin"}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    getInitials(admin?.name)
                  )}
                </button>

                {profileOpen && (
                  <div className="absolute right-0 mt-2 w-48 rounded-2xl border border-gray-200 bg-white p-1.5 shadow-lg">
                    <div className="border-b border-gray-100 px-3 py-2">
                      <p className="truncate text-xs font-bold text-[#111827]">
                        {admin?.name || "Admin Pokja"}
                      </p>
                      <p className="truncate text-[11px] text-gray-500">Administrator</p>
                    </div>

                    <Link
                      href="/admin/profil"
                      onClick={() => setProfileOpen(false)}
                      className="mt-1 flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-gray-700 hover:bg-gray-50"
                    >
                      <UserCircle className="h-4 w-4 text-gray-400" />
                      <span>Profil</span>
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

        {/* Mobile & Tablet Sub-Header (Halaman non-Akun) */}
        {!isAkunPage && (
          <div className="mx-auto w-full max-w-[1680px] px-4 pt-5 sm:px-6 xl:hidden">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h1 className="text-xl font-extrabold tracking-tight text-[#111827] sm:text-2xl">
                  {currentMeta.title}
                </h1>
                <p className="text-xs text-gray-500">{currentMeta.subtitle}</p>
              </div>

              <Link
                href="/admin/penempatan"
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#1B5E3A] px-3 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-[#154A2E] sm:px-4"
              >
                <Plus className="h-4 w-4" />
                <span className="hidden md:inline">Penempatan</span>
              </Link>
            </div>

            <form onSubmit={handleSearchSubmit} className="mt-4 flex items-center gap-2.5">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={currentMeta.placeholder}
                  className="w-full rounded-xl border border-gray-200/90 bg-white py-2.5 pl-10 pr-4 text-xs text-gray-700 placeholder:text-gray-400 focus:border-[#1B5E3A] focus:outline-none"
                />
              </div>
              <button
                type="submit"
                aria-label="Filter pencarian"
                className="hidden h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-gray-200 bg-white text-gray-600 hover:bg-gray-50 md:flex"
              >
                <SlidersHorizontal className="h-4 w-4" />
              </button>
            </form>
          </div>
        )}

        {/* Main Content */}
        <main className="px-4 py-5 sm:px-6 sm:py-6 xl:px-8">
          <div className="mx-auto w-full max-w-[1680px]">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
