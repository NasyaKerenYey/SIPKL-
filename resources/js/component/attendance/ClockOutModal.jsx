import React, { useCallback, useEffect, useRef, useState } from "react";
import { CheckCircle2, Clock, LogOut, MapPin, X } from "lucide-react";
import { createPortal } from "react-dom";
import { MAX_NOTE_LENGTH, MIN_NOTE_LENGTH } from "../../utils/attendance";
import { serverNow } from "../../utils/serverClock";
import PhotoCapture from "./PhotoCapture";

const TZ = "Asia/Jakarta";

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

function ClockOutModal({ open, onClose, onSave, todayRecord }) {
  const [mode, setMode] = useState("normal");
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

  useEffect(() => {
    if (!open) return;
    setMode("normal");
    setPhoto(null);
    setNote("");
    setSaving(false);
    setGeo({ status: "idle", coords: null });
    setClock(serverNow());
    requestLocation();
    const id = setInterval(() => setClock(serverNow()), 1000);
    return () => clearInterval(id);
  }, [open, requestLocation]);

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

  if (!open) return null;

  const hasCheckIn = Boolean(todayRecord?.id && todayRecord?.time);
  const isEarly = hasCheckIn && mode === "early";
  const noteLength = note.trim().length;
  const canSubmit = !saving && (isEarly ? noteLength >= MIN_NOTE_LENGTH : Boolean(photo));

  let hint = "";
  if (!isEarly && !photo) {
    hint = "Ambil foto selfie pulang terlebih dahulu.";
  } else if (isEarly && noteLength < MIN_NOTE_LENGTH) {
    hint = `Alasan pulang cepat minimal ${MIN_NOTE_LENGTH} karakter.`;
  }

  const handleSubmit = async () => {
    if (!canSubmit) return;
    setSaving(true);
    try {
      await onSave({
        early: isEarly,
        photo,
        note,
        location: geo.coords,
      });
    } finally {
      setSaving(false);
    }
  };

  const content = (
    <div
      className="fixed inset-0 z-[70] bg-slate-900/60 flex items-center justify-center p-4"
      onClick={() => !(note || photo) && onClose()}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="clockout-title"
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-3xl p-4 sm:p-6 w-[calc(100%-2rem)] max-w-sm mx-auto max-h-[90vh] overflow-y-auto shadow-2xl space-y-4 border border-slate-100"
      >
        <div className="flex justify-between items-center border-b pb-3">
          <div className="flex items-center gap-2">
            <LogOut className="w-5 h-5 text-emerald-700" />
            <h3 id="clockout-title" className="font-extrabold text-slate-900 text-base sm:text-lg">
              Absen Pulang
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="text-slate-400 hover:text-slate-700 p-2 rounded-xl hover:bg-slate-50 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex items-center justify-between gap-3 bg-slate-50 rounded-xl px-3 py-2.5 text-xs">
          <span className="text-slate-600 font-medium">
            Masuk: <strong>{todayRecord?.time ? `${todayRecord.time} WIB` : "Lupa absen masuk"}</strong>
          </span>
          <span className="flex items-center gap-1.5 font-bold text-emerald-700 tabular-nums">
            <Clock className="w-4 h-4" /> {formatClockWib(clock)} WIB
          </span>
        </div>

        {hasCheckIn ? (
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setMode("normal")}
              className={`py-2 px-2 rounded-xl text-xs font-bold cursor-pointer transition ${
                !isEarly
                  ? "bg-emerald-800 text-white shadow-sm"
                  : "bg-slate-100 text-slate-700 hover:bg-slate-200"
              }`}
            >
              Absen Pulang
            </button>
            <button
              type="button"
              onClick={() => setMode("early")}
              className={`py-2 px-2 rounded-xl text-xs font-bold cursor-pointer transition ${
                isEarly
                  ? "bg-amber-600 text-white shadow-sm"
                  : "bg-slate-100 text-slate-700 hover:bg-slate-200"
              }`}
            >
              Pulang Cepat
            </button>
          </div>
        ) : (
          <p className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2.5 leading-relaxed">
            Kamu belum melakukan absen masuk hari ini. Absen pulang tetap dicatat dan otomatis berstatus <strong>Menunggu Verifikasi</strong> mentor.
          </p>
        )}

        {!isEarly ? (
          <>
            <PhotoCapture
              key="checkout-photo"
              photo={photo}
              onChange={setPhoto}
              label="Foto selfie absen pulang"
              required
            />

            <div className="flex items-center gap-2 rounded-xl bg-slate-50 px-3 py-2 text-[11px] text-slate-600">
              <MapPin
                className={`w-4 h-4 shrink-0 ${geo.status === "ok" ? "text-emerald-600" : "text-slate-400"}`}
              />
              <span className="flex-1">
                {geo.status === "ok"
                  ? `Lokasi terdeteksi (±${geo.coords.akurasi} m)`
                  : "Menggunakan koordinat lokasi tercatat jika GPS browser tidak tersedia."}
              </span>
            </div>
          </>
        ) : (
          <p className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2.5 leading-relaxed">
            Pengajuan pulang cepat harus diajukan sebelum jam selesai kerja dan membutuhkan persetujuan mentor serta pengisian jurnal harian hari ini.
          </p>
        )}

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label htmlFor="clockout-note" className="text-xs font-semibold text-slate-700">
              {isEarly ? "Alasan Pulang Cepat" : "Catatan Pulang (opsional)"}
            </label>
            {isEarly && <span className="text-[10px] font-bold text-rose-600">WAJIB</span>}
          </div>
          <textarea
            id="clockout-note"
            rows={2}
            maxLength={MAX_NOTE_LENGTH}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder={
              isEarly
                ? "Contoh: Ada keperluan mendesak keluarga / urusan sekolah."
                : "Contoh: Pekerjaan hari ini selesai."
            }
            className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none resize-none focus:border-emerald-500"
          />
        </div>

        <div className="space-y-1.5">
          <button
            type="button"
            onClick={handleSubmit}
            disabled={!canSubmit}
            className="w-full py-3 bg-emerald-800 hover:bg-emerald-900 text-white font-bold text-xs sm:text-sm rounded-xl shadow-md transition cursor-pointer disabled:bg-slate-300 disabled:shadow-none disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>
              {saving
                ? "Menyimpan..."
                : isEarly
                  ? "Kirim Pengajuan Pulang Cepat"
                  : "Simpan Absen Pulang"}
            </span>
          </button>
          {hint && <p className="text-[11px] text-slate-500 text-center">{hint}</p>}
        </div>
      </div>
    </div>
  );

  return typeof document !== "undefined" ? createPortal(content, document.body) : content;
}

export default ClockOutModal;
