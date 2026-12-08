import LogoutConfirmModal from "../LogoutConfirmModal";
import { createContext, useContext, useEffect, useMemo, useRef, useState } from "react";
import { usePage } from "@inertiajs/react";
import {
  Bell,
  LayoutGrid,
  LogOut,
  Menu,
  Search,
  UserCircle,
  Users,
  X,
} from "lucide-react";
import { Link, Outlet, useNavigate } from "../../utils/router";
import { getPerusahaanSession, logoutPerusahaan } from "../../utils/perusahaanAuth";
import { onAuthChange } from "../../utils/auth";

const ShellContext = createContext(null);

function getInitials(nama) {
  const parts = String(nama || "")
    .split(/\s+/)
    .filter((k) => k && !/^(PT|CV|UD|PD)\.?$/i.test(k));
  if (parts.length === 0) return "PR";
  return parts
    .slice(0, 2)
    .map((k) => k[0])
    .join("")
    .toUpperCase();
}

function PerusahaanHalaman({ title, subtitle, toastEl, children }) {
  const shell = useContext(ShellContext);
  const setHeader = shell?.setHeader;

  useEffect(() => {
    if (!setHeader) return undefined;
    setHeader(title ? { title, subtitle } : null);
    return () => setHeader(null);
  }, [setHeader, title, subtitle]);

  return (
    <>
      {children}
      {toastEl}
    </>
  );
}

function PerusahaanShell({
  title,
  subtitle,
  toastEl,
  pendingJurnalCount = 0,
  searchQuery: externalSearch,
  onSearchChange: externalOnSearch,
  children,
}) {
  const nav = useNavigate();
  const { url } = usePage();
  const cleanUrl = String(url || "").split("?")[0];

  const [, setAuthTick] = useState(0);
  const akun = getPerusahaanSession();
  const [buka, setBuka] = useState(false);

  const [internalSearch, setInternalSearch] = useState("");
  const searchQuery = externalSearch !== undefined ? externalSearch : internalSearch;
  const setSearchQuery = externalOnSearch || setInternalSearch;

  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);

  const profileRef = useRef(null);
  const notifRef = useRef(null);

  const [header, setHeader] = useState(() => (title ? { title, subtitle } : null));

  useEffect(() => {
    const onAuth = () => setAuthTick((t) => t + 1);
    window.addEventListener("sipkl-auth", onAuth);
    const off = onAuthChange(onAuth);
    return () => {
      window.removeEventListener("sipkl-auth", onAuth);
      off();
    };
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
    if (header?.title) {
      return {
        title: header.title,
        subtitle: header.subtitle || `Portal Mitra Industri · ${akun?.nama || "IDUKA"}`,
      };
    }
    if (cleanUrl.startsWith("/perusahaan/siswa")) {
      return {
        title: "Siswa & Pengawasan",
        subtitle: "Validasi kehadiran, review jurnal harian, izin, dan penilaian 4 TP",
      };
    }
    if (cleanUrl.startsWith("/perusahaan/profil")) {
      return {
        title: "Profil Perusahaan",
        subtitle: "Kelengkapan data perusahaan, PIC penanggung jawab, dan keamanan akun",
      };
    }
    return {
      title: "Dashboard",
      subtitle: `Portal Pembimbingan PKL · ${akun?.nama || "Mitra Industri"}`,
    };
  }, [cleanUrl, header, akun?.nama]);

  const keluar = () => {
    setBuka(false);
    setProfileOpen(false);
    logoutPerusahaan();
    nav("/login", { replace: true });
  };

  const menuPerusahaan = [
    {
      icon: LayoutGrid,
      label: "Dashboard",
      path: "/perusahaan/dashboard",
      badge: pendingJurnalCount,
      match: (u) => u === "/perusahaan" || u === "/perusahaan/dashboard",
    },
    {
      icon: Users,
      label: "Siswa & Pengawasan",
      path: "/perusahaan/siswa",
      match: (u) => u.startsWith("/perusahaan/siswa"),
    },
  ];

  const shell = useMemo(
    () => ({ akun, buka, toggle: () => setBuka((v) => !v), setHeader }),
    [akun, buka]
  );

  return (
    <ShellContext.Provider value={shell}>
      <div className="min-h-screen bg-[#F6F7F5] text-[#111827] antialiased">
        <LogoutConfirmModal
          open={logoutConfirmOpen}
          onClose={() => setLogoutConfirmOpen(false)}
          onConfirm={keluar}
        />

        {/* Sidebar Dark Forest Green — Identik dengan AdminLayout */}
        <aside
          className={`fixed inset-y-0 left-0 z-40 flex w-60 flex-col justify-between bg-[#0D3B22] px-3.5 py-5 text-white transition-transform duration-300 ${
            buka ? "translate-x-0" : "-translate-x-full xl:translate-x-0"
          }`}
        >
          <div>
            <div className="flex items-start justify-between px-2.5 pb-6">
              <Link
                to="/perusahaan/dashboard"
                onClick={() => setBuka(false)}
                className="block"
              >
                <div className="inline-flex items-center gap-1.5 text-xl font-extrabold tracking-tight text-white">
                  <span>SIPKL</span>
                  <span className="h-2 w-2 rounded-full bg-[#F5E000]" />
                </div>
                <p className="mt-0.5 truncate max-w-[180px] text-xs font-medium text-emerald-300/80">
                  {akun?.nama || "Mitra Industri"}
                </p>
              </Link>

              <button
                type="button"
                onClick={() => setBuka(false)}
                aria-label="Tutup menu"
                className="rounded-lg p-1 text-white/70 hover:bg-white/10 xl:hidden"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <p className="px-3 text-[11px] font-bold uppercase tracking-wider text-emerald-300/55">
              MENU
            </p>

            <nav className="mt-2.5 flex flex-col gap-1.5">
              {menuPerusahaan.map(({ icon: Icon, label, path, badge, match }) => {
                const aktif = match(cleanUrl);
                return (
                  <Link
                    key={label}
                    to={path}
                    onClick={() => setBuka(false)}
                    className={`flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm transition-all ${
                      aktif
                        ? "bg-[#235D3A] font-semibold text-white shadow-2xs"
                        : "font-medium text-emerald-100/80 hover:bg-white/10 hover:text-white"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <Icon
                        className={`h-[18px] w-[18px] shrink-0 ${
                          aktif ? "text-[#F5E000]" : "text-emerald-200/75"
                        }`}
                      />
                      <span>{label}</span>
                    </div>

                    {Number(badge) > 0 && (
                      <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-[#F5E000] px-1.5 text-[11px] font-extrabold text-[#0D3B22]">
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
                  to="/perusahaan/dashboard"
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
                <div className="relative hidden xl:block">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-gray-400" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Cari nama siswa, kelas, atau pembimbing"
                    className="w-80 rounded-xl border border-gray-200/90 bg-[#F6F7F5] py-2 pl-9 pr-4 text-xs text-gray-700 placeholder:text-gray-400 focus:border-[#1B5E3A] focus:bg-white focus:outline-none"
                  />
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
                    {Number(pendingJurnalCount) > 0 && (
                      <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-amber-500" />
                    )}
                  </button>

                  {notifOpen && (
                    <div className="absolute right-0 mt-2 w-80 rounded-2xl border border-gray-200 bg-white p-3.5 shadow-lg">
                      <div className="flex items-center justify-between border-b border-gray-100 pb-2">
                        <p className="text-xs font-bold text-gray-900">Notifikasi Pembimbingan</p>
                        <button
                          type="button"
                          onClick={() => setNotifOpen(false)}
                          className="text-[11px] text-gray-400 hover:text-gray-600"
                        >
                          Tutup
                        </button>
                      </div>
                      <div className="mt-2.5">
                        {Number(pendingJurnalCount) > 0 ? (
                          <Link
                            to="/perusahaan/siswa"
                            onClick={() => setNotifOpen(false)}
                            className="block rounded-xl bg-amber-50 p-2.5 text-xs hover:bg-amber-100/70"
                          >
                            <p className="font-bold text-amber-900">
                              {pendingJurnalCount} jurnal siswa menunggu validasi
                            </p>
                            <p className="mt-0.5 text-[11px] text-amber-700">
                              Klik untuk memeriksa catatan kegiatan harian siswa
                            </p>
                          </Link>
                        ) : (
                          <p className="py-3 text-center text-xs text-gray-400">
                            Semua jurnal harian sudah tervalidasi
                          </p>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {/* Circular Profile Icon + Dropdown */}
                <div className="relative" ref={profileRef}>
                  <button
                    type="button"
                    onClick={() => setProfileOpen((prev) => !prev)}
                    aria-label="Menu profil perusahaan"
                    className="flex h-9 w-9 cursor-pointer items-center justify-center overflow-hidden rounded-full bg-[#0D3B22] text-xs font-extrabold text-[#F5E000] ring-2 ring-transparent transition hover:ring-[#1B5E3A]/30"
                  >
                    {akun?.foto ? (
                      <img
                        src={akun.foto}
                        alt={akun?.nama || "Perusahaan"}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      getInitials(akun?.nama)
                    )}
                  </button>

                  {profileOpen && (
                    <div className="absolute right-0 mt-2 w-48 rounded-2xl border border-gray-200 bg-white p-1.5 shadow-lg">
                      <div className="border-b border-gray-100 px-3 py-2">
                        <p className="truncate text-xs font-bold text-[#111827]">
                          {akun?.pic_nama || akun?.nama || "Mitra Industri"}
                        </p>
                        <p className="truncate text-[11px] text-gray-500">Perusahaan (IDUKA)</p>
                      </div>

                      <Link
                        to="/perusahaan/profil"
                        onClick={() => setProfileOpen(false)}
                        className="mt-1 flex w-full cursor-pointer items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-gray-700 hover:bg-gray-50"
                      >
                        <UserCircle className="h-4 w-4 text-gray-500" />
                        <span>Profil Saya</span>
                      </Link>

                      <button
                        type="button"
                        onClick={() => {
                          setProfileOpen(false);
                          setLogoutConfirmOpen(true);
                        }}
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

          {/* Mobile & Tablet Sub-Header */}
          <div className="mx-auto w-full max-w-[1680px] px-4 pt-5 sm:px-6 xl:hidden">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h1 className="text-xl font-extrabold tracking-tight text-[#111827] sm:text-2xl">
                  {currentMeta.title}
                </h1>
                <p className="text-xs text-gray-500">{currentMeta.subtitle}</p>
              </div>
            </div>

            <div className="mt-4 flex items-center gap-2.5">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari nama siswa, kelas, atau pembimbing"
                  className="w-full rounded-xl border border-gray-200/90 bg-white py-2.5 pl-10 pr-4 text-xs text-gray-700 placeholder:text-gray-400 focus:border-[#1B5E3A] focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Main Content */}
          <main className="px-4 py-5 sm:px-6 sm:py-6 xl:px-8">
            <div className="mx-auto w-full max-w-[1680px] space-y-5">
              {children === undefined ? (
                <Outlet />
              ) : (
                <PerusahaanHalaman title={title} subtitle={subtitle} toastEl={toastEl}>
                  {children}
                </PerusahaanHalaman>
              )}
            </div>
          </main>
        </div>
      </div>
    </ShellContext.Provider>
  );
}

export default function PerusahaanLayout({
  title,
  subtitle,
  toastEl,
  pendingJurnalCount = 0,
  searchQuery,
  onSearchChange,
  children,
}) {
  const sudahAdaKerangka = useContext(ShellContext);

  if (sudahAdaKerangka) {
    return (
      <PerusahaanHalaman title={title} subtitle={subtitle} toastEl={toastEl}>
        {children}
      </PerusahaanHalaman>
    );
  }

  return (
    <PerusahaanShell
      title={title}
      subtitle={subtitle}
      toastEl={toastEl}
      pendingJurnalCount={pendingJurnalCount}
      searchQuery={searchQuery}
      onSearchChange={onSearchChange}
    >
      {children}
    </PerusahaanShell>
  );
}