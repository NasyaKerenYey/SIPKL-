import React from "react";
import { CheckCircle2, XCircle } from "lucide-react";
import { DAYS, MONTHS, STATUS, pad } from "../../utils/attendance";

function AttendanceSummary({ now, weekDays, stats }) {
  return (
    <section className="bg-white p-4 sm:p-6 lg:p-7 rounded-2xl sm:rounded-3xl shadow-sm border border-slate-100 flex flex-col md:flex-row justify-between gap-6">
      <div className="flex-1 min-w-0 space-y-4">
        <div className="flex items-center gap-3.5">
          <span className="text-4xl sm:text-5xl font-black text-slate-900 leading-none tracking-tight tabular-nums">
            {pad(now.getDate())}
          </span>
          <div className="flex flex-col justify-center">
            <h3 className="font-extrabold text-sm sm:text-base text-slate-900 leading-none uppercase tracking-wide">
              {DAYS[now.getDay()]}
            </h3>
            <p className="text-[11px] font-semibold text-slate-400 leading-none uppercase tracking-wider mt-1.5">
              {MONTHS[now.getMonth()]} {now.getFullYear()}
            </p>
          </div>
        </div>

        <div className="space-y-2">
          <p className="text-xs font-bold text-slate-800">Status minggu ini</p>
          <div className="flex items-center gap-3 sm:gap-4 overflow-x-auto pb-1">
            {weekDays.map(({ label, record, isToday }) => {
              const isAlpa = record?.status === "ALPA";
              return (
                <div key={label} className="flex flex-col items-center gap-1 shrink-0 text-[10px] font-bold">
                  <span
                    className={
                      isToday
                        ? "text-emerald-700"
                        : isAlpa
                        ? "text-rose-600"
                        : record
                        ? "text-slate-800"
                        : "text-slate-400"
                    }
                  >
                    {label}
                  </span>
                  {record ? (
                    isAlpa ? (
                      <XCircle
                        aria-label="Alpa (Tidak absen)"
                        className="w-5 h-5 text-rose-500 fill-rose-100"
                      />
                    ) : (
                      <CheckCircle2 className={`w-5 h-5 ${STATUS[record.status].check}`} />
                    )
                  ) : (
                    <div className={`w-5 h-5 rounded-full border-2 ${isToday ? "border-emerald-400" : "border-slate-200"}`} />
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-4 md:grid-cols-2 gap-2.5 sm:gap-3 w-full md:w-56 xl:w-64 shrink-0">
        {Object.keys(STATUS).map((key) => (
          <div
            key={key}
            className={`${STATUS[key].box} p-3 rounded-2xl text-center flex flex-col justify-center transition-transform hover:scale-105`}
          >
            <span className={`text-[10px] sm:text-xs font-semibold ${STATUS[key].text}`}>{key}</span>
            <span className={`text-xl sm:text-2xl font-bold ${STATUS[key].text}`}>{stats[key]}</span>
          </div>
        ))}
      </div>
    </section>
  );
}

export default AttendanceSummary;