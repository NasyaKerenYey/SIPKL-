import React, { useEffect, useState } from "react";
import { Check, Clock, X } from "lucide-react";
import {
  DAYS,
  MAX_NOTE_LENGTH,
  MIN_NOTE_LENGTH,
  MONTHS,
  NOTE_REQUIRED,
  SELECTABLE,
  formatClock,
  pad,
} from "../../utils/attendance";
import PhotoCapture from "./PhotoCapture";

function AttendanceModal({ open, onClose, onSave }) {
  const [selected, setSelected] = useState("HADIR");
  const [photo, setPhoto] = useState(null);
  const [note, setNote] = useState("");
  const [clock, setClock] = useState(() => new Date());

  // Reset form + jam berjalan tiap modal dibuka
  useEffect(() => {
    if (!open) return;
    setSelected("HADIR");
    setPhoto(null);
    setNote("");
    setClock(new Date());
    const id = setInterval(() => setClock(new Date()), 1000);
    return () => clearInterval(id);
  }, [open]);

  // Tutup dengan tombol Esc
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  const needNote = NOTE_REQUIRED.includes(selected);
  const noteLength = note.trim().length;
  const canSubmit = needNote ? noteLength >= MIN_NOTE_LENGTH : !!photo;

  const pickStatus = (st) => {
    if (st === selected) return;
    setSelected(st);
    setPhoto(null); // foto selfie tidak boleh terbawa jadi foto bukti
  };

  return (
    <div
      className="fixed inset-0 z-[60] bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-3xl p-5 sm:p-7 max-w-sm w-full max-h-[90vh] overflow-y-auto shadow-2xl space-y-4 border border-slate-100"
      >
        <div className="flex justify-between items-center border-b pb-3">
          <h3 className="font-extrabold text-slate-900 text-base sm:text-lg">
            Absensi Hari Ini
          </h3>
          <button
            onClick={onClose}
            aria-label="Tutup"
            className="text-slate-400 hover:text-slate-700 p-1 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tanggal + jam berjalan */}
        <div className="flex items-center justify-between gap-3 bg-slate-50 rounded-xl px-3 py-2.5">
          <p className="text-xs text-slate-600 font-medium">
            {DAYS[clock.getDay()]}, {pad(clock.getDate())}{" "}
            {MONTHS[clock.getMonth()]} {clock.getFullYear()}
          </p>
          <p className="flex items-center gap-1.5 text-xs font-bold text-emerald-700 tabular-nums shrink-0">
            <Clock className="w-4 h-4" /> {formatClock(clock)} WIB
          </p>
        </div>

        {/* Pilih status */}
        <div className="grid grid-cols-3 gap-2">
          {SELECTABLE.map((st) => (
            <button
              key={st}
              onClick={() => pickStatus(st)}
              className={`py-2.5 px-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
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

        {/* Foto: key=selected supaya kamera otomatis mati saat ganti status */}
        <PhotoCapture
          key={selected}
          photo={photo}
          onChange={setPhoto}
          label={
            needNote
              ? "Foto bukti (opsional, mis. surat dokter)"
              : "Foto selfie kehadiran"
          }
          required={!needNote}
          allowGallery={needNote}
        />

        {/* Keterangan untuk SAKIT / IZIN */}
        {needNote && (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label
                htmlFor="note"
                className="text-xs font-semibold text-slate-700"
              >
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
          Absensi hanya bisa diisi sekali per hari dan tidak bisa diubah setelah
          disimpan.
        </p>

        <div className="space-y-1.5">
          <button
            onClick={() => onSave({ status: selected, photo, note })}
            disabled={!canSubmit}
            className="w-full py-3 bg-emerald-800 hover:bg-emerald-900 text-white font-bold text-xs sm:text-sm rounded-xl shadow-md transition-all cursor-pointer disabled:bg-slate-300 disabled:shadow-none disabled:cursor-not-allowed"
          >
            Simpan Absensi
          </button>
          {!canSubmit && (
            <p className="text-[11px] text-slate-500 text-center">
              {needNote
                ? `Keterangan minimal ${MIN_NOTE_LENGTH} karakter (kurang ${MIN_NOTE_LENGTH - noteLength} lagi).`
                : "Ambil foto selfie dulu untuk absen hadir."}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

export default AttendanceModal;
