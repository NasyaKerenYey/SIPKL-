import { useEffect, useMemo, useRef, useState } from "react";
import { Link, router, usePage } from "@inertiajs/react";
import {
  Bell,
  Building2,
  ClipboardCheck,
  GitBranch,
  House,
  LogOut,
  Menu,
  Search,
  ShieldCheck,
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
import Logo from "../../assets/logo smkn2 hd.png";

const MENU_ADMIN = [
  { icon: House, label: "Dashboard", path: "/admin" },
  { icon: Users, label: "Akun", path: "/admin/akun" },
  { icon: Building2, label: "Perusahaan (DUDI)", path: "/admin/perusahaan" },
  { icon: GitBranch, label: "Penempatan", path: "/admin/penempatan" },
  { icon: ClipboardCheck, label: "Penilaian", path: "/admin/monitoring" },
  { icon: UserCircle, label: "Profil", path: "/admin/profil" },
];

const PAGE_META = [
  {
    match: (p) => p === "/admin" || p === "/admin/dashboard",
    title: "Dashboard",
    subtitle: "Pusat kendali PKL sekolah",
  },
  {
    match: (p) => p.startsWith("/admin/akun"),
    title: "Akun Pengguna",
    subtitle: "Manajemen akun siswa, guru pembimbing, dan mentor industri",
  },
  {
    match: (p) => p.startsWith("/admin/perusahaan"),
    title: "Perusahaan (DUDI)",
    subtitle: "Mitra industri, jadwal kerja, dan geofencing GPS",
  },
  {
    match: (p) => p.startsWith("/admin/penempatan"),
    title: "Penempatan",
    subtitle: "Ploting siswa PKL, mutasi DUDI, dan arsip historis",
  },
  {
    match: (p) => p.startsWith("/admin/monitoring"),
    title: "Penilaian & Monitoring",
    subtitle: "Pemantauan nilai akhir dan finalisasi darurat",
  },
  {
    match: (p) => p.startsWith("/admin/profil"),
    title: "Profil Admin",
    subtitle: "Pengaturan akun Pokja PKL dan tahun ajaran aktif",
  },
];

function getInitials(name) {
  const parts = String(name || "Admin")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return "A";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

export default function AdminLayout() {
  const { url } = usePage();
  const cleanUrl = url.split("?")[0];
  const isProfilPage = cleanUrl === "/admin/profil" || cleanUrl.startsWith("/admin/profil/");
  const [admin, setAdmin] = useState(() => getAdminSession());
  useEffect(() => onAuthChange(() => {
    if (!isLoggedIn()) {
      window.location.replace("/login");
      return;
    }
    setAdmin(getAdminSession());
  }), []);
  const [buka, setBuka] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchFocused, setSearchFocused] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [adminState, setAdminState] = useState(() => loadAdminState());
  const searchInputRef = useRef(null);

  const menu = useMemo(() => MENU_ADMIN, []);

  const currentMeta = useMemo(() => {
    return (
      PAGE_META.find((item) => item.match(cleanUrl)) || {
        title: "Dashboard",
        subtitle: "Pusat kendali PKL sekolah",
      }
    );
  }, [cleanUrl]);

  useEffect(() => {
    syncAdminFromApi();
    return onAdminDataChange(() => setAdminState(loadAdminState()));
  }, []);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (
        e.key === "/" &&
        !["INPUT", "TEXTAREA", "SELECT"].includes(
          document.activeElement?.tagName || ""
        )
      ) {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return (adminState.users || [])
      .filter(
        (u) =>
          String(u.name || "").toLowerCase().includes(q) ||
          String(u.email || "").toLowerCase().includes(q) ||
          String(u.nisn || "").toLowerCase().includes(q) ||
          String(u.nip || "").toLowerCase().includes(q)
      )
      .slice(0, 6);
  }, [searchQuery, adminState.users]);

  const warnings = adminState.peringatanDini || [];

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const q = searchQuery.trim();
    setSearchFocused(false);
    router.visit(q ? `/admin/akun?q=${encodeURIComponent(q)}` : "/admin/akun");
  };

  const keluar = async () => {
    setBuka(false);
    await logoutAdmin();
    router.visit("/login", { replace: true });
  };

  const roleLabelMap = {
    siswa: "Siswa PKL",
    guru: "Guru Pembimbing",
    mentor: "Mentor Industri",
    admin: "Administrator",
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800">
      {/* Sidebar Desktop (256px) & Drawer Mobile */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col justify-between border-r border-slate-200/80 bg-white px-4 py-5 transition-transform duration-300 ${
          buka ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        }`}
      >
        <div>
          {/* Brand Logo */}
          <div className="flex items-center justify-between px-2 pb-5">
            <Link
              href="/admin"
              onClick={() => setBuka(false)}
              className="flex items-center gap-3"
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-emerald-200/80 bg-emerald-50/80 p-1.5">
                <img
                  src={Logo}
                  alt="Logo SMKN 2 Pekanbaru"
                  className="h-full w-full object-contain"
                />
              </div>
              <div>
                <p className="text-base font-extrabold tracking-tight text-slate-900">
                  SIPKL
                </p>
                <p className="text-[11px] font-medium text-slate-500">
                  Pokja PKL Sekolah
                </p>
              </div>
            </Link>

            <button
              type="button"
              onClick={() => setBuka(false)}
              aria-label="Tutup menu"
              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 lg:hidden"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <p className="mt-2 px-3 text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Menu
          </p>

          {/* Navigasi Utama */}
          <nav className="mt-2 flex flex-col gap-1">
            {menu.map(({ icon: Icon, label, path }) => {
              const aktif =
                path === "/admin"
                  ? cleanUrl === "/admin" || cleanUrl === "/admin/dashboard"
                  : cleanUrl === path || cleanUrl.startsWith(`${path}/`);
              return (
                <Link
                  key={path}
                  href={path}
                  onClick={() => setBuka(false)}
                  className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-[13px] font-semibold transition-all ${
                    aktif
                      ? "bg-emerald-50 text-emerald-800 shadow-2xs ring-1 ring-emerald-200/80"
                      : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                  }`}
                >
                  <Icon
                    className={`h-4 w-4 shrink-0 ${
                      aktif ? "text-emerald-700" : "text-slate-400"
                    }`}
                  />
                  <span>{label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Profil Admin & Tombol Keluar di Bawah Sidebar */}
        <div className="space-y-2 border-t border-slate-100 pt-4">
          <Link
            href="/admin/profil"
            onClick={() => setBuka(false)}
            className="flex items-center gap-3 rounded-2xl border border-slate-200/80 bg-slate-50/80 p-3 transition hover:border-emerald-200 hover:bg-emerald-50/40"
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-emerald-700 text-xs font-bold text-white">
              {admin?.foto ? <img src={admin.foto} alt={admin?.name || "Admin"} className="h-full w-full object-cover" /> : getInitials(admin?.name)}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-bold text-slate-900">
                {admin?.name || "Admin Pokja PKL"}
              </p>
              <p className="truncate text-[11px] text-slate-500">
                Administrator
              </p>
            </div>
          </Link>

          <button
            type="button"
            onClick={keluar}
            className="flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-3.5 py-2 text-xs font-semibold text-slate-600 transition hover:bg-rose-50 hover:text-rose-600"
          >
            <LogOut className="h-4 w-4 shrink-0" />
            <span>Keluar</span>
          </button>
        </div>
      </aside>

      {/* Overlay Solid Mobile */}
      {buka && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/40 lg:hidden"
          onClick={() => setBuka(false)}
        />
      )}

      {/* Area Konten Utama */}
      <div className="lg:pl-64">
        {/* Topbar Desktop & Mobile */}
        <header className="sticky top-0 z-20 border-b border-slate-200/80 bg-white/95 px-4 py-3.5 backdrop-blur-xs sm:px-8">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-4">
            {/* Kiri: Hamburger Mobile + Judul Halaman */}
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setBuka(true)}
                aria-label="Buka menu"
                className="rounded-xl border border-slate-200 bg-slate-50 p-2 text-slate-700 hover:bg-slate-100 lg:hidden"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div>
                <h1 className="text-lg font-extrabold tracking-tight text-slate-900 sm:text-xl">
                  {currentMeta.title}
                </h1>
                <p className="hidden text-xs text-slate-500 sm:block">
                  {currentMeta.subtitle}
                </p>
              </div>
            </div>

            {/* Kanan: Pencarian Cepat, Notifikasi, Profil */}
            <div className="flex items-center gap-2.5 sm:gap-3">
              {/* Search Bar */}
              {!isProfilPage && (
              <div className="relative hidden md:block">
                <form onSubmit={handleSearchSubmit} className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    ref={searchInputRef}
                    type="text"
                    value={searchQuery}
                    onFocus={() => setSearchFocused(true)}
                    onBlur={() => setTimeout(() => setSearchFocused(false), 180)}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Cari user: nama, NIS, atau email"
                    className="w-64 rounded-xl border border-slate-200 bg-slate-50/70 py-2 pl-9 pr-8 text-xs text-slate-700 placeholder:text-slate-400 focus:border-emerald-400 focus:bg-white focus:outline-none xl:w-72"
                  />
                  <kbd className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 rounded border border-slate-200 bg-white px-1.5 py-0.5 text-[10px] font-semibold text-slate-400">
                    /
                  </kbd>
                </form>

                {searchFocused && searchQuery.trim() !== "" && (
                  <div className="absolute right-0 mt-2 w-80 rounded-2xl border border-slate-200 bg-white p-2 shadow-lg">
                    {searchResults.length === 0 ? (
                      <p className="px-3 py-4 text-center text-xs text-slate-400">
                        Tidak ada akun yang cocok dengan "{searchQuery}"
                      </p>
                    ) : (
                      <div className="space-y-1">
                        {searchResults.map((u) => (
                          <Link
                            key={u.id}
                            href={`/admin/akun?q=${encodeURIComponent(u.email || u.name)}`}
                            className="flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-xs hover:bg-slate-50"
                          >
                            <div className="min-w-0">
                              <p className="truncate font-semibold text-slate-900">
                                {u.name}
                              </p>
                              <p className="truncate text-[11px] text-slate-500">
                                {u.nisn ? `NISN ${u.nisn} • ` : ""}
                                {u.email}
                              </p>
                            </div>
                            <span className="shrink-0 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                              {roleLabelMap[u.role] || u.role}
                            </span>
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
              )}

              {/* Tombol Notifikasi */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setNotifOpen((prev) => !prev)}
                  aria-label="Notifikasi peringatan dini"
                  className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:border-emerald-300 hover:bg-slate-50"
                >
                  <Bell className="h-4 w-4" />
                  {warnings.length > 0 && (
                    <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-amber-500 ring-2 ring-white" />
                  )}
                </button>

                {notifOpen && (
                  <div className="absolute right-0 mt-2 w-80 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-lg">
                    <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                      <p className="text-xs font-bold text-slate-900">
                        Peringatan Dini ({warnings.length})
                      </p>
                      <button
                        type="button"
                        onClick={() => setNotifOpen(false)}
                        className="text-[11px] font-semibold text-slate-400 hover:text-slate-600"
                      >
                        Tutup
                      </button>
                    </div>
                    <div className="mt-2.5 space-y-2">
                      {warnings.length === 0 ? (
                        <p className="py-3 text-center text-xs text-slate-400">
                          Tidak ada peringatan aktif saat ini.
                        </p>
                      ) : (
                        warnings.map((w) => (
                          <Link
                            key={w.id}
                            href={w.tautan}
                            onClick={() => setNotifOpen(false)}
                            className="block rounded-xl border border-slate-100 bg-slate-50/70 p-2.5 text-xs transition hover:border-emerald-200 hover:bg-emerald-50/40"
                          >
                            <p className="font-bold text-slate-900">{w.judul}</p>
                            <p className="mt-0.5 line-clamp-2 text-[11px] text-slate-500">
                              {w.deskripsi}
                            </p>
                          </Link>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Identitas Admin Kanan Atas */}
              {!isProfilPage && (
              <Link
                href="/admin/profil"
                className="flex items-center gap-2.5 rounded-xl border border-slate-200/80 bg-white px-2.5 py-1.5 transition hover:border-emerald-300 hover:bg-slate-50"
              >
                <div className="flex h-7 w-7 items-center justify-center overflow-hidden rounded-lg bg-emerald-50 text-xs font-bold text-emerald-700">
                  {admin?.foto ? <img src={admin.foto} alt={admin?.name || "Admin"} className="h-full w-full object-cover" /> : getInitials(admin?.name)}
                </div>
                <div className="hidden text-left sm:block">
                  <p className="text-xs font-bold leading-tight text-slate-900">
                    {admin?.name || "Admin Pokja PKL"}
                  </p>
                  <p className="text-[10px] font-medium text-slate-500">
                    Administrator
                  </p>
                </div>
              </Link>
              )}
            </div>
          </div>
        </header>

        {/* Konten Halaman */}
        <main className="px-4 py-6 sm:px-8 sm:py-7">
          <div className="mx-auto max-w-6xl">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
