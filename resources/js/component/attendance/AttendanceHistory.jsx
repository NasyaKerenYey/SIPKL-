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
        <>
          {/* TAMPILAN MOBILE: KARTU (md:hidden) */}
          <div className="md:hidden space-y-2.5">
            {items.map(([key, rec]) => (
              <div
                key={key}
                className="w-full p-3.5 bg-white rounded-2xl border border-slate-200 flex items-center justify-between gap-3 shadow-sm"
              >
                <div className="flex items-center gap-3 min-w-0">
                  {rec.photo ? (
                    <button
                      onClick={() => setPreview({ src: rec.photo, title: `${rec.status} • ${formatLongDate(key)}` })}
                      aria-label="Lihat foto"
                      className="w-12 h-12 rounded-xl overflow-hidden shrink-0 border border-slate-200 cursor-pointer hover:opacity-90 min-h-[44px] min-w-[44px]"
                    >
                      <img src={rec.photo} alt="Foto absensi" className="w-full h-full object-cover" />
                    </button>
                  ) : (
                    <div className={`p-2.5 rounded-xl shrink-0 ${STATUS[rec.status]?.badge || 'bg-slate-100 text-slate-600'}`}>
                      <Clock className="w-5 h-5" />
                    </div>
                  )}

                  <div className="min-w-0">
                    <h4 className="text-xs sm:text-sm font-bold text-slate-800">{rec.status === "ALPA" ? "Tidak Hadir - ALPA" : `Absen Masuk - ${rec.status}`}</h4>
                    <p className="text-[10px] sm:text-xs text-slate-400 truncate">
                      {formatLongDate(key)} • {rec.time ? `${rec.time ? `${rec.time} WIB` : "Tidak absen"}` : "Tidak absen"}
                    </p>
                    {rec.note && (
                      <p className="mt-1 text-[11px] text-slate-500 italic line-clamp-2">“{rec.note}”</p>
                    )}
                  </div>
                </div>

                <span className={`px-2.5 py-1 font-bold text-[10px] rounded-lg shrink-0 ${STATUS[rec.status]?.badge || 'bg-slate-100 text-slate-600'}`}>
                  {rec.status}
                </span>
              </div>
            ))}
          </div>

          {/* TAMPILAN DESKTOP: TABEL RAPI (hidden md:block) */}
          <div className="hidden md:block overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/75 text-slate-500 font-bold uppercase text-[11px] tracking-wider">
                  <th className="py-3 px-4">Tanggal</th>
                  <th className="py-3 px-4">Waktu</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Keterangan / Catatan</th>
                  <th className="py-3 px-4 text-center">Foto Bukti</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map(([key, rec]) => (
                  <tr key={key} className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-3 px-4 font-semibold text-slate-800 whitespace-nowrap">
                      {formatLongDate(key)}
                    </td>
                    <td className="py-3 px-4 text-slate-500 whitespace-nowrap font-medium">
                      {rec.time ? `${rec.time} WIB` : "Tidak absen"}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span className={`px-2.5 py-1 font-bold text-[11px] rounded-lg inline-block ${STATUS[rec.status]?.badge || 'bg-slate-100 text-slate-600'}`}>
                        {rec.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-600 max-w-xs truncate">
                      {rec.note ? `“${rec.note}”` : <span className="text-slate-300">-</span>}
                    </td>
                    <td className="py-3 px-4 text-center">
                      {rec.photo ? (
                        <button
                          type="button"
                          onClick={() => setPreview({ src: rec.photo, title: `${rec.status} • ${formatLongDate(key)}` })}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-lg transition-colors cursor-pointer"
                        >
                          Lihat Foto
                        </button>
                      ) : (
                        <span className="text-slate-300">-</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {/* Lightbox foto */}
      {preview && (
        <div
          className="fixed inset-0 z-[65] bg-slate-900/60 flex flex-col items-center justify-center p-4 gap-3 cursor-pointer"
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