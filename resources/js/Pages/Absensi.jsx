import React, { useEffect, useRef, useState } from "react";
import { Bell, Menu, X } from "lucide-react";
import useAttendance from "../hooks/useAttendance";
import useProfile from "../hooks/useProfile";
import AttendanceBanner from "../component/attendance/AttendanceBanner";
import AttendanceModal from "../component/attendance/AttendanceModal";
import ClockOutModal from "../component/attendance/ClockOutModal";
import AttendanceSummary from "../component/attendance/AttendanceSummary";
import AttendanceMonthlyTable from "../component/attendance/AttendanceMonthlyTable";
import AttendanceHistory from "../component/attendance/AttendanceHistory";
import {
  ERROR_MESSAGES,
  officeFromPenempatan,
  scheduleFromPenempatan,
} from "../utils/attendanceRules";

function Absensi() {
    const [showAbsenModal, setShowAbsenModal] = useState(false);
  const [showClockOutModal, setShowClockOutModal] = useState(false);

  const { profile } = useProfile();
  const { now, todayRecord, isSunday, stats, weekDays, history, saveAttendance, saveClockOut } = useAttendance({
    schedule: scheduleFromPenempatan(profile?.penempatan),
    office: officeFromPenempatan(profile?.penempatan),
  });

  // Toast
  const [toast, setToast] = useState({ show: false, message: "" });
  const toastTimer = useRef(null);
  useEffect(() => () => clearTimeout(toastTimer.current), []);
  const showToast = (message) => {
    clearTimeout(toastTimer.current);
    setToast({ show: true, message });
    toastTimer.current = setTimeout(() => setToast((t) => ({ ...t, show: false })), 3000);
  };

  // Sama dengan Dashboard: modal mengirim objek `data` (berisi status, dan nanti foto, lokasi, dll).
  // String lama tetap diterima supaya tidak error kalau modalnya belum diperbarui.
  const handleSave = async (payload) => {
    const data = typeof payload === "string" ? { status: payload } : payload;
    const result = await saveAttendance(data);

    if (result.ok) {
      setShowAbsenModal(false);
      showToast(
        `Absensi berhasil dicatat: ${data.status}${
          result.menitTerlambat ? ` (terlambat ${result.menitTerlambat} menit)` : ""
        }`
      );
      return;
    }

    // Pesan dari server (lebih spesifik) diutamakan
    showToast(result.message ?? ERROR_MESSAGES[result.reason] ?? "Gagal menyimpan absensi.");
    if (["filled", "sunday", "outside"].includes(result.reason)) setShowAbsenModal(false);
  };

  return (
    <div>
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
      <div className="space-y-5 sm:space-y-6">
          {/* HEADER */}
          <header className="flex items-center gap-3">
            <div className="min-w-0">
              <h1 className="text-xl sm:text-2xl font-bold text-slate-900 truncate">Absensi</h1>
              <p className="text-xs text-slate-500 mt-0.5 truncate">
                Isi absensi harian dan pantau kehadiranmu selama PKL.
              </p>
            </div>
          </header>

          {/* ABSENSI HARI INI */}
          <AttendanceBanner
            todayRecord={todayRecord}
            isSunday={isSunday}
            onFill={() => setShowAbsenModal(true)}
            onClockOut={() => setShowClockOutModal(true)}
          />

          <AttendanceSummary now={now} weekDays={weekDays} stats={stats} />

          {/* REKAP PER BULAN: dari bulan mulai sampai bulan selesai PKL */}
          <AttendanceMonthlyTable history={history} />

          {/* Tanpa prop limit = semua riwayat tampil */}
          <AttendanceHistory history={history} />
      </div>

      <AttendanceModal
        open={showAbsenModal}
        schedule={scheduleFromPenempatan(profile?.penempatan)}
        onClose={() => setShowAbsenModal(false)}
        onSave={handleSave}
      />

      <ClockOutModal
        open={showClockOutModal}
        todayRecord={todayRecord}
        onClose={() => setShowClockOutModal(false)}
        onSave={async (payload) => {
          const result = await saveClockOut(payload);
          if (result.ok) {
            setShowClockOutModal(false);
            showToast(
              result.early
                ? "Pengajuan pulang cepat terkirim dan menunggu persetujuan mentor."
                : "Absen pulang berhasil dicatat."
            );
            return;
          }
          showToast(result.message ?? ERROR_MESSAGES[result.reason] ?? "Gagal memproses absen pulang.");
        }}
      />
    </div>
  );
}

export default Absensi;