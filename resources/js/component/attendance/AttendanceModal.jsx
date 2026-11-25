import React, { useCallback, useEffect, useRef, useState } from "react";
import { Check, Clock, MapPin, X } from "lucide-react";
import {
  MAX_NOTE_LENGTH,
  MIN_NOTE_LENGTH,
  NOTE_REQUIRED,
  SELECTABLE,
} from "../../utils/attendance";
import {
  BATAS_TERLAMBAT_LAMA_MENIT,
  BUKTI_WAJIB,
  DEFAULT_SCHEDULE,
  JENIS_IZIN,
  LOCATION_REQUIRED,
  lateMinutes,
} from "../../utils/attendanceRules";
import { serverNow } from "../../utils/serverClock";
import PhotoCapture from "./PhotoCapture";

const TZ = "Asia/Jakarta";

const formatDateWib = (d) =>
  d.toLocaleDateString("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: TZ,
  });

const formatClockWib = (d) =>
  d
    .toLocaleTimeString("id-ID", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hourCycle: "h23",
      timeZone: TZ,
    })
    .replace(/\./g, ":");

const LOCATION_TEXT = {
  idle: "Lokasi belum diminta.",
  loading: "Mencari lokasi...",
  denied: "Izin lokasi ditolak. Aktifkan izin lokasi di pengaturan browser, lalu coba lagi.",
  error: "Lokasi belum terbaca (sinyal GPS lemah). Coba lagi di tempat yang lebih terbuka.",
  unsupported: "Perangkat ini tidak mendukung lokasi.",
};

function AttendanceModal({ open, onClose, onSave, schedule = DEFAULT_SCHEDULE }) {
  const [selected, setSelected] = useState("HADIR");
  const [jenis, setJenis] = useState(JENIS_IZIN[0]);
  const [photo, setPhoto] = useState(null);
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [clock, setClock] = useState(() => serverNow());
  const [geo, setGeo] = useState({ status: "idle", coords: null });
  const dialogRef = useRef(null);

  const requestLocation = useCallback(() => {
    if (!("geolocation" in navigator)) {
      setGeo({ status: "unsupported", coords: null });
      return;
    }
    setGeo({ status: "loading", coords: null });
    navigator.geolocation.getCurrentPosition(
      (pos) =>
        setGeo({
          status: "ok",
          coords: {
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
            akurasi: Math.round(pos.coords.accuracy),
          },
        }),
      (err) => setGeo({ status: err.code === 1 ? "denied" : "error", coords: null }),
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  }, []);

  // Reset form + jam berjalan tiap modal dibuka
  useEffect(() => {
    if (!open) return;
    setSelected("HADIR");
    setJenis(JENIS_IZIN[0]);
    setPhoto(null);
    setNote("");
    setSaving(false);
    setGeo({ status: "idle", coords: null });
    setClock(serverNow());
    const id = setInterval(() => setClock(serverNow()), 1000);
    return () => clearInterval(id);
  }, [open]);

  // Lokasi diminta saat memilih HADIR
  useEffect(() => {
    if (open && selected === "HADIR") requestLocation();
  }, [open, selected, requestLocation]);

  // Tutup dengan tombol Esc
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  // Fokus masuk ke dialog, kunci scroll halaman, kembalikan fokus saat ditutup
  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    dialogRef.current?.focus();
    return () => {
      document.body.style.overflow = prevOverflow;
      previous?.focus?.();
    };
  }, [open]);

  if (!open) return null;

  const needNote = NOTE_REQUIRED.includes(selected);
  const needPhoto = !needNote || BUKTI_WAJIB;
  const noteLength = note.trim().length;
  const late = selected === "HADIR" ? lateMinutes(clock, schedule) : 0;
  const locationOk = selected !== "HADIR" || !LOCATION_REQUIRED || geo.status === "ok";

  const canSubmit =
    !saving &&
    (!needPhoto || !!photo) &&
    (!needNote || noteLength >= MIN_NOTE_LENGTH) &&
    locationOk;

  let hint = "";
  if (needPhoto && !photo) {
    hint = needNote ? "Lampirkan foto bukti dulu." : "Ambil foto selfie dulu untuk absen hadir.";
  } else if (needNote && noteLength < MIN_NOTE_LENGTH) {
    hint = `Keterangan minimal ${MIN_NOTE_LENGTH} karakter (kurang ${MIN_NOTE_LENGTH - noteLength} lagi).`;
  } else if (!locationOk) {
    hint = "Aktifkan lokasi untuk absen hadir.";
  }

  const pickStatus = (st) => {
    if (st === selected) return;
    setSelected(st);
    setPhoto(null); // foto selfie tidak boleh terbawa jadi foto bukti
  };

  const handleSubmit = async () => {
    if (!canSubmit) return;
    setSaving(true);
    try {
      await onSave({
        status: selected,
        photo,
        note,
        ...(selected === "IZIN" ? { jenis } : {}),
        ...(selected === "HADIR" && geo.coords ? { location: geo.coords } : {}),
      });
    } finally {
      setSaving(false);
    }
  };

  const locationText =
    geo.status === "ok"
      ? `Lokasi terdeteksi (akurasi sekitar ${geo.coords.akurasi} m).`
      : LOCATION_TEXT[geo.status];

  return (
    <div
      className="fixed inset-0 z-[60] bg-slate-900/60 flex items-center justify-center p-4"
      // Jangan buang isian kalau tidak sengaja menekan area gelap
      onClick={() => !(note || photo) && onClose()}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="absen-title"
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-3xl p-4 sm:p-7 w-[calc(100%-2rem)] max-w-sm mx-auto max-h-[90vh] overflow-y-auto shadow-2xl space-y-4 border border-slate-100 outline-none"
      >
        <div className="flex justify-between items-center border-b pb-3">
          <h3 id="absen-title" className="font-extrabold text-slate-900 text-base sm:text-lg">
            Absensi Hari Ini
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="text-slate-400 hover:text-slate-700 p-2 min-h-[44px] min-w-[44px] flex items-center justify-center cursor-pointer rounded-xl hover:bg-slate-50"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tanggal + jam berjalan (WIB, mengikuti jam acuan aplikasi) */}
        <div className="flex items-center justify-between gap-3 bg-slate-50 rounded-xl px-3 py-2.5">
          <p className="text-xs text-slate-600 font-medium">{formatDateWib(clock)}</p>
          <p className="flex items-center gap-1.5 text-xs font-bold text-emerald-700 tabular-nums shrink-0">
            <Clock className="w-4 h-4" /> {formatClockWib(clock)} WIB
          </p>
        </div>

        {/* Pilih status */}
        <div className="grid grid-cols-3 gap-2" role="group" aria-label="Status kehadiran">
          {SELECTABLE.map((st) => (
            <button
              key={st}
              type="button"
              aria-pressed={selected === st}
              onClick={() => pickStatus(st)}
              className={`py-2.5 px-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 min-h-[44px] ${
                selected === st
                  ? "bg-emerald-800 text-white shadow-md"
                  : "bg-slate-100 text-slate-700 hover:bg-slate-200"
              }`}
            >
              {st}
              {selected === st && <Check className="w-4 h-4" />}
            </button>
          ))}
        </div>

        {/* Jenis izin */}
        {selected === "IZIN" && (
          <div className="grid grid-cols-2 gap-2" role="group" aria-label="Jenis izin">
            {JENIS_IZIN.map((j) => (
              <button
                key={j}
                type="button"
                aria-pressed={jenis === j}
                onClick={() => setJenis(j)}
                className={`py-2 px-2 rounded-xl text-[11px] font-bold cursor-pointer border transition-all min-h-[44px] flex items-center justify-center ${
                  jenis === j
                    ? "border-emerald-700 bg-emerald-50 text-emerald-800"
                    : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                }`}
              >
                {j}
              </button>
            ))}
          </div>
        )}

        {/* Peringatan terlambat */}
        {late > 0 && (
          <p role="status" className="text-[11px] text-orange-700 bg-orange-50 border border-orange-200 rounded-lg px-3 py-2">
            Kamu terlambat {late} menit dari jam masukmu ({schedule.jamMasuk}), melewati toleransi{" "}
            {schedule.toleransiMenit} menit. Absensimu tercatat terlambat.
            {late > BATAS_TERLAMBAT_LAMA_MENIT &&
              ` Keterlambatan lebih dari ${BATAS_TERLAMBAT_LAMA_MENIT} menit ditandai untuk mentor.`}
          </p>
        )}

        {/* Foto: key=selected supaya kamera otomatis mati saat ganti status */}
        <PhotoCapture
          key={selected}
          photo={photo}
          onChange={setPhoto}
          label={
            needNote
              ? BUKTI_WAJIB
                ? "Foto bukti (wajib, mis. surat dokter)"
                : "Foto bukti (opsional, mis. surat dokter)"
              : "Foto selfie kehadiran"
          }
          required={needPhoto}
          allowGallery={needNote}
        />

        {/* Lokasi untuk HADIR */}
        {selected === "HADIR" && (
          <div className="flex items-start gap-2 rounded-xl bg-slate-50 px-3 py-2.5 text-[11px]" role="status">
            <MapPin
              className={`w-4 h-4 shrink-0 mt-0.5 ${geo.status === "ok" ? "text-emerald-600" : "text-slate-400"}`}
            />
            <p className="flex-1 text-slate-600">{locationText}</p>
            {(geo.status === "denied" || geo.status === "error") && (
              <button
                type="button"
                onClick={requestLocation}
                className="font-bold text-emerald-700 hover:text-emerald-800 cursor-pointer shrink-0"
              >
                Coba lagi
              </button>
            )}
          </div>
        )}

        {/* Keterangan untuk SAKIT / IZIN */}
        {needNote && (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label htmlFor="note" className="text-xs font-semibold text-slate-700">
                Keterangan
              </label>
              <span className="text-[10px] font-bold text-rose-600">WAJIB</span>
            </div>
            <textarea
              id="note"
              rows={3}
              maxLength={MAX_NOTE_LENGTH}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={
                selected === "SAKIT"
                  ? "Contoh: Demam dan flu, istirahat di rumah."
                  : "Contoh: Mengurus berkas keluarga di kantor."
              }
              className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none resize-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200"
            />
            <p className="text-[11px] text-slate-400 text-right">
              {note.length}/{MAX_NOTE_LENGTH}
            </p>
          </div>
        )}

        <p className="text-[11px] text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
          Absensi hanya bisa diisi sekali per hari dan tidak bisa diubah setelah disimpan.
          {needNote && " Sakit dan izin menunggu verifikasi mentor."}
        </p>

        <div className="space-y-1.5">
          <button
            type="button"
            onClick={handleSubmit}
            disabled={!canSubmit}
            className="w-full py-3 min-h-[44px] bg-emerald-800 hover:bg-emerald-900 text-white font-bold text-xs sm:text-sm rounded-xl shadow-md transition-all cursor-pointer disabled:bg-slate-300 disabled:shadow-none disabled:cursor-not-allowed flex items-center justify-center"
          >
            {saving ? "Menyimpan..." : "Simpan Absensi"}
          </button>
          {hint && <p className="text-[11px] text-slate-500 text-center">{hint}</p>}
        </div>
      </div>
    </div>
  );
}

export default AttendanceModal;