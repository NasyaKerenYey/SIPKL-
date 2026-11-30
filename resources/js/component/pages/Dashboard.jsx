import React, { useEffect, useRef, useState } from "react";
import { useNavigate } from '../../utils/router';
import { Bell, Building2, Clock, GraduationCap, Menu, UserCheck, X } from "lucide-react";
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

const getInitials = (name) => {
  const parts = String(name || "Siswa").trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "SP";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
};

function Dashboard() {
  const navigate = useNavigate();
  const { profile } = useProfile();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [showAbsenModal, setShowAbsenModal] = useState(false);

  const {
    now, todayRecord, isSunday, canFillToday,
    stats, attendancePercent, weekDays, history, saveAttendance,
  } = useAttendance();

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
    if (result.reason === "filled" || result.reason === "sunday") setShowAbsenModal(false);
  };

  const handleBell = () =>
    showToast(canFillToday ? "Kamu belum mengisi absensi hari ini." : "Tidak ada notifikasi baru hari ini.");

  const instansi = profile.penempatan;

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
            type="button"
            onClick={() => navigate("/profile")}
            aria-label="Buka profil"
            className="w-9 h-9 sm:w-11 sm:h-11 rounded-full overflow-hidden border-2 border-emerald-600 shadow-sm cursor-pointer hover:opacity-90 transition-opacity flex items-center justify-center bg-emerald-700 text-white text-xs sm:text-sm font-bold shrink-0"
          >
            {profile?.avatar ? (
              <img
                src={profile.avatar}
                alt="Foto profil"
                className="w-full h-full object-cover"
              />
            ) : (
              <span>{getInitials(profile?.name)}</span>
            )}
          </button>
            </div>
          </header>

          {/* WELCOME + HERO */}
          <section className="space-y-3">
            <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold text-center text-slate-900">
              WELCOME! {profile.name || "Siswa PKL"}
            </h1>
            <picture>
              <source media="(max-width: 639px)" srcSet={BannerM} />
              <img
                src={Banner}
                alt="Selamat datang di SIPKL"
                className="w-full aspect-[16/9] sm:aspect-[2/1] lg:aspect-[16/5] max-h-[420px] object-cover rounded-2xl sm:rounded-3xl shadow-sm"
              />
            </picture>
          </section>

          {/* RINGKASAN INSTANSI PKL AKTIF */}
          {instansi ? (
            <section className="bg-white p-4 sm:p-5 rounded-2xl sm:rounded-3xl shadow-sm border border-slate-100 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
              <div className="flex items-start gap-2.5 p-2.5 rounded-2xl bg-slate-50">
                <Building2 className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />
                <div className="min-w-0">
                  <p className="text-[11px] text-slate-400 font-medium">Instansi PKL</p>
                  <p className="font-bold text-slate-800 truncate">{instansi.perusahaan}</p>
                  <p className="text-[10px] text-slate-500 truncate">{instansi.alamat}</p>
                </div>
              </div>

              <div className="flex items-start gap-2.5 p-2.5 rounded-2xl bg-slate-50">
                <Clock className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <div className="min-w-0">
                  <p className="text-[11px] text-slate-400 font-medium">Jadwal Kerja ({instansi.mode})</p>
                  <p className="font-bold text-slate-800">{instansi.jamMasuk} – {instansi.jamPulang} WIB</p>
                  <p className="text-[10px] text-slate-500 truncate">{instansi.hariKerja}</p>
                </div>
              </div>

              <div className="flex items-start gap-2.5 p-2.5 rounded-2xl bg-slate-50">
                <UserCheck className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
                <div className="min-w-0">
                  <p className="text-[11px] text-slate-400 font-medium">Mentor Industri</p>
                  <p className="font-bold text-slate-800 truncate">{instansi.mentor}</p>
                  <p className="text-[10px] text-slate-500">Pembimbing Lapangan</p>
                </div>
              </div>

              <div className="flex items-start gap-2.5 p-2.5 rounded-2xl bg-slate-50">
                <GraduationCap className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <div className="min-w-0">
                  <p className="text-[11px] text-slate-400 font-medium">Guru Pembimbing</p>
                  <p className="font-bold text-slate-800 truncate">{instansi.guru}</p>
                  <p className="text-[10px] text-slate-500">{instansi.tahunAjaran}</p>
                </div>
              </div>
            </section>
          ) : (
            <section className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-800">
              Penempatan instansi PKL kamu sedang diproses oleh Admin Pokja PKL. Detail perusahaan, jadwal kerja, dan pembimbing akan tampil otomatis di sini.
            </section>
          )}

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
              <Donut
                percent={Number(profile.dashboardStats?.journal_percent ?? 0)}
                label="JURNAL"
                color="text-sky-400"
              />
              <Donut
                percent={Number(profile.dashboardStats?.task_percent ?? 0)}
                label="TUGAS"
                color="text-purple-300"
              />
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
