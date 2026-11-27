import React, { useState } from "react";
import { CalendarCheck, CalendarClock, Eye, Lock, LogOut } from "lucide-react";
import { toKey } from "../../utils/attendance";
import { serverNow } from "../../utils/serverClock";
import AttendanceProofModal from "./AttendanceProofModal";

function AttendanceBanner({ todayRecord, isSunday, onFill, onClockOut }) {
  const [showProof, setShowProof] = useState(false);

  if (todayRecord) {
    const canClockOut = todayRecord.status === "HADIR" && !todayRecord.pulang && Boolean(onClockOut);
    const timeLabel = todayRecord.pulang?.time
      ? `Masuk ${todayRecord.time} • Pulang ${todayRecord.pulang.time} WIB`
      : todayRecord.time
        ? `${todayRecord.time} WIB`
        : todayRecord.verifikasi || "Tercatat";

    return (
      <>
        <div className="w-full bg-emerald-500 text-white px-4 sm:px-6 py-3.5 sm:py-4 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3 font-semibold text-xs sm:text-sm shadow-md min-h-[48px]">
          <div className="flex items-center gap-2">
            <Lock className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" />
            <span className="leading-snug">
              Sudah mengisi absensi hari ini ({timeLabel})
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto shrink-0">
            {canClockOut && (
              <button
                type="button"
                onClick={onClockOut}
                className="inline-flex items-center gap-1.5 bg-amber-400 text-slate-900 hover:bg-amber-300 px-3 py-1.5 rounded-xl text-[11px] sm:text-xs font-extrabold shadow-xs transition cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Absen Pulang</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowProof(true)}
              className="inline-flex items-center gap-1.5 bg-white text-emerald-800 hover:bg-emerald-50 px-3 py-1.5 rounded-xl text-[11px] sm:text-xs font-bold shadow-xs transition cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>Lihat Bukti Kehadiran</span>
            </button>
            <span className="bg-emerald-700/60 px-3 py-1.5 rounded-xl text-[10px] sm:text-xs font-bold tracking-wider">
              {todayRecord.status}
            </span>
          </div>
        </div>

        <AttendanceProofModal
          open={showProof}
          onClose={() => setShowProof(false)}
          dateKey={toKey(serverNow())}
          record={todayRecord}
        />
      </>
    );
  }

  if (isSunday) {
    return (
      <div className="w-full bg-slate-200 text-slate-600 px-4 sm:px-6 py-3.5 sm:py-4 rounded-2xl flex items-center gap-2 font-semibold text-xs sm:text-sm min-h-[48px]">
        <CalendarClock className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" />
        <span>Hari Minggu tidak ada absensi</span>
      </div>
    );
  }

  return (
    <button
      onClick={onFill}
      className="w-full bg-amber-500 hover:bg-amber-600 text-white px-4 sm:px-6 py-3.5 sm:py-4 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3 font-semibold text-xs sm:text-sm shadow-md cursor-pointer transition-all hover:scale-[1.01] active:scale-[0.99] text-left min-h-[48px]"
    >
      <div className="flex items-center gap-2">
        <CalendarCheck className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" />
        <span className="leading-snug">Kamu belum mengisi absensi hari ini (klik untuk mengisi)</span>
      </div>
      <span className="bg-amber-700/50 px-3 py-1 rounded-lg text-[10px] sm:text-xs font-bold tracking-wider self-start sm:self-auto shrink-0">
        BELUM
      </span>
    </button>
  );
}

export default AttendanceBanner;
