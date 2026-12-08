import { createContext, useContext, useEffect, useMemo, useRef, useState } from "react";
import { Link, Outlet, useNavigate } from "../../utils/router";
import {
  AlertTriangle,
  BarChart3,
  Bell,
  Flag,
  House,
  LogOut,
  Menu,
  Search,
  ShieldCheck,
  User,
  Users,
  X,
} from "lucide-react";
import { getGuruSession, logoutGuru } from "../../utils/guruAuth";
import { onAuthChange } from "../../utils/auth";
import { getSiswaGuru, ringkasanGuru, syncGuruFromApi } from "../../utils/guruData";
import GuruSidebar from "./GuruSidebar";
import PeriodFloatingAlert from "../ui/PeriodFloatingAlert";

const ShellContext = createContext(null);

const inisial = (nama) =>
  String(nama || "")
    .split(" ")
    .filter((k) => k && !/\.$|^(Ibu|Bpk|Bapak)$/i.test(k))
    .slice(0, 2)
    .map((k) => k[0])
    .join("")
    .toUpperCase() || "GB";

const teksNamaPerusahaan = (val) => {
  if (!val) return "-";
  if (typeof val === "string") return val;
  return val.nama || val.name || "-";
};

function GuruAvatar({ guru, size = "w-9 h-9" }) {
  return (
    <div
      className={`${size} flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-emerald-800 text-xs font-bold text-white`}
    >
      {guru?.foto ? (
        <img
          src={guru.foto}
          alt={guru.nama}
          className="h-full w-full object-cover"
        />
      ) : (
        <span>{inisial(guru?.nama)}</span>
      )}
    </div>
  );
}

function GuruHeader({ title, subtitle, hideProfile }) {
  const shell = useContext(ShellContext);
  const terbuka = !!shell?.buka;
  const akun = shell?.akun;
  const baru = shell?.baru ?? 0;

  const [query, setQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const searchInputRef = useRef(null);
  const searchWrapRef = useRef(null);
  const notifWrapRef = useRef(null);
  const profileWrapRef = useRef(null);

  const hasilCari = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q || !akun?.id) return [];
    return getSiswaGuru(akun.id)
      .filter((s) => {
        const nama = String(s.nama || "").toLowerCase();
        const prsh = teksNamaPerusahaan(s.perusahaan).toLowerCase();
        return nama.includes(q) || prsh.includes(q);
      })
      .slice(0, 6);
  }, [query, akun?.id]);

  const laporanTerbaru = useMemo(() => {
    if (!akun?.id) return [];
    return ringkasanGuru(akun.id).laporanTerbaru || [];
  }, [akun?.id, baru]);

  useEffect(() => {
    const onKey = (e) => {
      if (
        e.key === "/" &&
        document.activeElement?.tagName !== "INPUT" &&
        document.activeElement?.tagName !== "TEXTAREA" &&
        document.activeElement?.tagName !== "SELECT"
      ) {
        e.preventDefault();
        searchInputRef.current?.focus();
        setSearchOpen(true);
      }
      if (e.key === "Escape") {
        setSearchOpen(false);
        setNotifOpen(false);
        setProfileOpen(false);
      }
    };
    const onClickOutside = (e) => {
      if (searchWrapRef.current && !searchWrapRef.current.contains(e.target)) {
        setSearchOpen(false);
      }
      if (notifWrapRef.current && !notifWrapRef.current.contains(e.target)) {
        setNotifOpen(false);
      }
      if (profileWrapRef.current && !profileWrapRef.current.contains(e.target)) {
        setProfileOpen(false);
      }
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClickOutside);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onClickOutside);
    };
  }, []);

  return (
    <header className="sticky top-0 z-20 border-b border-slate-200/80 bg-white/95 px-4 py-3.5 backdrop-blur-xs sm:px-8">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4">
        {/* Left: Mobile Trigger + Title & Subtitle */}
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={shell?.toggle}
            aria-label="Buka menu"
            className="shrink-0 cursor-pointer rounded-xl border border-slate-200 bg-slate-50 p-2 text-slate-700 transition hover:bg-slate-100 lg:hidden"
          >
            {terbuka ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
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

        {/* Right: Global Search + Notification Bell + Profile Chip */}
        <div className="flex shrink-0 items-center gap-2.5 sm:gap-3">
          {/* Search Bar */}
          {!hideProfile && (
            <div ref={searchWrapRef} className="relative hidden md:block">
              <div className="flex w-64 items-center gap-2 rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 transition focus-within:border-emerald-400 focus-within:bg-white xl:w-72">
                <Search className="h-4 w-4 shrink-0 text-slate-400" />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={query}
                  onFocus={() => setSearchOpen(true)}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setSearchOpen(true);
                  }}
                  placeholder="Cari siswa atau perusahaan"
                  className="w-full bg-transparent text-xs text-slate-700 placeholder:text-slate-400 focus:outline-none"
                />
                <kbd className="rounded border border-slate-200 bg-white px-1.5 py-0.5 text-[10px] font-semibold text-slate-400">
                  /
                </kbd>
              </div>

              {searchOpen && query.trim() !== "" && (
                <div className="absolute right-0 mt-2 w-80 overflow-hidden rounded-2xl border border-slate-200 bg-white p-1.5 shadow-lg">
                  {hasilCari.length > 0 ? (
                    hasilCari.map((s) => (
                      <Link
                        key={s.id}
                        to={`/guru/siswa/${s.id}`}
                        onClick={() => {
                          setSearchOpen(false);
                          setQuery("");
                        }}
                        className="flex items-center justify-between gap-2.5 rounded-xl px-3 py-2 text-left transition hover:bg-emerald-50/70"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-xs font-bold text-slate-900">
                            {s.nama}
                          </p>
                          <p className="truncate text-[11px] text-slate-500">
                            {teksNamaPerusahaan(s.perusahaan)}
                          </p>
                        </div>
                        <span className="shrink-0 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-800">
                          {s.status}
                        </span>
                      </Link>
                    ))
                  ) : (
                    <p className="px-3 py-4 text-center text-xs text-slate-500">
                      Siswa atau perusahaan tidak ditemukan.
                    </p>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Notification Bell */}
          <div ref={notifWrapRef} className="relative">
            <button
              type="button"
              aria-label="Notifikasi laporan"
              onClick={() => setNotifOpen((v) => !v)}
              className="relative flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:border-emerald-300 hover:bg-slate-50"
            >
              <Bell className="h-4 w-4" />
              {baru > 0 && (
                <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-amber-500 ring-2 ring-white" />
              )}
            </button>

            {notifOpen && (
              <div className="absolute right-0 mt-2 w-80 rounded-2xl border border-slate-200 bg-white p-2 shadow-lg">
                <div className="flex items-center justify-between border-b border-slate-100 px-2.5 py-2">
                  <p className="text-xs font-bold text-slate-900">
                    Laporan Baru Mentor
                  </p>
                  <span className="rounded-full bg-rose-50 px-2 py-0.5 text-[10px] font-bold text-rose-700">
                    {baru} baru
                  </span>
                </div>
                {laporanTerbaru.length > 0 ? (
                  <div className="my-1 space-y-1">
                    {laporanTerbaru.map((lap) => (
                      <Link
                        key={lap.id}
                        to="/guru/laporan"
                        onClick={() => setNotifOpen(false)}
                        className="block rounded-xl px-2.5 py-2 transition hover:bg-emerald-50/60"
                      >
                        <p className="truncate text-xs font-bold text-slate-900">
                          {lap.siswa?.nama || "Siswa Bimbingan"}
                        </p>
                        <p className="mt-0.5 line-clamp-2 text-[11px] text-slate-500">
                          {lap.uraian}
                        </p>
                      </Link>
                    ))}
                  </div>
                ) : (
                  <p className="px-3 py-5 text-center text-xs text-slate-500">
                    Belum ada laporan baru dari mentor.
                  </p>
                )}
                <Link
                  to="/guru/laporan"
                  onClick={() => setNotifOpen(false)}
                  className="block rounded-xl bg-slate-50 py-2 text-center text-xs font-semibold text-emerald-800 transition hover:bg-emerald-50"
                >
                  Buka halaman laporan
                </Link>
              </div>
            )}
          </div>

          {/* Top-Right Profile Card */}
          {!hideProfile && akun && (
            <div ref={profileWrapRef} className="relative">
              <button
                type="button"
                onClick={() => setProfileOpen((v) => !v)}
                className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-slate-200/80 bg-white px-2.5 py-1.5 text-left transition hover:border-emerald-300 hover:bg-slate-50"
              >
                <GuruAvatar guru={akun} size="w-7 h-7" />
                <div className="hidden min-w-0 sm:block">
                  <p className="max-w-[160px] truncate text-xs font-bold leading-tight text-slate-900">
                    {akun.nama}
                  </p>
                  <p className="truncate text-[10px] font-medium text-slate-500">
                    Guru Pembimbing
                  </p>
                </div>
              </button>

              {profileOpen && (
                <div className="absolute right-0 mt-2 w-56 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-lg">
                  <Link
                    to="/guru/profil"
                    onClick={() => setProfileOpen(false)}
                    className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-emerald-50 hover:text-emerald-800"
                  >
                    <User className="h-4 w-4 text-emerald-700" />
                    Profil Guru
                  </Link>
                  <Link
                    to="/guru/laporan"
                    onClick={() => setProfileOpen(false)}
                    className="flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-emerald-50 hover:text-emerald-800"
                  >
                    <span className="flex items-center gap-2.5">
                      <Flag className="h-4 w-4 text-rose-600" />
                      Laporan Mentor
                    </span>
                    {baru > 0 && (
                      <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-bold text-rose-700">
                        {baru}
                      </span>
                    )}
                  </Link>
                  <Link
                    to="/guru/siswa"
                    onClick={() => setProfileOpen(false)}
                    className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-emerald-50 hover:text-emerald-800"
                  >
                    <ShieldCheck className="h-4 w-4 text-emerald-700" />
                    Siswa Bimbingan
                  </Link>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </header>
  );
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
  const [, setAuthTick] = useState(0);
  const akun = getGuruSession();
  const akunId = akun?.id;
  const [baru, setBaru] = useState(0);
  const [buka, setBuka] = useState(false);
  const [syncRev, setSyncRev] = useState(0);
  const [header, setHeader] = useState(() =>
    title ? { title, subtitle, hideProfile } : null
  );

  useEffect(() => {
    if (!akunId) return undefined;
    let aktif = true;
    const hitung = () => setBaru(ringkasanGuru(akunId).laporanBaru);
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

  const keluar = () => {
    logoutGuru();
    nav("/login", { replace: true });
  };

  const menu = useMemo(
    () => [
      { icon: House, label: "Beranda", path: "/guru/dashboard" },
      { icon: Users, label: "Siswa Bimbingan", path: "/guru/siswa" },
      { icon: BarChart3, label: "Nilai", path: "/guru/nilai" },
      {
        icon: Flag,
        label: "Laporan",
        path: "/guru/laporan",
        badge: baru,
      },
      { icon: User, label: "Profil", path: "/guru/profil" },
    ],
    [baru]
  );
  const bawah = [{ icon: LogOut, label: "Keluar", onClick: keluar }];

  const shell = useMemo(
    () => ({ akun, baru, buka, toggle: () => setBuka((v) => !v), setHeader }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [akunId, akun?.nama, akun?.foto, baru, buka]
  );

  return (
    <ShellContext.Provider value={shell}>
      <div className="min-h-screen w-full bg-slate-50 text-slate-800">
        {buka && (
          <div
            className="fixed inset-0 z-30 bg-slate-900/40 backdrop-blur-xs lg:hidden"
            onClick={() => setBuka(false)}
          />
        )}

        <GuruSidebar
          isOpen={buka}
          onClose={() => setBuka(false)}
          menu={menu}
          bottom={bawah}
          akun={akun}
        />

        <div className="lg:pl-64">
          {header?.title && (
            <GuruHeader
              title={header.title}
              subtitle={header.subtitle}
              hideProfile={header.hideProfile}
            />
          )}

          <main className="px-4 pt-6 pb-16 sm:px-8">
            <div className="mx-auto max-w-6xl space-y-5 sm:space-y-6">
            <PeriodFloatingAlert profileHref="/guru/profil" />
            {akun?.passwordSementara && (
              <div
                role="status"
                className="flex flex-col justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-950 shadow-2xs sm:flex-row sm:items-center"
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
                  Ganti Kata Sandi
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
