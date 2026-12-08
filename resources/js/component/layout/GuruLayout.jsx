import LogoutConfirmModal from "../LogoutConfirmModal";
import { createContext, useContext, useEffect, useMemo, useRef, useState } from "react";
import { usePage } from "@inertiajs/react";
import {
  AlertTriangle,
  BarChart3,
  Bell,
  Flag,
  LayoutGrid,
  LogOut,
  Menu,
  Search,
  User,
  Users,
  X,
} from "lucide-react";
import { Link, Outlet, useNavigate } from "../../utils/router";
import { getGuruSession, logoutGuru } from "../../utils/guruAuth";
import { onAuthChange } from "../../utils/auth";
import { getSiswaGuru, ringkasanGuru, syncGuruFromApi } from "../../utils/guruData";

const ShellContext = createContext(null);

function getInitials(nama) {
  const parts = String(nama || "")
    .split(/\s+/)
    .filter((k) => k && !/\.$|^(Ibu|Bpk|Bapak)$/i.test(k));
  if (parts.length === 0) return "GB";
  return parts
    .slice(0, 2)
    .map((k) => k[0])
    .join("")
    .toUpperCase();
}

function GuruHalaman({ title, subtitle, toastEl, hideProfile, children }) {
  const shell = useContext(ShellContext);
  const setHeader = shell?.setHeader;

  useEffect(() => {
    if (!setHeader) return undefined;
    setHeader(title ? { title, subtitle, hideProfile } : null);
    return () => setHeader(null);
  }, [setHeader, title, subtitle, hideProfile]);

  return (
    <>
      {children}
      {toastEl}
    </>
  );
}

function GuruShell({ title, subtitle, toastEl, hideProfile, children }) {
  const nav = useNavigate();
  const { url } = usePage();
  const cleanUrl = String(url || "").split("?")[0];

  const [, setAuthTick] = useState(0);
  const akun = getGuruSession();
  const akunId = akun?.id;

  const [baru, setBaru] = useState(0);
  const [buka, setBuka] = useState(false);
  const [syncRev, setSyncRev] = useState(0);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchFocused, setSearchFocused] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);

  const profileRef = useRef(null);
  const notifRef = useRef(null);

  const [header, setHeader] = useState(() =>
    title ? { title, subtitle, hideProfile } : null
  );

  useEffect(() => {
    if (!akunId) return undefined;
    let aktif = true;
    const hitung = () => setBaru(ringkasanGuru(akunId).laporanBaru || 0);
    hitung();
    syncGuruFromApi(akunId).then((ok) => {
      if (aktif && ok) {
        hitung();
        setSyncRev((r) => r + 1);
      }
    });
    const onAuth = () => setAuthTick((t) => t + 1);
    window.addEventListener("guru-data-changed", hitung);
    window.addEventListener("sipkl-auth", onAuth);
    onAuthChange(onAuth);
    return () => {
      aktif = false;
      window.removeEventListener("guru-data-changed", hitung);
      window.removeEventListener("sipkl-auth", onAuth);
    };
  }, [akunId]);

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
        subtitle: header.subtitle || "Ringkasan siswa bimbingan · TA 2026/2027",
      };
    }
    if (cleanUrl.startsWith("/guru/siswa")) {
      return {
        title: "Siswa Bimbingan",
        subtitle: "Daftar siswa PKL di bawah bimbingan Anda · TA 2026/2027",
      };
    }
    if (cleanUrl.startsWith("/guru/nilai")) {
      return {
        title: "Penilaian Siswa (4 TP)",
        subtitle: "Input skor dan deskripsi capaian 4 Tujuan Pembelajaran PKL",
      };
    }
    if (cleanUrl.startsWith("/guru/laporan")) {
      return {
        title: "Laporan Pemberhentian",
        subtitle: "Tinjau pengajuan pemberhentian siswa dari mentor IDUKA dan teruskan rekomendasi ke admin",
      };
    }
    if (cleanUrl.startsWith("/guru/profil")) {
      return {
        title: "Profil Guru Pembimbing",
        subtitle: "Pengaturan akun pembimbing dan informasi kontak",
      };
    }
    return {
      title: "Dashboard",
      subtitle: "Ringkasan siswa bimbingan dan laporan dari mentor · TA 2026/2027",
    };
  }, [cleanUrl, header]);

  const siswaList = useMemo(
    () => (akunId ? getSiswaGuru(akunId) : []),
    [akunId, syncRev]
  );

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return siswaList
      .filter((s) => {
        const nama = String(s.nama || "").toLowerCase();
        const nisn = String(s.nisn || "").toLowerCase();
        const perusahaan =
          typeof s.perusahaan === "string"
            ? s.perusahaan.toLowerCase()
            : String(s.perusahaan?.nama || "").toLowerCase();
        return nama.includes(q) || nisn.includes(q) || perusahaan.includes(q);
      })
      .slice(0, 6);
  }, [searchQuery, siswaList]);

  const ringkasan = useMemo(
    () => (akunId ? ringkasanGuru(akunId) : { laporanTerbaru: [] }),
    [akunId, syncRev, baru]
  );

  const notifItems = useMemo(() => {
    const list = Array.isArray(ringkasan?.laporanTerbaru)
      ? ringkasan.laporanTerbaru
      : [];
    return list.slice(0, 3);
  }, [ringkasan]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setSearchFocused(false);
    const q = searchQuery.trim();
    nav(q ? `/guru/siswa?q=${encodeURIComponent(q)}` : "/guru/siswa");
  };

  const keluar = () => {
    setBuka(false);
    setProfileOpen(false);
    logoutGuru();
    nav("/login", { replace: true });
  };

  const menuGuru = [
    {
      icon: LayoutGrid,
      label: "Dashboard",
      path: "/guru/dashboard",
      match: (u) => u === "/guru" || u === "/guru/dashboard",
    },
    {
      icon: Users,
      label: "Siswa Bimbingan",
      path: "/guru/siswa",
      match: (u) => u.startsWith("/guru/siswa"),
    },
    {
      icon: BarChart3,
      label: "Nilai",
      path: "/guru/nilai",
      match: (u) => u.startsWith("/guru/nilai"),
    },
    {
      icon: Flag,
      label: "Laporan",
      path: "/guru/laporan",
      badge: baru,
      match: (u) => u.startsWith("/guru/laporan"),
    },
    {
      icon: User,
      label: "Profil",
      path: "/guru/profil",
      match: (u) => u.startsWith("/guru/profil"),
    },
  ];

  const shell = useMemo(
    () => ({ akun, baru, buka, toggle: () => setBuka((v) => !v), setHeader }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [akunId, akun?.nama, akun?.foto, baru, buka]
  );

  return (
    <ShellContext.Provider value={shell}>
      <div className="min-h-screen bg-[#F6F7F5] text-[#111827] antialiased">
        <LogoutConfirmModal
          open={logoutConfirmOpen}
          onClose={() => setLogoutConfirmOpen(false)}
          onConfirm={keluar}
        />
        {/* Sidebar Dark Forest Green */}
        <aside
          className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col justify-between bg-[#0D3B22] text-white transition-transform duration-300 ${
            buka ? "translate-x-0" : "-translate-x-full xl:translate-x-0"
          }`}
        >
          <div>
            {/* Brand Header */}
            <div className="flex items-center justify-between px-6 pb-5 pt-6">
              <Link
                to="/guru/dashboard"
                onClick={() => setBuka(false)}
                className="flex items-center gap-2.5"
              >
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-xl font-black tracking-tight text-white">
                      SIPKL
                    </span>
                    <span className="h-2 w-2 rounded-full bg-[#F5E000]" />
                  </div>
                  <p className="text-[11px] font-medium text-emerald-200/75">
                    Guru Pembimbing
                  </p>
                </div>
              </Link>

              <button
                type="button"
                onClick={() => setBuka(false)}
                aria-label="Tutup menu"
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg bg-white/10 text-white hover:bg-white/20 xl:hidden"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Label Menu */}
            <div className="px-6 pb-2 pt-2">
              <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-200/50">
                MENU
              </p>
            </div>

            {/* Daftar Menu */}
            <nav className="space-y-1 px-3.5">
              {menuGuru.map(({ icon: Icon, label, path, badge, match }) => {
                const aktif = match(cleanUrl);
                return (
                  <Link
                    key={label}
                    to={path}
                    onClick={() => setBuka(false)}
                    className={`group flex items-center justify-between rounded-xl px-3.5 py-2.5 text-[13px] font-semibold transition-all ${
                      aktif
                        ? "bg-[#1B5E3A] text-white shadow-xs"
                        : "text-emerald-100/80 hover:bg-white/8 hover:text-white"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <Icon
                        className={`h-4 w-4 shrink-0 transition-colors ${
                          aktif
                            ? "text-[#F5E000]"
                            : "text-emerald-200/70 group-hover:text-white"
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

        {/* Backdrop Drawer Mobile & Tablet */}
        {buka && (
          <div
            className="fixed inset-0 z-30 bg-black/45 backdrop-blur-2xs xl:hidden"
            onClick={() => setBuka(false)}
          />
        )}

        {/* Main Wrapper */}
        <div className="xl:pl-64">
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
                  to="/guru/dashboard"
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
                      type="text"
                      value={searchQuery}
                      onFocus={() => setSearchFocused(true)}
                      onBlur={() => setTimeout(() => setSearchFocused(false), 180)}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Cari siswa, NISN, atau perusahaan"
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
                        searchResults.map((s) => {
                          const namaPerusahaan =
                            typeof s.perusahaan === "string"
                              ? s.perusahaan
                              : s.perusahaan?.nama || "-";
                          return (
                            <Link
                              key={s.id}
                              to={`/guru/siswa/${s.id}`}
                              className="flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-xs hover:bg-gray-50"
                            >
                              <div className="min-w-0">
                                <p className="truncate font-semibold text-gray-900">
                                  {s.nama}
                                </p>
                                <p className="truncate text-[11px] text-gray-500">
                                  {namaPerusahaan}
                                </p>
                              </div>
                              <span className="rounded-full bg-[#1B5E3A]/10 px-2 py-0.5 text-[10px] font-bold text-[#1B5E3A]">
                                {s.status || "Aktif"}
                              </span>
                            </Link>
                          );
                        })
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
                    {baru > 0 && (
                      <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-amber-500" />
                    )}
                  </button>

                  {notifOpen && (
                    <div className="absolute right-0 mt-2 w-80 rounded-2xl border border-gray-200 bg-white p-3.5 shadow-lg">
                      <div className="flex items-center justify-between border-b border-gray-100 pb-2">
                        <p className="text-xs font-bold text-gray-900">
                          Notifikasi ({baru})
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
                        {notifItems.length > 0 ? (
                          notifItems.map((item, idx) => (
                            <Link
                              key={item.id || idx}
                              to="/guru/laporan"
                              onClick={() => setNotifOpen(false)}
                              className="block rounded-xl bg-gray-50 p-2.5 text-xs hover:bg-[#1B5E3A]/5"
                            >
                              <p className="font-bold text-gray-900">
                                {item.siswa?.nama || item.siswaNama || "Laporan Mentor"}
                              </p>
                              <p className="mt-0.5 line-clamp-1 text-[11px] text-gray-500">
                                {item.uraian || item.jenis || "Perlu tindak lanjut guru"}
                              </p>
                            </Link>
                          ))
                        ) : (
                          <p className="py-3 text-center text-xs text-gray-400">
                            Belum ada laporan baru dari mentor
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
                    aria-label="Menu profil guru"
                    className="flex h-9 w-9 cursor-pointer items-center justify-center overflow-hidden rounded-full bg-[#0D3B22] text-xs font-extrabold text-[#F5E000] ring-2 ring-transparent transition hover:ring-[#1B5E3A]/30"
                  >
                    {akun?.foto ? (
                      <img
                        src={akun.foto}
                        alt={akun?.nama || "Guru Pembimbing"}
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
                          {akun?.nama || "Guru Pembimbing"}
                        </p>
                        <p className="truncate text-[11px] text-gray-500">
                          Guru Pembimbing
                        </p>
                      </div>

                      <Link
                        to="/guru/profil"
                        onClick={() => setProfileOpen(false)}
                        className="mt-1 flex w-full cursor-pointer items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-gray-700 hover:bg-gray-50"
                      >
                        <User className="h-4 w-4 text-gray-500" />
                        <span>Profil</span>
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

              <Link
                to="/guru/laporan"
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#1B5E3A] px-3 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-[#154A2E] sm:px-4"
              >
                <Flag className="h-3.5 w-3.5" />
                <span className="hidden md:inline">Tinjau Laporan</span>
              </Link>
            </div>

            <form onSubmit={handleSearchSubmit} className="mt-4 flex items-center gap-2.5">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari siswa, NISN, atau perusahaan"
                  className="w-full rounded-xl border border-gray-200/90 bg-white py-2.5 pl-10 pr-4 text-xs text-gray-700 placeholder:text-gray-400 focus:border-[#1B5E3A] focus:outline-none"
                />
              </div>
            </form>
          </div>

          {/* Main Content */}
          <main className="px-4 py-5 sm:px-6 sm:py-6 xl:px-8">
            <div className="mx-auto w-full max-w-[1680px] space-y-5">
              {akun?.passwordSementara && (
                <div
                  role="status"
                  className="flex flex-col justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-950 sm:flex-row sm:items-center"
                >
                  <div className="flex items-start gap-2.5 sm:items-center">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 sm:mt-0" />
                    <p className="leading-relaxed">
                      <span className="font-bold">Password sementara masih aktif.</span>{" "}
                      Demi keamanan akun, segera ganti password Anda melalui menu Profil atau tombol di samping.
                    </p>
                  </div>
                  <Link
                    to="/guru/ganti-password"
                    className="w-fit shrink-0 rounded-xl bg-amber-600 px-3.5 py-2 text-[11px] font-bold text-white transition-colors hover:bg-amber-700"
                  >
                    Ganti Password
                  </Link>
                </div>
              )}

              {children === undefined ? (
                <Outlet key={syncRev} />
              ) : (
                <GuruHalaman
                  title={title}
                  subtitle={subtitle}
                  toastEl={toastEl}
                  hideProfile={hideProfile}
                >
                  {children}
                </GuruHalaman>
              )}
            </div>
          </main>
        </div>
      </div>
    </ShellContext.Provider>
  );
}

export default function GuruLayout({
  title,
  subtitle,
  toastEl,
  hideProfile = false,
  children,
}) {
  const sudahAdaKerangka = useContext(ShellContext);

  if (sudahAdaKerangka) {
    return (
      <GuruHalaman
        title={title}
        subtitle={subtitle}
        toastEl={toastEl}
        hideProfile={hideProfile}
      >
        {children}
      </GuruHalaman>
    );
  }

  return (
    <GuruShell
      title={title}
      subtitle={subtitle}
      toastEl={toastEl}
      hideProfile={hideProfile}
    >
      {children}
    </GuruShell>
  );
}
