import React, { useState } from "react";
import { Clock, Eye } from "lucide-react";
import { STATUS, formatLongDate } from "../../utils/attendance";
import { formatLateDuration } from "../../hooks/useAttendance";
import AttendanceProofModal from "./AttendanceProofModal";
import AuthImage from "./AuthImage";

function AttendanceHistory({ history, limit }) {
  const [selectedProof, setSelectedProof] = useState(null);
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
                onClick={() => rec.status !== "ALPA" && setSelectedProof({ key, rec })}
                className={`w-full p-3.5 bg-white rounded-2xl border border-slate-200 flex items-center justify-between gap-3 shadow-sm transition ${
                  rec.status !== "ALPA" ? "cursor-pointer hover:border-emerald-300" : ""
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  {rec.photo || rec.pulang?.photo ? (
                  <div className="w-12 h-12 rounded-xl overflow-hidden shrink-0 border border-slate-200">
                    <AuthImage src={rec.photo || rec.pulang?.photo} alt="Foto absensi" className="w-full h-full object-cover" />
                  </div>
                  ) : (
                    <div className={`p-2.5 rounded-xl shrink-0 ${STATUS[rec.status]?.badge || "bg-slate-100 text-slate-600"}`}>
                      <Clock className="w-5 h-5" />
                    </div>
                  )}

                  <div className="min-w-0">
                    <h4 className="text-xs sm:text-sm font-bold text-slate-800">
                      {rec.status === "ALPA" ? "Tidak Hadir - ALPA" : !rec.time && rec.pulang?.time ? "Absen Pulang (Lupa Masuk)" : `Absen Masuk - ${rec.status}`}
                    </h4>
                    <p className="text-[10px] sm:text-xs text-slate-400 truncate">
                      {formatLongDate(key)} • {rec.time ? `Masuk ${rec.time} WIB` : "Tidak absen"}
                      {rec.pulang?.time ? ` • Pulang ${rec.pulang.time} WIB` : ""}
                    </p>
                    {rec.menitTerlambat > 0 && (
                      <p className="mt-1 text-[11px] font-semibold text-amber-700">
                        Terlambat {formatLateDuration(rec.menitTerlambat)}
                      </p>
                    )}
                    {rec.note && (
                      <p className="mt-1 text-[11px] text-slate-500 italic line-clamp-2">“{rec.note}”</p>
                    )}
                  </div>
                </div>

                <div className="flex flex-col items-end gap-1.5 shrink-0">
                  <span className={`px-2.5 py-1 font-bold text-[10px] rounded-lg ${STATUS[rec.status]?.badge || "bg-slate-100 text-slate-600"}`}>
                    {rec.status}
                  </span>
                  {rec.status === "ALPA" ? (
                    <span className="text-xs font-medium text-slate-300">-</span>
                  ) : (
                    <span className="text-[10px] font-bold text-emerald-700 inline-flex items-center gap-1">
                      <Eye className="w-3 h-3" /> Bukti
                    </span>
                  )}
                </div>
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
                  <th className="py-3 px-4 text-center">Bukti Kehadiran</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map(([key, rec]) => (
                  <tr key={key} className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-3 px-4 font-semibold text-slate-800 whitespace-nowrap">
                      {formatLongDate(key)}
                    </td>
                    <td className="py-3 px-4 text-slate-500 whitespace-nowrap font-medium">
                      {rec.time || rec.pulang?.time ? (
                      <div className="space-y-0.5">
                        <p>{rec.time ? `Masuk: ${rec.time} WIB` : "Masuk: Tidak absen"}</p>
                        {rec.pulang?.time && (
                          <p className="text-[11px] text-emerald-700 font-semibold">
                            Pulang: {rec.pulang.time} WIB
                          </p>
                        )}
                      </div>
                    ) : (
                      "Tidak absen"
                    )}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className={`px-2.5 py-1 font-bold text-[11px] rounded-lg inline-block ${STATUS[rec.status]?.badge || "bg-slate-100 text-slate-600"}`}>
                      {rec.status}
                    </span>
                    {rec.status === "HADIR" && !rec.time && (
                      <span className="px-2 py-0.5 font-bold text-[10px] rounded-lg bg-amber-100 text-amber-800">
                        Lupa Masuk
                      </span>
                    )}
                    {rec.pulang?.telat && (
                        <span className="px-2 py-0.5 font-bold text-[10px] rounded-lg bg-amber-100 text-amber-800">
                          {rec.pulang.menitTelat > 0
                            ? `Pulang Telat ${formatLateDuration(rec.pulang.menitTelat)}`
                            : "Pulang Telat"}
                        </span>
                      )}
                  </div>
                </td>
                    <td className="py-3 px-4 text-slate-600 max-w-xs">
                      {rec.menitTerlambat > 0 || rec.note ? (
                        <div className="space-y-1">
                          {rec.menitTerlambat > 0 && (
                            <span className="inline-block rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-700">
                              Terlambat {formatLateDuration(rec.menitTerlambat)}
                            </span>
                          )}
                          {rec.note && (
                            <p className="text-xs text-slate-600 truncate">“{rec.note}”</p>
                          )}
                        </div>
                      ) : (
                        <span className="text-slate-300">-</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-center">
                      {rec.status === "ALPA" ? (
                        <span className="text-slate-300">-</span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setSelectedProof({ key, rec })}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-lg transition-colors cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Lihat Bukti</span>
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      <AttendanceProofModal
        open={Boolean(selectedProof)}
        onClose={() => setSelectedProof(null)}
        dateKey={selectedProof?.key}
        record={selectedProof?.rec}
      />
    </section>
  );
}

export default AttendanceHistory;