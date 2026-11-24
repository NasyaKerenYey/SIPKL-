import React, { useEffect, useRef, useState } from "react";
import { Bell, Menu, X } from "lucide-react";
import Sidebar from "../layout/Sidebar";
import useAttendance from "../../hooks/useAttendance";
import AttendanceBanner from "../attendance/AttendanceBanner";
import AttendanceModal from "../attendance/AttendanceModal";
import AttendanceSummary from "../attendance/AttendanceSummary";
import AttendanceHistory from "../attendance/AttendanceHistory";

function Absensi() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [showAbsenModal, setShowAbsenModal] = useState(false);

  const { now, todayRecord, isSunday, stats, weekDays, history, saveAttendance } = useAttendance();

  // Toast
  const [toast, setToast] = useState({ show: false, message: "" });
  const toastTimer = useRef(null);
  useEffect(() => () => clearTimeout(toastTimer.current), []);
  const showToast = (message) => {
    clearTimeout(toastTimer.current);
    setToast({ show: true, message });
    toastTimer.current = setTimeout(() => setToast((t) => ({ ...t, show: false })), 3000);
  };

  const handleSave = (status) => {
    const result = saveAttendance(status);
    setShowAbsenModal(false);
    if (result.ok) showToast(`Absensi berhasil dicatat: ${status}`);
    else if (result.reason === "filled") showToast("Absensi hari ini sudah diisi dan tidak bisa diubah.");
    else if (result.reason === "sunday") showToast("Hari Minggu tidak ada absensi.");
  };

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
          <header className="flex items-center gap-3">
            <button
              onClick={() => setIsSidebarOpen((v) => !v)}
              aria-label="Buka menu"
              className="p-2 text-slate-700 hover:text-emerald-700 lg:hidden rounded-xl bg-white shadow-sm border border-slate-200 cursor-pointer transition-all active:scale-95"
            >
              {isSidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900">Absensi</h1>
          </header>

          <AttendanceBanner
            todayRecord={todayRecord}
            isSunday={isSunday}
            onFill={() => setShowAbsenModal(true)}
          />

          <AttendanceSummary now={now} weekDays={weekDays} stats={stats} />

          {/* Tanpa prop limit = semua riwayat tampil */}
          <AttendanceHistory history={history} />
        </main>
      </div>

      <AttendanceModal
        open={showAbsenModal}
        now={now}
        onClose={() => setShowAbsenModal(false)}
        onSave={handleSave}
      />
    </div>
  );
}

export default Absensi;