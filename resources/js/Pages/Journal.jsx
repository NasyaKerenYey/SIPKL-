import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { PKL } from "../utils/profile";
import useProfile from "../hooks/useProfile";
import { api } from "../utils/api";
import { getToken } from "../utils/auth";
import { fileToCompressedDataUrl } from "../utils/attendance";
import {
  Bell,
  BookOpen,
  Calendar,
  ChevronLeft,
  ChevronRight,
  ImagePlus,
  Loader2,
  Lock,
  Menu,
  MessageSquare,
  Pencil,
  Plus,
  Trash2,
  X,
} from "lucide-react";

/* ============================== KONSTANTA & HELPER ============================== */

const HARIAN_KEY = "sipkl_jurnal_harian";
const PROJECT_KEY = "sipkl_jurnal_project";
const MAX_FOTO = 5;
const MAX_UKURAN_MB = 5;

// Batas minimal panjang isi jurnal (spesifikasi 3.3). Angkanya perlu disepakati dengan sekolah.
const MIN_KARAKTER = 50;

// Status verifikasi mentor (spesifikasi 3.1 dan 3.2)
const STATUS = {
  MENUNGGU: "Menunggu Verifikasi",
  DISETUJUI: "Disetujui",
  REVISI: "Perlu Revisi",
};

const STATUS_STYLE = {
  [STATUS.MENUNGGU]: "bg-amber-50 text-amber-700 border-amber-200",
  [STATUS.DISETUJUI]: "bg-emerald-50 text-emerald-700 border-emerald-200",
  [STATUS.REVISI]: "bg-rose-50 text-rose-700 border-rose-200",
};

const isLocked = (item) => item.status === STATUS.DISETUJUI;

const todayISO = () => new Date().toLocaleDateString("sv-SE"); // YYYY-MM-DD (waktu lokal)

const formatTanggal = (iso) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

const monthKey = (iso) => iso.slice(0, 7); // YYYY-MM

const monthLabel = (key) =>
  new Date(`${key}-01T00:00:00`)
    .toLocaleDateString("id-ID", { month: "long", year: "numeric" })
    .toUpperCase();

// Daftar "YYYY-MM" dari bulan masuk sampai bulan keluar
const buildMonthRange = (startISO, endISO) => {
  const [sy, sm] = startISO.split("-").map(Number);
  const [ey, em] = endISO.split("-").map(Number);
  const result = [];
  let y = sy;
  let m = sm;
  while (y < ey || (y === ey && m <= em)) {
    result.push(`${y}-${String(m).padStart(2, "0")}`);
    m += 1;
    if (m > 12) {
      m = 1;
      y += 1;
    }
  }
  return result;
};

const uid = () => `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

// Teks dibandingkan tanpa peduli huruf besar/kecil dan spasi berlebih
const normalizeText = (s) => s.toLowerCase().replace(/\s+/g, " ").trim();

// Catatan terdekat sebelum tanggal tertentu (untuk cek isi yang sama persis)
const findPrevious = (list, tanggal) =>
  list
    .filter((d) => d.tanggal < tanggal)
    .sort((a, b) => b.tanggal.localeCompare(a.tanggal))[0];

// Data lama yang belum punya status dianggap menunggu verifikasi
const migrate = (list) =>
  Array.isArray(list)
    ? list.map((d) => ({ status: STATUS.MENUNGGU, komentarMentor: "", ...d }))
    : [];

// State yang otomatis tersimpan di localStorage
const mapStatusFromApi = (rawStatus) => {
  const s = String(rawStatus || "").toLowerCase();
  if (["approved", "disetujui", "verified", "completed"].includes(s)) return STATUS.DISETUJUI;
  if (["revision", "revisi", "rejected", "perlu_revisi"].includes(s)) return STATUS.REVISI;
  return STATUS.MENUNGGU;
};

const normalizeJournalItem = (row) => {
  const desc = row.description || row.activity || row.kegiatan || row.uraian || "";
  return {
    id: row.id,
    tanggal: String(row.local_date || row.tanggal || row.created_at || "").slice(0, 10),
    uraian: desc,
    kegiatan: desc,
    status: mapStatusFromApi(row.status),
    komentarMentor: row.latest_review?.comment || row.review_comment || row.mentor_comment || row.komentarMentor || "",
  };
};

const normalizeProjectItem = (row) => {
  const desc = row.description || row.deskripsi || "";
  return {
    id: row.id,
    tanggal: String(row.started_at || row.tanggal || row.created_at || "").slice(0, 10),
    namaProject: row.title || row.name || row.namaProject || "",
    perencanaan: row.perencanaan || desc,
    pelaksanaan: row.pelaksanaan || desc,
    catatanInstruktur: row.latest_review?.comment || row.review_comment || row.mentor_comment || row.catatanInstruktur || "-",
    deskripsi: desc,
    progress: Number(row.progress ?? (mapStatusFromApi(row.status) === STATUS.DISETUJUI ? 100 : 50)),
    fotos: Array.isArray(row.photos) ? row.photos : Array.isArray(row.fotos) ? row.fotos : [],
    status: mapStatusFromApi(row.status),
    komentarMentor: row.latest_review?.comment || row.review_comment || row.mentor_comment || row.komentarMentor || "",
  };
};

function usePersistentState(key, initial, transform = (v) => v) {
  const [value, setValue] = useState(() => {
    try {
      const raw = localStorage.getItem(key);
      return transform(raw ? JSON.parse(raw) : initial);
    } catch {
      return transform(initial);
    }
  });
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      setFailed(false);
    } catch {
      setFailed(true); // penyimpanan penuh / diblokir
    }
  }, [key, value]);

  return [value, setValue, failed];
}

/* ============================== DATA AWAL (DUMMY) ============================== */
// Hapus bagian ini kalau data sudah diambil dari backend.
// Status dan komentar mentor nanti diisi mentor lewat backend; di sini hanya contoh tampilan.

const initialHarian = [
  {
    id: "h1",
    tanggal: "2026-11-06",
    uraian:
      "Mempelajari Tailwindcss, Membuat folder baru, berlatih menggunakan class dasar di tailwindcss",
    status: STATUS.MENUNGGU,
    komentarMentor: "",
  },
  {
    id: "h2",
    tanggal: "2026-11-05",
    uraian: "Memperbaiki logika absensi, satu hari hanya bisa diisi satu kali dan tidak bisa diubah",
    status: STATUS.DISETUJUI,
    komentarMentor: "Sudah sesuai.",
  },
];

const initialProject = [
  {
    id: "p1",
    tanggal: "2026-07-17",
    namaProject: "Website portfolio sederhana menggunakan tailwindcss",
    perencanaan: "Membuat konsep/design dll",
    catatanInstruktur: "-",
    pelaksanaan: "Membuat landing page dan slicing UI ke react",
    fotos: [],
    status: STATUS.REVISI,
    komentarMentor: "Tambahkan detail hasil kerja dan foto dokumentasi.",
  },
  {
    id: "p2",
    tanggal: "2026-07-16",
    namaProject: "Website portfolio sederhana menggunakan tailwindcss",
    perencanaan: "Membuat konsep/design dll",
    catatanInstruktur: "-",
    pelaksanaan: "Setup project React Vite & Install Tailwind CSS",
    fotos: [],
    status: STATUS.MENUNGGU,
    komentarMentor: "",
  },
];

/* ============================== KOMPONEN KECIL ============================== */

function Modal({ title, onClose, children, wide = false }) {
  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-3 sm:p-4"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`bg-white w-[calc(100%-1.5rem)] sm:w-[calc(100%-2rem)] ${
          wide ? "max-w-2xl" : "max-w-lg"
        } mx-auto max-h-[90vh] overflow-y-auto rounded-2xl sm:rounded-3xl shadow-2xl`}
      >
        <div className="sticky top-0 z-10 bg-white flex items-center justify-between px-5 sm:px-6 py-3.5 sm:py-4 border-b border-slate-100">
          <h3 className="text-sm sm:text-base font-bold text-slate-900">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 min-h-[44px] min-w-[44px] flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-4 sm:p-6">{children}</div>
      </div>
    </div>
  );
}

function Field({ label, error, hint, children }) {
  return (
    <div className="space-y-1.5">
      <label className="block text-[11px] font-bold text-slate-500">
        {label} <span className="text-red-500">*</span>
      </label>
      {children}
      {hint && !error && <p className="text-[10px] text-slate-400">{hint}</p>}
      {error && <p className="text-[11px] text-red-600 font-medium">{error}</p>}
    </div>
  );
}

const inputClass = (error) =>
  `w-full px-3.5 py-2.5 bg-white border rounded-xl text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
    error
      ? "border-red-400 focus:ring-red-200"
      : "border-slate-300 focus:ring-emerald-200 focus:border-emerald-500"
  }`;

function FormActions({ onCancel, submitLabel, disabled = false }) {
  return (
    <div className="flex gap-3 pt-2">
      <button
        type="button"
        onClick={onCancel}
        className="flex-1 px-4 py-2.5 min-h-[44px] rounded-xl border border-slate-300 text-xs font-bold text-slate-600 hover:bg-slate-50 cursor-pointer flex items-center justify-center"
      >
        Batal
      </button>
      <button
        type="submit"
        disabled={disabled}
        className="flex-1 px-4 py-2.5 min-h-[44px] rounded-xl bg-emerald-800 hover:bg-emerald-900 disabled:opacity-60 disabled:cursor-not-allowed text-white text-xs font-bold active:scale-95 transition-transform cursor-pointer flex items-center justify-center"
      >
        {submitLabel}
      </button>
    </div>
  );
}

function StatusBadge({ status }) {
  return (
    <span
      className={`px-2 py-0.5 rounded-full border text-[10px] font-bold ${
        STATUS_STYLE[status] ?? STATUS_STYLE[STATUS.MENUNGGU]
      }`}
    >
      {status}
    </span>
  );
}

// Jurnal yang sudah disetujui terkunci: tombol edit dan hapus diganti penanda
function CardActions({ locked, onEdit, onDelete }) {
  if (locked) {
    return (
      <div
        className="ml-auto flex items-center gap-1 text-[11px] font-semibold text-slate-400"
        title="Jurnal yang sudah disetujui tidak bisa diubah"
      >
        <Lock className="w-3.5 h-3.5" />
        <span>Terkunci</span>
      </div>
    );
  }
  return (
    <div className="ml-auto flex items-center gap-1">
      <button
        type="button"
        onClick={onEdit}
        aria-label="Edit"
        title="Edit"
        className="p-1.5 rounded-lg text-slate-400 hover:text-emerald-700 hover:bg-emerald-50 transition-colors cursor-pointer"
      >
        <Pencil className="w-4 h-4" />
      </button>
      <button
        type="button"
        onClick={onDelete}
        aria-label="Hapus"
        title="Hapus"
        className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
      >
        <Trash2 className="w-4 h-4" />
      </button>
    </div>
  );
}

function MentorNote({ item }) {
  if (!item.komentarMentor) return null;
  return (
    <div className="flex gap-2 rounded-xl bg-slate-50 border border-slate-200 p-3 text-xs">
      <MessageSquare className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
      <div className="min-w-0">
        <span className="font-bold text-slate-700">Komentar mentor</span>
        <p className="text-slate-600 break-words">{item.komentarMentor}</p>
      </div>
    </div>
  );
}

function Row({ label, bold = false, children }) {
  return (
    <div>
      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
        {label}
      </span>
      <p className={`mt-0.5 break-words ${bold ? "font-bold text-slate-800" : "text-slate-600"}`}>
        {children}
      </p>
    </div>
  );
}

/* ============================== FORM JURNAL HARIAN ============================== */

function FormHarian({ initial, existing, minDate, maxDate, onSubmit, onCancel }) {
  const [form, setForm] = useState({
    tanggal: initial?.tanggal ?? maxDate,
    uraian: initial?.uraian ?? "",
  });
  const [errors, setErrors] = useState({});

  const validate = () => {
    const e = {};
    const uraian = form.uraian.trim();

    if (!form.tanggal) e.tanggal = "Tanggal wajib diisi.";
    else if (form.tanggal < minDate || form.tanggal > maxDate)
      e.tanggal = "Tanggal harus berada dalam periode PKL kamu.";
    else if (existing.some((d) => d.tanggal === form.tanggal))
      e.tanggal = "Jurnal untuk tanggal ini sudah ada. Edit jurnal yang sudah ada.";

    if (!uraian) e.uraian = "Uraian pekerjaan wajib diisi.";
    else if (uraian.length < MIN_KARAKTER)
      e.uraian = `Uraian minimal ${MIN_KARAKTER} karakter (sekarang ${uraian.length}).`;
    else {
      const prev = form.tanggal ? findPrevious(existing, form.tanggal) : null;
      if (prev && normalizeText(prev.uraian) === normalizeText(uraian))
        e.uraian = "Isinya sama persis dengan jurnal sebelumnya. Tuliskan kegiatan hari ini.";
    }
    return e;
  };

  const handleSubmit = (ev) => {
    ev.preventDefault();
    const e = validate();
    setErrors(e);
    if (Object.keys(e).length) return;
    onSubmit({ id: initial?.id ?? uid(), tanggal: form.tanggal, uraian: form.uraian.trim() });
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      <Field label="Tanggal" error={errors.tanggal}>
        <input
          type="date"
          min={minDate}
          max={maxDate}
          value={form.tanggal}
          onChange={(e) => setForm({ ...form, tanggal: e.target.value })}
          className={inputClass(errors.tanggal)}
        />
      </Field>

      <Field
        label="Uraian Pekerjaan / Rutinitas"
        error={errors.uraian}
        hint={`Minimal ${MIN_KARAKTER} karakter (${form.uraian.trim().length} sekarang).`}
      >
        <textarea
          rows={5}
          value={form.uraian}
          onChange={(e) => setForm({ ...form, uraian: e.target.value })}
          placeholder="Tuliskan apa saja yang kamu kerjakan hari ini"
          className={inputClass(errors.uraian)}
        />
      </Field>

      {initial?.status === STATUS.REVISI && (
        <p className="text-[11px] text-slate-500">
          Setelah disimpan, jurnal ini kembali berstatus {STATUS.MENUNGGU}.
        </p>
      )}

      <FormActions onCancel={onCancel} submitLabel={initial ? "Simpan Perubahan" : "Simpan"} />
    </form>
  );
}

/* ============================== FORM CATATAN PROJECT ============================== */

function FormProject({ initial, existing, minDate, maxDate, onSubmit, onCancel }) {
  const [form, setForm] = useState({
    tanggal: initial?.tanggal ?? maxDate,
    namaProject: initial?.namaProject ?? "",
    perencanaan: initial?.perencanaan ?? "",
    pelaksanaan: initial?.pelaksanaan ?? "",
  });
  const [fotos, setFotos] = useState(initial?.fotos ?? []); // { id, url } url = data URL
  const [fotoInfo, setFotoInfo] = useState("");
  const [processing, setProcessing] = useState(false);
  const [errors, setErrors] = useState({});
  const fileRef = useRef(null);

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  const handleFiles = async (ev) => {
    const picked = Array.from(ev.target.files || []);
    ev.target.value = ""; // supaya file yang sama bisa dipilih ulang
    if (!picked.length) return;

    const messages = [];
    let valid = picked.filter((f) => {
      if (!f.type.startsWith("image/")) {
        messages.push(`"${f.name}" bukan file gambar.`);
        return false;
      }
      if (f.size > MAX_UKURAN_MB * 1024 * 1024) {
        messages.push(`"${f.name}" lebih dari ${MAX_UKURAN_MB} MB.`);
        return false;
      }
      return true;
    });

    const sisa = MAX_FOTO - fotos.length;
    if (valid.length > sisa) {
      messages.push(`Maksimal ${MAX_FOTO} foto. ${valid.length - sisa} foto tidak ditambahkan.`);
      valid = valid.slice(0, sisa);
    }

    setFotoInfo(messages.join(" "));
    if (!valid.length) return;

    setProcessing(true);
    const results = await Promise.allSettled(valid.map((f) => fileToCompressedDataUrl(f)));
    const baru = [];
    let gagal = 0;
    results.forEach((r) => {
      if (r.status === "fulfilled") baru.push({ id: uid(), url: r.value });
      else gagal += 1;
    });
    setFotos((prev) => [...prev, ...baru].slice(0, MAX_FOTO));
    if (gagal) setFotoInfo((m) => `${m} ${gagal} foto gagal diproses.`.trim());
    if (baru.length) setErrors((e) => ({ ...e, fotos: undefined }));
    setProcessing(false);
  };

  const removeFoto = (id) => {
    setFotos((prev) => prev.filter((f) => f.id !== id));
    setFotoInfo("");
  };

  const validate = () => {
    const e = {};
    const pelaksanaan = form.pelaksanaan.trim();

    if (!form.tanggal) e.tanggal = "Tanggal wajib diisi.";
    else if (form.tanggal < minDate || form.tanggal > maxDate)
      e.tanggal = "Tanggal harus berada dalam periode PKL kamu.";
    if (!form.namaProject.trim()) e.namaProject = "Nama pekerjaan / project wajib diisi.";
    if (!form.perencanaan.trim()) e.perencanaan = "Perencanaan kegiatan wajib diisi.";

    if (!pelaksanaan) e.pelaksanaan = "Pelaksanaan kegiatan wajib diisi.";
    else if (pelaksanaan.length < MIN_KARAKTER)
      e.pelaksanaan = `Pelaksanaan minimal ${MIN_KARAKTER} karakter (sekarang ${pelaksanaan.length}).`;
    else {
      const prev = form.tanggal ? findPrevious(existing, form.tanggal) : null;
      if (prev && normalizeText(prev.pelaksanaan) === normalizeText(pelaksanaan))
        e.pelaksanaan = "Isinya sama persis dengan catatan sebelumnya. Tuliskan kegiatan terbaru.";
    }

    if (fotos.length === 0) e.fotos = "Unggah minimal 1 foto dokumentasi.";
    return e;
  };

  const handleSubmit = (ev) => {
    ev.preventDefault();
    const e = validate();
    setErrors(e);
    if (Object.keys(e).length) return;
    onSubmit({
      id: initial?.id ?? uid(),
      tanggal: form.tanggal,
      namaProject: form.namaProject.trim(),
      perencanaan: form.perencanaan.trim(),
      catatanInstruktur: initial?.catatanInstruktur ?? "-",
      pelaksanaan: form.pelaksanaan.trim(),
      fotos,
    });
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      <Field label="Tanggal" error={errors.tanggal}>
        <input
          type="date"
          min={minDate}
          max={maxDate}
          value={form.tanggal}
          onChange={set("tanggal")}
          className={inputClass(errors.tanggal)}
        />
      </Field>

      <Field label="Nama Pekerjaan / Project" error={errors.namaProject}>
        <input
          type="text"
          value={form.namaProject}
          onChange={set("namaProject")}
          placeholder="Contoh: Website portfolio sederhana"
          className={inputClass(errors.namaProject)}
        />
      </Field>

      <Field label="Perencanaan Kegiatan (Jadwal Kegiatan)" error={errors.perencanaan}>
        <textarea
          rows={3}
          value={form.perencanaan}
          onChange={set("perencanaan")}
          className={inputClass(errors.perencanaan)}
        />
      </Field>

      <Field
        label="Pelaksanaan Kegiatan / Hasil (Uraian Proses Kerja)"
        error={errors.pelaksanaan}
        hint={`Minimal ${MIN_KARAKTER} karakter (${form.pelaksanaan.trim().length} sekarang).`}
      >
        <textarea
          rows={4}
          value={form.pelaksanaan}
          onChange={set("pelaksanaan")}
          className={inputClass(errors.pelaksanaan)}
        />
      </Field>

      {/* UPLOAD FOTO */}
      <Field label={`Dokumentasi Foto (${fotos.length}/${MAX_FOTO})`} error={errors.fotos}>
        <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
          {fotos.map((f, i) => (
            <div
              key={f.id}
              className="relative aspect-square rounded-xl overflow-hidden border border-slate-200"
            >
              <img src={f.url} alt={`Foto ${i + 1}`} className="w-full h-full object-cover" />
              <button
                type="button"
                onClick={() => removeFoto(f.id)}
                aria-label={`Hapus foto ${i + 1}`}
                className="absolute top-1 right-1 p-1 rounded-full bg-slate-900/70 text-white hover:bg-red-600 cursor-pointer"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            </div>
          ))}

          {processing && (
            <div className="aspect-square rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-center text-slate-400">
              <Loader2 className="w-5 h-5 animate-spin" />
            </div>
          )}

          {fotos.length < MAX_FOTO && !processing && (
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="aspect-square rounded-xl border-2 border-dashed border-slate-300 text-slate-400 hover:border-emerald-500 hover:text-emerald-600 flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer"
            >
              <ImagePlus className="w-5 h-5" />
              <span className="text-[10px] font-semibold">Tambah</span>
            </button>
          )}
        </div>

        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          multiple
          onChange={handleFiles}
          className="hidden"
        />

        <p className="text-[10px] text-slate-400">
          Maksimal {MAX_FOTO} foto, masing-masing paling besar {MAX_UKURAN_MB} MB. Foto dikompres
          otomatis.
        </p>
        {fotoInfo && <p className="text-[11px] text-amber-600 font-medium">{fotoInfo}</p>}
      </Field>

      {initial?.status === STATUS.REVISI && (
        <p className="text-[11px] text-slate-500">
          Setelah disimpan, catatan ini kembali berstatus {STATUS.MENUNGGU}.
        </p>
      )}

      <FormActions
        onCancel={onCancel}
        submitLabel={initial ? "Simpan Perubahan" : "Simpan"}
        disabled={processing}
      />
    </form>
  );
}

/* ============================== GALERI "SEE ALL" ============================== */

function GalleryModal({ item, onClose }) {
  const [index, setIndex] = useState(0);
  const total = item.fotos.length;

  const prev = () => setIndex((i) => (i - 1 + total) % total);
  const next = () => setIndex((i) => (i + 1) % total);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "ArrowLeft") setIndex((i) => (i - 1 + total) % total);
      if (e.key === "ArrowRight") setIndex((i) => (i + 1) % total);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [total]);

  return (
    <Modal title={`Dokumentasi • ${formatTanggal(item.tanggal)}`} onClose={onClose} wide>
      <div className="space-y-3">
        <div className="relative bg-slate-100 rounded-2xl overflow-hidden flex items-center justify-center aspect-video">
          <img
            src={item.fotos[index].url}
            alt={`Foto ${index + 1} dari ${total}`}
            className="max-w-full max-h-full object-contain"
          />
          {total > 1 && (
            <>
              <button
                type="button"
                onClick={prev}
                aria-label="Foto sebelumnya"
                className="absolute left-2 p-2 rounded-full bg-white/90 shadow hover:bg-white cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={next}
                aria-label="Foto berikutnya"
                className="absolute right-2 p-2 rounded-full bg-white/90 shadow hover:bg-white cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </>
          )}
        </div>

        <p className="text-center text-[11px] font-semibold text-slate-500">
          {index + 1} / {total}
        </p>

        <div className="grid grid-cols-5 gap-2">
          {item.fotos.map((f, i) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setIndex(i)}
              aria-label={`Lihat foto ${i + 1}`}
              className={`aspect-square rounded-lg overflow-hidden border-2 cursor-pointer ${
                i === index ? "border-emerald-600" : "border-transparent opacity-70 hover:opacity-100"
              }`}
            >
              <img src={f.url} alt="" className="w-full h-full object-cover" />
            </button>
          ))}
        </div>
      </div>
    </Modal>
  );
}

/* ============================== KONFIRMASI HAPUS ============================== */

function ConfirmDelete({ item, label, onConfirm, onCancel }) {
  return (
    <Modal title={`Hapus ${label}?`} onClose={onCancel}>
      <div className="space-y-5">
        <p className="text-xs text-slate-600 leading-relaxed">
          {label.charAt(0).toUpperCase() + label.slice(1)} tanggal{" "}
          <span className="font-bold text-slate-800">{formatTanggal(item.tanggal)}</span> akan
          dihapus dan tidak bisa dikembalikan.
        </p>
        <div className="flex gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="flex-1 px-4 py-2.5 rounded-xl border border-slate-300 text-xs font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="flex-1 px-4 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold active:scale-95 transition-transform cursor-pointer"
          >
            Hapus
          </button>
        </div>
      </div>
    </Modal>
  );
}

/* ============================== HALAMAN UTAMA ============================== */

function JurnalPage() {
  const { profile } = useProfile();
  const [viewMode, setViewMode] = useState("harian"); // 'harian' | 'project'
  const [selectedMonth, setSelectedMonth] = useState("ALL");
  const [selectedStatus, setSelectedStatus] = useState("ALL");

  const [dataHarian, setDataHarian] = useState(() => {
    try {
      const raw = sessionStorage.getItem("sipkl_cache_harian");
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });
  const [dataProject, setDataProject] = useState(() => {
    try {
      const raw = sessionStorage.getItem("sipkl_cache_project");
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });
  const harianFailed = false;
  const projectFailed = false;

  const loadJournalEntries = useCallback(async (targetIsHarian) => {
    if (!getToken()) return;
    const isTargetHarian = typeof targetIsHarian === "boolean" ? targetIsHarian : true;
    const url = isTargetHarian ? "/api/student/journals" : "/api/student/projects";
    const res = await api(url);
    if (!res.ok) return;
    const rows = Array.isArray(res.data?.data) ? res.data.data : Array.isArray(res.data) ? res.data : [];
    if (isTargetHarian) {
      const mapped = rows.map(normalizeJournalItem);
      setDataHarian(mapped);
      try { sessionStorage.setItem("sipkl_cache_harian", JSON.stringify(mapped)); } catch {}
    } else {
      const mapped = rows.map(normalizeProjectItem);
      setDataProject(mapped);
      try { sessionStorage.setItem("sipkl_cache_project", JSON.stringify(mapped)); } catch {}
    }
  }, []);

  useEffect(() => {
    loadJournalEntries();
  }, [loadJournalEntries]);

  const [formState, setFormState] = useState(null); // { item?: entry } | null
  const [galleryItem, setGalleryItem] = useState(null);
  const [deleting, setDeleting] = useState(null);

  // Toast
  const [toast, setToast] = useState({ show: false, message: "", type: "success" });
  const toastTimer = useRef(null);
  useEffect(() => () => clearTimeout(toastTimer.current), []);
  const showToast = (message, type = "success") => {
    clearTimeout(toastTimer.current);
    setToast({ show: true, message, type });
    toastTimer.current = setTimeout(() => setToast((t) => ({ ...t, show: false })), 3000);
  };

  useEffect(() => {
    if (harianFailed || projectFailed)
      showToast("Penyimpanan browser penuh, perubahan terakhir tidak tersimpan permanen.", "error");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [harianFailed, projectFailed]);

  const isHarian = viewMode === "harian";
  const activeData = isHarian ? dataHarian : dataProject;
  const setActiveData = isHarian ? setDataHarian : setDataProject;
  const label = isHarian ? "jurnal harian" : "catatan project";

  // Periode PKL dari profil siswa; batas akhir tidak melewati hari ini
  const minDate = profile?.penempatan?.mulai || PKL.mulai;
  const selesaiPkl = profile?.penempatan?.selesai || PKL.selesai;
  const maxDate = selesaiPkl < todayISO() ? selesaiPkl : todayISO();

  // Pilihan bulan mengikuti masa PKL (bulan terbaru di atas)
  const monthOptions = useMemo(() => buildMonthRange(minDate, maxDate).reverse(), [minDate, maxDate]);

  const filtered = useMemo(
    () =>
      activeData
        .filter((d) => selectedMonth === "ALL" || monthKey(d.tanggal) === selectedMonth)
        .filter((d) => selectedStatus === "ALL" || d.status === selectedStatus)
        .sort((a, b) => b.tanggal.localeCompare(a.tanggal)),
    [activeData, selectedMonth, selectedStatus]
  );

  const revisiCount = activeData.filter((d) => d.status === STATUS.REVISI).length;
  const hasFilter = selectedMonth !== "ALL" || selectedStatus !== "ALL";

  const handleSwitch = (mode) => {
    setViewMode(mode);
    setSelectedMonth("ALL");
    setSelectedStatus("ALL");
    loadJournalEntries(mode === "harian");
  };

  /* ---------- EDIT: jurnal disetujui tidak boleh diubah ---------- */
  const openEdit = (item) => {
    if (isLocked(item)) {
      showToast("Jurnal yang sudah disetujui tidak bisa diubah.", "error");
      return;
    }
    setFormState({ item });
  };

  /* ---------- CREATE & UPDATE ---------- */
  // Catatan: penguncian ini hanya di tampilan. Saat ada backend, server juga harus menolaknya.
  const save = async (entry) => {
    const old = formState?.item;
    if (old && isLocked(old)) {
      showToast("Jurnal yang sudah disetujui tidak bisa diubah.", "error");
      setFormState(null);
      return;
    }
    if (!getToken()) {
      showToast("Sesi login tidak ditemukan. Silakan login ulang.", "error");
      return;
    }
    const payload = isHarian
      ? {
          local_date: entry.tanggal || todayISO(),
          description: entry.uraian || entry.kegiatan || entry.deskripsi || "",
          obstacles: entry.kendala || undefined,
          next_plan: entry.rencana || undefined,
        }
      : {
          title: entry.namaProject || entry.judul || entry.kegiatan || "Catatan Project",
          description:
            [
              entry.perencanaan ? `Perencanaan: ${entry.perencanaan}` : "",
              entry.pelaksanaan ? `Pelaksanaan: ${entry.pelaksanaan}` : "",
              entry.deskripsi || entry.kegiatan || "",
            ]
              .filter(Boolean)
              .join("\n\n") || "Catatan kegiatan project PKL.",
          started_at: entry.tanggal || todayISO(),
        };
    const baseUrl = isHarian ? "/api/student/journals" : "/api/student/projects";
    const res = old
      ? await api(`${baseUrl}/${old.id}`, { method: "PATCH", body: payload })
      : await api(baseUrl, { method: "POST", body: payload });
    if (!res.ok) {
      showToast(res.data?.message || "Gagal menyimpan ke server.", "error");
      return;
    }
    const savedRow = res.data?.data ?? res.data;
    if (savedRow && typeof savedRow === "object") {
      if (isHarian) {
        const norm = normalizeJournalItem(savedRow);
        setDataHarian((prev) => old ? prev.map((x) => (x.id === old.id ? norm : x)) : [norm, ...prev]);
      } else {
        const norm = normalizeProjectItem(savedRow);
        setDataProject((prev) => old ? prev.map((x) => (x.id === old.id ? norm : x)) : [norm, ...prev]);
      }
    } else {
      await loadJournalEntries(isHarian);
    }
    setFormState(null);
    showToast(old ? "Perubahan berhasil disimpan." : "Berhasil disimpan.");
  };

  /* ---------- DELETE ---------- */
  const confirmDelete = async () => {
    if (!deleting) return;
    if (isLocked(deleting)) {
      showToast("Jurnal yang sudah disetujui tidak bisa dihapus.", "error");
      setDeleting(null);
      return;
    }
    showToast("Data yang sudah terkirim tidak dapat dihapus langsung oleh siswa.", "error");
    setDeleting(null);
  };

  const isEdit = !!formState?.item;
  const formTitle = `${isEdit ? "Edit" : "Tambah"} ${isHarian ? "Jurnal Harian" : "Catatan Project"}`;
  const formExisting = activeData.filter((d) => d.id !== formState?.item?.id);

  return (
    <div>
      {/* TOAST */}
      <div
        className={`fixed top-4 right-4 left-4 sm:left-auto z-[70] transition-all duration-300 ${
          toast.show ? "opacity-100 translate-y-0" : "opacity-0 -translate-y-4 pointer-events-none"
        }`}
        role="status"
        aria-live="polite"
      >
        <div className="bg-slate-900 text-white px-4 py-3 rounded-2xl shadow-xl flex items-center gap-3 sm:w-fit sm:ml-auto">
          <Bell
            className={`w-5 h-5 shrink-0 ${
              toast.type === "error" ? "text-rose-400" : "text-emerald-400"
            }`}
          />
          <span className="text-xs font-medium">{toast.message}</span>
        </div>
      </div>
      <div className="space-y-5 sm:space-y-6 pb-24">
          {/* HEADER */}
          <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div>
                <h1 className="mt-0.5 text-xl sm:text-2xl font-bold text-slate-900">
                  Jurnal Kegiatan Harian
                </h1>
                <p className="text-xs text-slate-500 mt-1">
                  Catat rutinitas kerja dan dokumentasi proyek PKL kamu setiap hari.
                </p>
              </div>
            </div>

            <select
              value={viewMode}
              onChange={(e) => handleSwitch(e.target.value)}
              aria-label="Pilih jenis catatan"
              className="w-full sm:w-auto px-4 py-2.5 min-h-[44px] bg-white border border-slate-300 rounded-xl text-xs font-bold text-slate-700 shadow-xs focus:outline-emerald-500 cursor-pointer"
            >
              <option value="harian">Jurnal Kegiatan PKL (Harian)</option>
              <option value="project">Catatan Kegiatan PKL (Project)</option>
            </select>
          </header>

          {/* RIWAYAT */}
          <section className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <h2 className="text-sm sm:text-base font-bold text-slate-900">
                Riwayat {isHarian ? "Jurnal Kegiatan Harian" : "Catatan Project"}
              </h2>

              <div className="grid grid-cols-2 sm:flex sm:items-center gap-2 w-full sm:w-auto">
                <select
                  value={selectedStatus}
                  onChange={(e) => setSelectedStatus(e.target.value)}
                  aria-label="Filter status"
                  className="w-full sm:w-auto px-3 py-2 min-h-[44px] bg-white border border-slate-300 rounded-xl text-xs font-semibold text-slate-600 shadow-xs focus:outline-emerald-500 cursor-pointer"
                >
                  <option value="ALL">Semua status</option>
                  {Object.values(STATUS).map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>

                <select
                  value={selectedMonth}
                  onChange={(e) => setSelectedMonth(e.target.value)}
                  aria-label="Filter bulan"
                  className="w-full sm:w-auto px-3 py-2 min-h-[44px] bg-white border border-slate-300 rounded-xl text-xs font-semibold text-slate-600 shadow-xs focus:outline-emerald-500 cursor-pointer"
                >
                  <option value="ALL">Semua bulan</option>
                  {monthOptions.map((key) => (
                    <option key={key} value={key}>
                      {monthLabel(key)}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* PENGINGAT REVISI */}
            {revisiCount > 0 && selectedStatus !== STATUS.REVISI && (
              <div className="flex items-center justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700">
                <span className="font-medium">
                  {revisiCount} {label} perlu direvisi sesuai komentar mentor.
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedStatus(STATUS.REVISI)}
                  className="font-bold underline underline-offset-2 cursor-pointer shrink-0"
                >
                  Tampilkan
                </button>
              </div>
            )}
            {/* EMPTY STATE */}
            {filtered.length === 0 && (
              <div className="bg-white rounded-3xl border border-dashed border-slate-300 p-10 text-center space-y-2">
                <BookOpen className="w-8 h-8 mx-auto text-slate-300" />
                <p className="text-sm font-bold text-slate-700">
                  {hasFilter ? "Tidak ada catatan yang cocok" : "Belum ada catatan"}
                </p>
                <p className="text-xs text-slate-500">
                  {hasFilter
                    ? "Ubah filter status atau bulan untuk melihat catatan lain."
                    : "Tekan tombol + di pojok kanan bawah untuk menambahkan catatan."}
                </p>
              </div>
            )}

            {/* CARD HARIAN */}
            {isHarian &&
              filtered.map((item) => (
                <article
                  key={item.id}
                  className="bg-white p-5 sm:p-6 rounded-3xl shadow-xs border border-slate-100 space-y-3"
                >
                  <div className="flex flex-wrap items-center gap-2 text-slate-800 font-bold text-xs border-b border-slate-100 pb-3">
                    <Calendar className="w-4 h-4 text-emerald-600" />
                    <span>{formatTanggal(item.tanggal)}</span>
                    <StatusBadge status={item.status} />
                    <CardActions
                      locked={isLocked(item)}
                      onEdit={() => openEdit(item)}
                      onDelete={() => setDeleting(item)}
                    />
                  </div>
                  <div className="space-y-1 pt-1">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                      Uraian Pekerjaan / Rutinitas :
                    </span>
                    <p className="text-xs text-slate-700 font-medium leading-relaxed break-words">
                      {item.uraian}
                    </p>
                  </div>
                  <MentorNote item={item} />
                </article>
              ))}

            {/* CARD PROJECT */}
            {!isHarian &&
              filtered.map((item) => (
                <article
                  key={item.id}
                  className="bg-white p-5 sm:p-6 rounded-3xl shadow-xs border border-slate-100 space-y-4"
                >
                  <div className="flex flex-wrap items-center gap-2 text-slate-800 font-bold text-xs border-b border-slate-100 pb-3">
                    <Calendar className="w-4 h-4 text-emerald-600" />
                    <span>{formatTanggal(item.tanggal)}</span>
                    <StatusBadge status={item.status} />
                    <CardActions
                      locked={isLocked(item)}
                      onEdit={() => openEdit(item)}
                      onDelete={() => setDeleting(item)}
                    />
                  </div>

                  <div className="space-y-3 text-xs">
                    <Row label="Nama Pekerjaan / Project :" bold>
                      {item.namaProject}
                    </Row>
                    <Row label="Perencanaan Kegiatan (Jadwal Kegiatan) :">{item.perencanaan}</Row>
                    <Row label="Catatan Instruktur :">{item.catatanInstruktur || "-"}</Row>
                    <Row label="Pelaksanaan Kegiatan / Hasil (Uraian Proses Kerja Dan Foto) :">
                      {item.pelaksanaan}
                    </Row>

                    {item.fotos.length > 0 ? (
                      <button
                        type="button"
                        onClick={() => setGalleryItem(item)}
                        className="text-[11px] font-bold text-emerald-600 hover:text-emerald-700 flex items-center gap-1 cursor-pointer"
                      >
                        See All ({item.fotos.length}) &gt;
                      </button>
                    ) : (
                      <span className="text-[11px] text-slate-400">Tidak ada foto</span>
                    )}

                    <MentorNote item={item} />
                  </div>
                </article>
              ))}
          </section>
      </div>

      {/* TOMBOL TAMBAH */}
      <button
        type="button"
        onClick={() => setFormState({})}
        className="fixed bottom-5 right-5 sm:bottom-8 sm:right-8 w-13 h-13 sm:w-14 sm:h-14 bg-emerald-800 hover:bg-emerald-900 text-white rounded-full flex items-center justify-center shadow-lg transition-transform active:scale-95 z-30 cursor-pointer min-h-[44px] min-w-[44px]"
        title={`Tambah ${label}`}
        aria-label={`Tambah ${label}`}
      >
        <Plus className="w-6 h-6 sm:w-7 sm:h-7" />
      </button>

      {/* MODAL FORM (TAMBAH / EDIT) */}
      {formState && (
        <Modal title={formTitle} onClose={() => setFormState(null)}>
          {isHarian ? (
            <FormHarian
              key={formState.item?.id ?? "new"}
              initial={formState.item}
              existing={formExisting}
              minDate={minDate}
              maxDate={maxDate}
              onSubmit={save}
              onCancel={() => setFormState(null)}
            />
          ) : (
            <FormProject
              key={formState.item?.id ?? "new"}
              initial={formState.item}
              existing={formExisting}
              minDate={minDate}
              maxDate={maxDate}
              onSubmit={save}
              onCancel={() => setFormState(null)}
            />
          )}
        </Modal>
      )}

      {/* MODAL GALERI */}
      {galleryItem && <GalleryModal item={galleryItem} onClose={() => setGalleryItem(null)} />}

      {/* MODAL KONFIRMASI HAPUS */}
      {deleting && (
        <ConfirmDelete
          item={deleting}
          label={label}
          onConfirm={confirmDelete}
          onCancel={() => setDeleting(null)}
        />
      )}
    </div>
  );
}

export default JurnalPage;