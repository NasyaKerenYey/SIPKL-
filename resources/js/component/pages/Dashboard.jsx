import React, { useEffect, useRef, useState } from "react";
import { useNavigate } from '../../utils/router';
import { Bell, Menu, X } from "lucide-react";
import Sidebar from "../layout/Sidebar";
import Logosipkl from "../../assets/logo sipkl.png";
import useAttendance from "../../hooks/useAttendance";
import AttendanceBanner from "../attendance/AttendanceBanner";
import AttendanceModal from "../attendance/AttendanceModal";
import AttendanceSummary from "../attendance/AttendanceSummary";
import AttendanceHistory from "../attendance/AttendanceHistory";
import { SAVE_ERRORS } from "../../utils/attendance";
import useProfile from "../../hooks/useProfile";
import Banner from "../../assets/bannerskanda.png";
import BannerM from "../../assets/bannerm.png";

function Donut({ percent, label, color }) {
  return (
    <div className="flex flex-col items-center gap-2 group">
      <div className="relative w-16 h-16 sm:w-20 sm:h-20 xl:w-24 xl:h-24 flex items-center justify-center transition-transform group-hover:scale-110">
        <svg className="w-full h-full -rotate-90" viewBox="0 0 36 36">
          <path className="text-slate-100" strokeWidth="4" stroke="currentColor" fill="none" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" />
          <path className={color} strokeDasharray={`${percent}, 100`} strokeWidth="4" strokeLinecap="round" stroke="currentColor" fill="none" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" />
        </svg>
        <span className="absolute font-black text-xs sm:text-base xl:text-lg text-slate-900">{percent}%</span>
      </div>
      <span className="text-[10px] sm:text-xs font-bold text-slate-800 tracking-wider">{label}</span>
    </div>
  );
}

function Dashboard() {
  const navigate = useNavigate();
  const { profile } = useProfile();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [showAbsenModal, setShowAbsenModal] = useState(false);

  const BANNERS = [
  { src: Banner, mobileSrc: BannerM, alt: "Selamat datang di SIPKL" },
];
  const {
    now, todayRecord, isSunday, canFillToday,
    stats, attendancePercent, weekDays, history, saveAttendance,
  } = useAttendance();

  // Toast
  const [toast, setToast] = useState({ show: false, message: "" });
  const toastTimer = useRef(null);
  useEffect(() => () => clearTimeout(toastTimer.current), []);
  const showToast = (message) => {
    clearTimeout(toastTimer.current);
    setToast({ show: true, message });
    toastTimer.current = setTimeout(() => setToast((t) => ({ ...t, show: false })), 3000);
  };

  const handleSave = (data) => {
  const result = saveAttendance(data);

  if (result.ok) {
    setShowAbsenModal(false);
    showToast(`Absensi berhasil dicatat: ${data.status}`);
    return;
  }

  showToast(SAVE_ERRORS[result.reason] ?? "Gagal menyimpan absensi.");
  // Kalau sudah diisi / hari Minggu, tidak ada gunanya modal tetap terbuka
  if (result.reason === "filled" || result.reason === "sunday") setShowAbsenModal(false);
};

  const handleBell = () =>
    showToast(canFillToday ? "Kamu belum mengisi absensi hari ini." : "Tidak ada notifikasi baru hari ini.");

  return (
    <div className="min-h-screen w-full bg-slate-100 font-poppins text-slate-800">
      {/* TOAST */}
      <div
        role="status"
        aria-live="polite"
        className={`fixed top-4 right-4 left-4 sm:left-auto z-[70] transition-all duration-300 ${
          toast.show ? "opacity-100 translate-y-0" : "opacity-0 -translate-y-4 pointer-events-none"
        }`}
      >
        <div className="bg-slate-900 text-white px-4 py-3 rounded-2xl shadow-xl flex items-center gap-3 sm:w-fit sm:ml-auto">
          <Bell className="w-5 h-5 text-emerald-400 shrink-0" />
          <span className="text-xs font-medium">{toast.message}</span>
        </div>
      </div>

      {/* OVERLAY MOBILE/TABLET */}
      {isSidebarOpen && (
        <div
          className="fixed inset-0 bg-slate-900/40 z-30 lg:hidden backdrop-blur-sm"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      <Sidebar isOpen={isSidebarOpen} onClose={() => setIsSidebarOpen(false)} />

      <div className="lg:pl-24">
        <main className="w-full max-w-6xl mx-auto p-4 sm:p-6 lg:p-8 space-y-5 sm:space-y-6">
          {/* HEADER */}
          <header className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setIsSidebarOpen((v) => !v)}
                aria-label="Buka menu"
                className="p-2 text-slate-700 hover:text-emerald-700 lg:hidden rounded-xl bg-white shadow-sm border border-slate-200 cursor-pointer transition-all active:scale-95"
              >
                {isSidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
              <img src={Logosipkl} alt="SIPKL Logo" className="h-8 sm:h-10 w-auto object-contain" />
            </div>

            <div className="flex items-center gap-3 sm:gap-4">
              <button
                onClick={handleBell}
                aria-label="Notifikasi"
                className="relative p-2 bg-white rounded-full border border-slate-200 shadow-sm cursor-pointer hover:bg-slate-50 transition-all active:scale-95"
              >
                <Bell className="w-5 h-5 sm:w-6 sm:h-6 text-slate-700" />
                {canFillToday && (
                  <span className="absolute top-1 right-1 w-2.5 h-2.5 bg-red-600 rounded-full border-2 border-white animate-pulse" />
                )}
              </button>

              <button
                onClick={() => navigate("/profile")}
                aria-label="Buka profil"
                className="w-9 h-9 sm:w-11 sm:h-11 rounded-full overflow-hidden border-2 border-emerald-600 shadow-sm cursor-pointer hover:opacity-90 transition-opacity"
              >
                <img
  src={profile.avatar}
  alt="Foto profil"
  className="w-full h-full object-cover"
/>
              </button>
            </div>
          </header>

          {/* WELCOME + HERO */}
          <section className="space-y-3">
            <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold text-center text-slate-900">
              WELCOME! Nasyava Ivana
            </h1>
          <picture>
  {/* Layar kecil (< 640px) memakai versi mobile */}
  <source media="(max-width: 639px)" srcSet={BannerM} />
  <img
    src={Banner}
    alt="Selamat datang di SIPKL"
    className="w-full aspect-[16/9] sm:aspect-[2/1] lg:aspect-[16/5] max-h-[420px] object-cover rounded-2xl sm:rounded-3xl shadow-sm"
  />
</picture>
          </section>

          {/* ABSENSI */}
          <AttendanceBanner
            todayRecord={todayRecord}
            isSunday={isSunday}
            onFill={() => setShowAbsenModal(true)}
          />

          <div className="grid grid-cols-1 xl:grid-cols-3 gap-5 sm:gap-6">
            <div className="xl:col-span-2">
              <AttendanceSummary now={now} weekDays={weekDays} stats={stats} />
            </div>

            <section className="bg-white p-4 sm:p-6 rounded-2xl sm:rounded-3xl shadow-sm border border-slate-100 grid grid-cols-3 gap-2 sm:gap-4 content-center text-center">
              <Donut percent={attendancePercent} label="ABSENSI" color="text-emerald-500" />
              {/* Jurnal & Tugas masih placeholder sampai ada datanya */}
              <Donut percent={53} label="JURNAL" color="text-sky-400" />
              <Donut percent={70} label="TUGAS" color="text-purple-300" />
            </section>
          </div>

          <AttendanceHistory history={history} limit={4} />
        </main>
      </div>

      <AttendanceModal
        open={showAbsenModal}
        onClose={() => setShowAbsenModal(false)}
        onSave={handleSave}
      />
    </div>
  );
}

export default Dashboard;