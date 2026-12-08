import { useEffect, useMemo, useRef, useState } from "react";
import { usePage } from "@inertiajs/react";
import {
  Award,
  Bell,
  BookOpen,
  Building2,
  Flag,
  LayoutGrid,
  LogOut,
  Menu,
  Search,
  User,
  Users,
} from "lucide-react";
import { Link, useNavigate } from "../../utils/router";
import { isLoggedIn, onAuthChange } from "../../utils/auth";
import { getPerusahaanSession, logoutPerusahaan } from "../../utils/perusahaanAuth";
import {
  countJurnalMenunggu,
  listJurnal,
  listPenempatan,
  usePerusahaanLiveSync,
} from "../../utils/perusahaanData";
import PerusahaanSidebar from "./PerusahaanSidebar";

function getInitials(nama) {
  const parts = String(nama || "")
    .trim()
    .split(/\s+/)
    .filter((k) => k && !/\.$|^(Ibu|Bpk|Bapak|PT|CV)$/i.test(k));
  if (parts.length === 0) return "PR";
  return parts
    .slice(0, 2)
    .map((k) => k[0])
    .join("")
    .toUpperCase();
}

export default function PerusahaanLayout({
  title,
  subtitle,
  toastEl,
  hideProfile = false,
  hideSearch = false,
  searchValue,
  onSearchChange,
  children,
}) {
  const navigate = useNavigate();
  const { url } = usePage();
  const cleanUrl = String(url || "").split("?")[0];
  const isProfilPage =
    cleanUrl === "/perusahaan/profil" || cleanUrl.startsWith("/perusahaan/profil/");

  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [internalSearch, setInternalSearch] = useState("");
  const [searchFocused, setSearchFocused] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [, setAuthTick] = useState(0);

  const searchInputRef = useRef(null);
  const profileRef = useRef(null);
  const notifRef = useRef(null);

  useEffect(
    () =>
      onAuthChange(() => {
        if (!isLoggedIn()) {
          window.location.replace("/login");
          return;
        }
        setAuthTick((t) => t + 1);
      }),
    []
  );

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (
        (e.metaKey || e.ctrlKey) &&
        String(e.key || "").toLowerCase() === "k"
      ) {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    const handleClickOutside = (e) => {
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setProfileOpen(false);
      }
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setNotifOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  const akun = getPerusahaanSession();
  const pending = usePerusahaanLiveSync(akun?.id, () => countJurnalMenunggu());

  const searchQuery = searchValue !== undefined ? searchValue : internalSearch;
  const handleSearchChange = (val) => {
    setInternalSearch(val);
    onSearchChange?.(val);
  };

  const handleLogout = async () => {
    setProfileOpen(false);
    await logoutPerusahaan();
    navigate("/login", { replace: true });
  };

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    const penempatan = listPenempatan().filter((p) => !p.terkunci);
    return penempatan
      .filter((p) => {
        const nama = String(p.siswa?.nama || "").toLowerCase();
        const kelas = String(p.siswa?.kelas || "").toLowerCase();
        const nisn = String(p.siswa?.nisn || "").toLowerCase();
        return nama.includes(q) || kelas.includes(q) || nisn.includes(q);
      })
      .slice(0, 6);
  }, [searchQuery, pending]);

  const notifItems = useMemo(() => {
    return listJurnal()
      .filter((j) => j.status === "Menunggu")
      .slice(0, 5);
  }, [pending]);

  // 6 menu inti Perusahaan (tanpa Absensi & tanpa multi-mentor)
  const menu = [
    { icon: LayoutGrid, label: "Dashboard", path: "/perusahaan/dashboard" },
    { icon: Users, label: "Siswa", path: "/perusahaan/siswa" },
    { icon: BookOpen, label: "Jurnal", path: "/perusahaan/jurnal", badge: pending },
    { icon: Award, label: "Nilai", path: "/perusahaan/nilai" },
    { icon: Flag, label: "Lapor", path: "/perusahaan/lapor" },
    { icon: Building2, label: "Profil", path: "/perusahaan/profil" },
  ];

  const namaPerusahaan = akun?.nama || "Perusahaan Mitra";
  const namaPic = akun?.pic_nama || "Pembimbing Industri";

  return (
    <div className="min-h-screen bg-[#F6F7F5] text-[#111827]">
      {toastEl}

      {isSidebarOpen && (
        <div
          onClick={() => setIsSidebarOpen(false)}
          className="fixed inset-0 z-30 bg-black/40 lg:hidden"
        />
      )}

      <PerusahaanSidebar
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
        menu={menu}
        bottom={[]}
        akun={akun}
      />

      <div className="min-w-0 lg:pl-64">
        {/* Desktop Top Bar */}
        <header className="sticky top-0 z-20 hidden border-b border-gray-200/80 bg-white/95 backdrop-blur-xs xl:block">
          <div className="mx-auto flex max-w-[1680px] items-center justify-between gap-4 px-8 py-3">
            <div className="min-w-0">
              <h1 className="truncate text-2xl font-extrabold tracking-tight text-[#111827]">
                {title}
              </h1>
              {subtitle && (
                <p className="truncate text-xs font-normal text-gray-500">
                  {subtitle}
                </p>
              )}
            </div>

            <div className="flex shrink-0 items-center gap-2.5">
              {!hideSearch && !isProfilPage && (
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-gray-400" />
                  <input
                    ref={searchInputRef}
                    type="text"
                    value={searchQuery}
                    onFocus={() => setSearchFocused(true)}
                    onBlur={() => setTimeout(() => setSearchFocused(false), 150)}
                    onChange={(e) => handleSearchChange(e.target.value)}
                    placeholder="Cari siswa, NISN, atau kelas"
                    aria-label="Cari siswa, NISN, atau kelas"
                    className="w-72 rounded-xl border border-gray-200/90 bg-[#F6F7F5]/70 py-2 pl-10 pr-4 text-xs font-medium text-gray-700 placeholder:text-gray-400 transition focus:border-[#1B5E3A] focus:bg-white focus:outline-none"
                  />

                  {searchFocused && searchQuery.trim() !== "" && (
                    <div className="absolute right-0 mt-2 w-80 rounded-2xl border border-gray-200 bg-white p-2 shadow-lg">
                      {searchResults.length === 0 ? (
                        <p className="px-3 py-4 text-center text-xs text-gray-400">
                          Tidak ada hasil untuk &ldquo;{searchQuery}&rdquo;
                        </p>
                      ) : (
                        searchResults.map((p) => (
                          <Link
                            key={p.id}
                            to={`/perusahaan/nilai?siswa=${encodeURIComponent(p.id)}`}
                            className="flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-xs hover:bg-gray-50"
                          >
                            <div className="min-w-0">
                              <p className="truncate font-semibold text-gray-900">
                                {p.siswa?.nama || "Siswa PKL"}
                              </p>
                              <p className="truncate text-[11px] text-gray-500">
                                {p.siswa?.kelas || "-"}
                              </p>
                            </div>
                            <span className="rounded-full bg-[#1B5E3A]/10 px-2 py-0.5 text-[10px] font-semibold text-[#1B5E3A]">
                              Aktif
                            </span>
                          </Link>
                        ))
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* Notifikasi */}
              <div className="relative" ref={notifRef}>
                <button
                  type="button"
                  onClick={() => {
                    setNotifOpen((prev) => !prev);
                    setProfileOpen(false);
                  }}
                  aria-label="Notifikasi"
                  className="relative flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-gray-200 bg-white text-gray-600 transition hover:bg-gray-50"
                >
                  <Bell className="h-4 w-4" />
                  {pending > 0 && (
                    <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-amber-500" />
                  )}
                </button>

                {notifOpen && (
                  <div className="absolute right-0 mt-2 w-80 rounded-2xl border border-gray-200 bg-white p-3.5 shadow-lg">
                    <div className="flex items-center justify-between border-b border-gray-100 pb-2">
                      <p className="text-xs font-bold text-gray-900">
                        Jurnal Menunggu ({pending})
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
                        notifItems.map((j, idx) => (
                          <Link
                            key={j.id || idx}
                            to="/perusahaan/jurnal"
                            onClick={() => setNotifOpen(false)}
                            className="block rounded-xl bg-gray-50 p-2.5 text-xs hover:bg-[#1B5E3A]/5"
                          >
                            <p className="font-semibold text-gray-900">
                              {j.penempatan?.siswa?.nama || "Siswa PKL"}
                            </p>
                            <p className="mt-0.5 line-clamp-1 text-[11px] text-gray-500">
                              {j.uraian || j.pelaksanaan || j.namaProject || "Menunggu validasi jurnal"}
                            </p>
                          </Link>
                        ))
                      ) : (
                        <p className="py-3 text-center text-xs text-gray-400">
                          Semua jurnal siswa sudah divalidasi
                        </p>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Lingkaran Profil + Dropdown */}
              {!hideProfile && (
                <div className="relative" ref={profileRef}>
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen((prev) => !prev);
                      setNotifOpen(false);
                    }}
                    aria-label="Menu profil perusahaan"
                    className="flex h-9 w-9 cursor-pointer items-center justify-center overflow-hidden rounded-full bg-[#0D3B22] text-xs font-bold text-[#F5E000] ring-2 ring-transparent transition hover:ring-[#1B5E3A]/30"
                  >
                    {akun?.foto ? (
                      <img
                        src={akun.foto}
                        alt={namaPerusahaan}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      getInitials(namaPerusahaan)
                    )}
                  </button>

                  {profileOpen && (
                    <div className="absolute right-0 mt-2 w-52 rounded-2xl border border-gray-200 bg-white p-1.5 shadow-lg">
                      <div className="border-b border-gray-100 px-3 py-2">
                        <p className="truncate text-xs font-bold text-[#111827]">
                          {namaPerusahaan}
                        </p>
                        <p className="truncate text-[11px] text-gray-500">
                          {namaPic}
                        </p>
                      </div>

                      <Link
                        to="/perusahaan/profil"
                        onClick={() => setProfileOpen(false)}
                        className="mt-1 flex w-full cursor-pointer items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-gray-700 hover:bg-gray-50"
                      >
                        <User className="h-4 w-4 text-gray-500" />
                        <span>Profil</span>
                      </Link>

                      <button
                        type="button"
                        onClick={handleLogout}
                        className="flex w-full cursor-pointer items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-rose-600 hover:bg-rose-50"
                      >
                        <LogOut className="h-4 w-4" />
                        <span>Keluar</span>
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Mobile & Tablet Sub-Header */}
        <div className="mx-auto w-full max-w-[1680px] px-4 pt-4 sm:px-6 xl:hidden">
          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-2.5">
              <button
                type="button"
                onClick={() => setIsSidebarOpen(true)}
                aria-label="Buka menu"
                className="rounded-xl border border-gray-200 bg-white p-2 text-gray-700 hover:bg-gray-50"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div className="min-w-0">
                <h1 className="truncate text-xl font-bold tracking-tight text-[#111827] sm:text-2xl">
                  {title}
                </h1>
                {subtitle && (
                  <p className="truncate text-xs text-gray-500">{subtitle}</p>
                )}
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <Link
                to="/perusahaan/jurnal"
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#1B5E3A] px-3 py-2 text-xs font-semibold text-white shadow-xs hover:bg-[#154A2E]"
              >
                <BookOpen className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Jurnal</span>
              </Link>
              {!hideProfile && (
                <button
                  type="button"
                  onClick={() => setProfileOpen((prev) => !prev)}
                  aria-label="Menu profil perusahaan"
                  className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-[#0D3B22] text-xs font-bold text-[#F5E000]"
                >
                  {getInitials(namaPerusahaan)}
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Main Content */}
        <main className="px-4 py-5 sm:px-6 xl:px-8">
          <div className="mx-auto w-full max-w-[1680px] space-y-5">{children}</div>
        </main>
      </div>
    </div>
  );
}
