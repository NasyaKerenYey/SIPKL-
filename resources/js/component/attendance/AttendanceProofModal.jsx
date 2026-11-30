import React, { useEffect } from "react";
import { createPortal } from "react-dom";
import {
  CheckCircle2,
  Clock,
  ExternalLink,
  FileText,
  ImageOff,
  MapPin,
  ShieldCheck,
  X,
  XCircle,
} from "lucide-react";
import { formatLateDuration } from "../../hooks/useAttendance";
import { STATUS, formatLongDate } from "../../utils/attendance";
import AuthImage from "./AuthImage";

function AttendanceProofModal({ open, onClose, dateKey, record }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === "Escape" && onClose();
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  if (!open || !record) return null;

  const isAlpa = record.status === "ALPA";
  const isHadir = record.status === "HADIR";
  const late = Number(record.menitTerlambat || 0);
  const loc = record.location;
  const hasCoords = loc && Number.isFinite(Number(loc.lat)) && Number.isFinite(Number(loc.lng));
  const mapUrl = hasCoords
    ? `https://www.google.com/maps?q=${Number(loc.lat)},${Number(loc.lng)}`
    : null;

  const outPhoto = record.pulang?.photo || null;
  const outLoc = record.pulang?.location;
  const hasOutCoords =
    outLoc && Number.isFinite(Number(outLoc.lat)) && Number.isFinite(Number(outLoc.lng));
  const outMapUrl = hasOutCoords
    ? `https://www.google.com/maps?q=${Number(outLoc.lat)},${Number(outLoc.lng)}`
    : null;

  const content = (
    <div
      className="fixed inset-0 z-[75] bg-slate-900/65 backdrop-blur-[1px] flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="proof-modal-title"
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-3xl w-full max-w-md max-h-[90vh] overflow-y-auto shadow-2xl border border-slate-100 p-5 sm:p-6 space-y-4"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3.5">
          <div>
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-emerald-700">
              <ShieldCheck className="w-3.5 h-3.5" />
              Bukti Kehadiran PKL
            </span>
            <h3 id="proof-modal-title" className="text-base sm:text-lg font-extrabold text-slate-900 mt-0.5">
              {dateKey ? formatLongDate(dateKey) : "Detail Absensi"}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup bukti kehadiran"
            className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Foto Bukti Masuk & Pulang */}
        <div className={record.photo && outPhoto ? "grid grid-cols-1 sm:grid-cols-2 gap-2.5" : ""}>
          {(record.photo || !outPhoto) && (
          <div className="rounded-2xl overflow-hidden border border-slate-200 bg-slate-950 aspect-[4/3] flex items-center justify-center relative">
            {record.photo ? (
              <>
                <AuthImage
                  src={record.photo}
                  alt={`Bukti ${record.status}`}
                  className="w-full h-full object-cover"
                />
                <span className="absolute bottom-2.5 left-2.5 bg-slate-900/80 text-white text-[10px] font-semibold px-2.5 py-1 rounded-lg backdrop-blur-xs">
                  {isHadir ? "Selfie Masuk" : "Dokumen Bukti"} • {record.time || "-"} WIB
                </span>
              </>
            ) : (
              <div className="text-center px-6 py-8 text-slate-400 space-y-1.5">
                <ImageOff className="w-8 h-8 mx-auto text-slate-500" />
                <p className="text-xs font-semibold text-slate-300">
                  {isAlpa
                    ? "Tidak ada foto bukti (Tidak hadir)"
                    : record.adaFoto
                    ? "Foto tersimpan sebelum pratinjau lokal diaktifkan"
                    : "Foto bukti belum tersedia"}
                </p>
              </div>
            )}
          </div>

          )}


          {outPhoto && (
            <div className="rounded-2xl overflow-hidden border border-slate-200 bg-slate-950 aspect-[4/3] flex items-center justify-center relative">
              <AuthImage
                src={outPhoto}
                alt="Bukti Absen Pulang"
                className="w-full h-full object-cover"
              />
              <span className="absolute bottom-2.5 left-2.5 bg-emerald-950/85 text-emerald-100 text-[10px] font-semibold px-2.5 py-1 rounded-lg backdrop-blur-xs">
                Selfie Pulang • {record.pulang?.time || "-"} WIB
              </span>
            </div>
          )}
        </div>

        {/* Ringkasan Status */}
        <div className="bg-slate-50 rounded-2xl p-3.5 sm:p-4 space-y-3 border border-slate-100 text-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="text-slate-500 font-medium">Status Kehadiran</span>
            <div className="flex items-center gap-1.5">
              <span
                className={`px-2.5 py-1 rounded-lg font-bold text-[11px] ${
                  STATUS[record.status]?.badge || "bg-slate-200 text-slate-700"
                }`}
              >
                {record.status}
              </span>
              {isHadir && (
                <span
                  className={`px-2.5 py-1 rounded-lg font-bold text-[11px] ${
                    !record.time || late > 0
                      ? "bg-amber-100 text-amber-800"
                      : "bg-emerald-100 text-emerald-800"
                  }`}
                >
                  {!record.time
                    ? "Lupa Absen Masuk"
                    : late > 0
                      ? `Terlambat ${formatLateDuration(late)}`
                      : "Tepat Waktu"}
                </span>
              )}
          {isHadir && record.pulang?.telat && (
                <span className="px-2.5 py-1 rounded-lg font-bold text-[11px] bg-amber-100 text-amber-800">
                  {record.pulang.menitTelat > 0
                    ? `Pulang Telat ${formatLateDuration(record.pulang.menitTelat)}`
                    : "Pulang Telat"}
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 border-t border-slate-200/70 pt-2.5">
            <span className="text-slate-500 font-medium flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-slate-400" /> Waktu Absen Masuk
            </span>
            <span className="font-bold text-slate-800 tabular-nums">
              {record.time ? `${record.time} WIB` : "Tidak absen"}
            </span>
          </div>

          {record.pulang?.time && (
            <div className="flex items-center justify-between gap-2 border-t border-slate-200/70 pt-2.5">
              <span className="text-slate-500 font-medium flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" /> Waktu Absen Pulang
              </span>
              <span className="font-bold text-slate-800 tabular-nums">
                {record.pulang.time} WIB
                {record.pulang.cepat ? " (Pulang Cepat)" : record.pulang.telat ? (record.pulang.menitTelat > 0 ? ` (Pulang Telat ${formatLateDuration(record.pulang.menitTelat)})` : " (Pulang Telat)") : ""}
              </span>
            </div>
          )}

          {isHadir && (
            <div className="flex items-start justify-between gap-3 border-t border-slate-200/70 pt-2.5">
              <span className="text-slate-500 font-medium flex items-center gap-1.5 shrink-0">
                <MapPin className="w-3.5 h-3.5 text-emerald-600" /> Lokasi Masuk
              </span>
              <div className="text-right">
                {hasCoords ? (
                  <>
                    <p className="font-semibold text-slate-800 tabular-nums">
                      {Number(loc.lat).toFixed(5)}, {Number(loc.lng).toFixed(5)}
                    </p>
                    <div className="flex items-center justify-end gap-2 mt-0.5">
                      {loc.akurasi != null && (
                        <span className="text-[11px] text-slate-400">
                          Akurasi ±{loc.akurasi} m
                        </span>
                      )}
                      {loc.jarakM != null && (
                        <span className="text-[11px] text-slate-400">
                          Jarak {loc.jarakM} m
                        </span>
                      )}
                      <a
                        href={mapUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 hover:underline"
                      >
                        Buka Peta <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                  </>
                ) : (
                  <span className="text-slate-500 font-medium">Tercatat saat absen</span>
                )}
              </div>
            </div>
          )}

          {isHadir && hasOutCoords && (
            <div className="flex items-start justify-between gap-3 border-t border-slate-200/70 pt-2.5">
              <span className="text-slate-500 font-medium flex items-center gap-1.5 shrink-0">
                <MapPin className="w-3.5 h-3.5 text-sky-600" /> Lokasi Pulang
              </span>
              <div className="text-right">
                <p className="font-semibold text-slate-800 tabular-nums">
                  {Number(outLoc.lat).toFixed(5)}, {Number(outLoc.lng).toFixed(5)}
                </p>
                <div className="flex items-center justify-end gap-2 mt-0.5">
                  {outLoc.jarakM != null && (
                    <span className="text-[11px] text-slate-400">
                      Jarak {outLoc.jarakM} m
                    </span>
                  )}
                  <a
                    href={outMapUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 hover:underline"
                  >
                    Buka Peta <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </div>
            </div>
          )}

          {(record.jenis || record.note) && (
            <div className="border-t border-slate-200/70 pt-2.5 space-y-1">
              <span className="text-slate-500 font-medium flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5 text-slate-400" />
                {record.jenis ? `Keterangan (${record.jenis})` : "Keterangan / Catatan"}
              </span>
              {record.note && (
                <p className="text-slate-700 bg-white rounded-xl p-2.5 border border-slate-200/80 leading-relaxed">
                  “{record.note}”
                </p>
              )}
            </div>
          )}

          <div className="flex items-center justify-between gap-2 border-t border-slate-200/70 pt-2.5">
            <span className="text-slate-500 font-medium">Status Verifikasi</span>
            {(() => {
              if (isAlpa) {
                return (
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-rose-700">
                    <XCircle className="w-3.5 h-3.5" /> Alpa Otomatis Sistem
                  </span>
                );
              }
              const verifText = record.verifikasi || "Tercatat";
              const verifLower = verifText.toLowerCase();
              if (verifLower.includes("menunggu") || verifLower.includes("pending")) {
                return (
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-600">
                    <Clock className="w-3.5 h-3.5" /> {verifText}
                  </span>
                );
              }
              if (verifLower.includes("ditolak") || verifLower.includes("reject")) {
                return (
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-rose-600">
                    <XCircle className="w-3.5 h-3.5" /> {verifText}
                  </span>
                );
              }
              return (
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700">
                  <CheckCircle2 className="w-3.5 h-3.5" /> {verifText}
                </span>
              );
            })()}
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="w-full py-2.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-xl transition cursor-pointer"
        >
          Tutup
        </button>
      </div>
    </div>
  );

  return typeof document !== "undefined" ? createPortal(content, document.body) : content;
}

export default AttendanceProofModal;