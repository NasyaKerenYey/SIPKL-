import React, { useState } from "react";
import { Clock } from "lucide-react";
import { STATUS, formatLongDate } from "../../utils/attendance";

function AttendanceHistory({ history, limit }) {
  const [preview, setPreview] = useState(null);
  const items = limit ? history.slice(0, limit) : history;

  return (
    <section className="space-y-3">
      <h3 className="text-base sm:text-lg font-bold text-slate-900">Riwayat Absensi</h3>

      {items.length === 0 ? (
        <div className="p-6 bg-white rounded-2xl border border-dashed border-slate-300 text-center text-xs sm:text-sm text-slate-400">
          Belum ada riwayat absensi.
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-2.5">
          {items.map(([key, rec]) => (
            <div
              key={key}
              className="w-full p-4 bg-white rounded-xl sm:rounded-2xl border border-slate-200 flex items-center justify-between gap-3 shadow-sm"
            >
              <div className="flex items-center gap-3 min-w-0">
                {rec.photo ? (
                  <button
                    onClick={() => setPreview({ src: rec.photo, title: `${rec.status} • ${formatLongDate(key)}` })}
                    aria-label="Lihat foto"
                    className="w-12 h-12 rounded-xl overflow-hidden shrink-0 border border-slate-200 cursor-pointer hover:opacity-90"
                  >
                    <img src={rec.photo} alt="Foto absensi" className="w-full h-full object-cover" />
                  </button>
                ) : (
                  <div className={`p-2.5 rounded-xl shrink-0 ${STATUS[rec.status].badge}`}>
                    <Clock className="w-5 h-5" />
                  </div>
                )}

                <div className="min-w-0">
                  <h4 className="text-xs sm:text-sm font-bold text-slate-800">Absen Masuk - {rec.status}</h4>
                  <p className="text-[10px] sm:text-xs text-slate-400 truncate">
                    {formatLongDate(key)} • {rec.time} WIB
                  </p>
                  {rec.note && (
                    <p className="mt-1 text-[11px] text-slate-500 italic line-clamp-2">“{rec.note}”</p>
                  )}
                </div>
              </div>

              <span className={`px-2.5 py-1 font-bold text-[10px] rounded-lg shrink-0 ${STATUS[rec.status].badge}`}>
                {rec.status}
              </span>
            </div>
          ))}
        </div>
      )}

      {/* Lightbox foto */}
      {preview && (
        <div
          className="fixed inset-0 z-[65] bg-slate-900/80 backdrop-blur-sm flex flex-col items-center justify-center p-4 gap-3 cursor-pointer"
          onClick={() => setPreview(null)}
        >
          <img src={preview.src} alt="Foto absensi" className="max-h-[75vh] max-w-full rounded-2xl shadow-2xl" />
          <p className="text-xs font-semibold text-white">{preview.title} • ketuk untuk menutup</p>
        </div>
      )}
    </section>
  );
}

export default AttendanceHistory;