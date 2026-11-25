import React from "react";
import { CalendarCheck, CalendarClock, Lock } from "lucide-react";

function AttendanceBanner({ todayRecord, isSunday, onFill }) {
  if (todayRecord) {
    return (
      <div className="w-full bg-emerald-500 text-white px-4 sm:px-6 py-3.5 sm:py-4 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3 font-semibold text-xs sm:text-sm shadow-md min-h-[48px]">
        <div className="flex items-center gap-2">
          <Lock className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" />
          <span className="leading-snug">Sudah mengisi absensi hari ini ({todayRecord.time} WIB)</span>
        </div>
        <span className="bg-emerald-700/60 px-3 py-1 rounded-lg text-[10px] sm:text-xs font-bold tracking-wider self-start sm:self-auto shrink-0">
          {todayRecord.status}
        </span>
      </div>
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