import { useCallback, useEffect, useRef, useState } from "react";
import { Link, usePage } from "@inertiajs/react";
import { Bell, Building2, ChevronRight, GraduationCap, Menu, UserCheck } from "lucide-react";
import { Outlet } from "../../utils/router";
import useProfile from "../../hooks/useProfile";
import useAttendance from "../../hooks/useAttendance";
import useJurnalStats from "../../hooks/useJurnalStats";
import { officeFromPenempatan, scheduleFromPenempatan } from "../../utils/attendanceRules";
import Sidebar from "./Sidebar";

export default function StudentLayout({ children }) {
  const { url } = usePage();
  const pathname = url.split("?")[0];
  const [buka, setBuka] = useState(false);
  const { profile } = useProfile();

  const { isSunday, canFillToday } = useAttendance({
    schedule: scheduleFromPenempatan(profile?.penempatan),
    office: officeFromPenempatan(profile?.penempatan),
  });
  const jurnal = useJurnalStats();
  const belumJurnal = !isSunday && !jurnal.filledToday;
  const adaNotif = canFillToday || belumJurnal;

  const [toast, setToast] = useState({ show: false, message: "" });
  const timerRef = useRef(null);
  useEffect(() => () => clearTimeout(timerRef.current), []);

  const handleBell = useCallback(() => {
    const pesan = [];
    if (canFillToday) pesan.push("Kamu belum mengisi absensi hari ini.");
    if (belumJurnal) pesan.push("Jurnal harian hari ini belum diisi.");
    clearTimeout(timerRef.current);
    setToast({
      show: true,
      message: pesan.length ? pesan.join(" ") : "Tidak ada notifikasi baru hari ini.",
    });
    timerRef.current = setTimeout(() => {
      setToast((t) => ({ ...t, show: false }));
    }, 3000);
  }, [canFillToday, belumJurnal]);

  const nama = profile?.name || "Peserta PKL";
  const kelasJurusan = [profile?.kelas, profile?.jurusan].filter(Boolean).join(" • ");
  const perusahaan = profile?.penempatan?.perusahaan || null;
  const isProfilePage = pathname === "/profile";
  const isDashboardPage = pathname === "/dashboard";
  const showDesktopProfileCard = !isProfilePage && !isDashboardPage;

  const inisial =
    nama
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase())
      .join("") || "S";

  return (
    <div className="min-h-screen bg-slate-50 font-poppins text-slate-800 print:bg-white">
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

      <Sidebar isOpen={buka} onClose={() => setBuka(false)} />

      {/* Topbar Mobile */}
      <header className="fixed inset-x-0 top-0 z-30 flex items-center justify-between border-b border-slate-200/80 bg-white px-4 py-2.5 shadow-2xs lg:hidden print:hidden">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => setBuka(true)}
            aria-label="Buka menu"
            className="rounded-xl bg-slate-100 p-2 text-slate-700 hover:bg-slate-200 cursor-pointer shrink-0"
          >
            <Menu className="h-5 w-5" />
          </button>
          <div className="min-w-0">
            <p className="text-xs font-bold text-slate-900 truncate">
              {isProfilePage ? "Profil Siswa" : "SIPKL Siswa"}
            </p>
            <p className="text-[11px] text-slate-500 truncate">{nama}</p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleBell}
            aria-label={adaNotif ? "Notifikasi: ada yang belum diisi hari ini" : "Notifikasi"}
            className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:border-emerald-300 hover:bg-slate-50 active:scale-95 transition-all cursor-pointer"
          >
            <Bell className="h-4 w-4" />
            {adaNotif && (
              <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-amber-500 ring-2 ring-white" />
            )}
          </button>

          {!isProfilePage && (
            <Link
              href="/profile"
              aria-label="Buka profil lengkap"
              className="flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 pl-1 pr-3 py-1 text-xs font-semibold text-emerald-800"
            >
              {profile?.avatar ? (
                <img src={profile.avatar} alt="" className="h-6 w-6 rounded-full object-cover" />
              ) : (
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-700 text-[10px] font-bold text-white">
                  {inisial}
                </span>
              )}
              <span>Profil</span>
            </Link>
          )}
        </div>
      </header>

      {/* Area Konten Utama */}
      <div className="lg:pl-24">
        {/* Topbar Desktop Khusus Halaman Profil (Full-Width Selebar Layar) */}
        {isProfilePage && (
          <header className="sticky top-0 z-20 hidden border-b border-slate-200/80 bg-white/95 px-4 py-3.5 backdrop-blur-xs sm:px-8 lg:block print:hidden">
            <div className="mx-auto flex max-w-6xl items-center justify-between gap-4">
              <div>
                <h1 className="text-lg font-extrabold tracking-tight text-slate-900 sm:text-xl">
                  Profil Siswa
                </h1>
                <p className="hidden text-xs text-slate-500 sm:block">
                  Pengaturan akun siswa dan informasi penempatan PKL
                </p>
              </div>
              <button
                type="button"
                onClick={handleBell}
                aria-label={adaNotif ? "Notifikasi: ada yang belum diisi hari ini" : "Notifikasi"}
                className="relative flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:border-emerald-300 hover:bg-slate-50"
              >
                <Bell className="h-4 w-4" />
                {adaNotif && (
                  <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-amber-500 ring-2 ring-white" />
                )}
              </button>
            </div>
          </header>
        )}

        <main className="px-4 pb-12 pt-18 lg:px-8 lg:pb-12 lg:pt-6 print:p-0">
          <div className="mx-auto max-w-6xl space-y-5 sm:space-y-6 print:max-w-none print:space-y-0">
            {/* Kartu Profil Ringkas Desktop (hanya tampil di halaman selain Dashboard & Profile) */}
            {showDesktopProfileCard && (
              <section
                aria-label="Ringkasan Profil Siswa"
                className="hidden lg:flex bg-white rounded-2xl border border-slate-200/80 px-5 py-4 shadow-xs items-center justify-between gap-4 print:hidden"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <Link
                    href="/profile"
                    className="relative h-12 w-12 rounded-2xl overflow-hidden border-2 border-emerald-600/80 bg-emerald-50 flex items-center justify-center shrink-0 shadow-2xs"
                  >
                    {profile?.avatar ? (
                      <img src={profile.avatar} alt={nama} className="h-full w-full object-cover" />
                    ) : (
                      <span className="text-sm font-extrabold text-emerald-800">{inisial}</span>
                    )}
                  </Link>

                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2">
                      <p className="text-base font-bold text-slate-900 truncate">{nama}</p>
                      {profile?.nisn && (
                        <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 text-[10px] font-semibold">
                          NISN {profile.nisn}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2.5 text-xs text-slate-500">
                      <span className="inline-flex items-center gap-1.5 truncate">
                        <GraduationCap className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        <span className="truncate">{kelasJurusan || "Siswa SMKN 2 Pekanbaru"}</span>
                      </span>
                      <span className="text-slate-300">&bull;</span>
                      <span className="inline-flex items-center gap-1.5 truncate">
                        <Building2 className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                        <span className="truncate font-medium text-slate-700">
                          {perusahaan || "Belum ditempatkan di DUDI"}
                        </span>
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-semibold ${
                      perusahaan
                        ? "bg-emerald-50 text-emerald-700 border border-emerald-200/70"
                        : "bg-amber-50 text-amber-700 border border-amber-200/70"
                    }`}
                  >
                    <UserCheck className="w-3.5 h-3.5" />
                    {perusahaan ? "PKL Aktif" : "Menunggu Penempatan"}
                  </span>

                  <button
                    type="button"
                    onClick={handleBell}
                    aria-label={adaNotif ? "Notifikasi: ada yang belum diisi hari ini" : "Notifikasi"}
                    className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 transition-colors cursor-pointer"
                  >
                    <Bell className="w-4 h-4" />
                    {adaNotif && (
                      <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-rose-600 ring-2 ring-white" />
                    )}
                  </button>

                  <Link
                    href="/profile"
                    className="inline-flex items-center gap-1 rounded-xl bg-slate-100 hover:bg-emerald-50 px-3.5 py-2 text-xs font-bold text-slate-700 hover:text-emerald-700 transition-colors"
                  >
                    <span>Detail Profil</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </section>
            )}

            {children ?? <Outlet />}
          </div>
        </main>
      </div>
    </div>
  );
}
