import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { usePage } from "@inertiajs/react";
import { Editor } from "@tinymce/tinymce-react";
import { PKL } from "../utils/profile";
import useProfile from "../hooks/useProfile";
import usePeriodStatus from "../hooks/usePeriodStatus";
import { api } from "../utils/api";
import { getToken } from "../utils/auth";
import { fileToCompressedDataUrl } from "../utils/attendance";
import {
  ArrowRight,
  Bell,
  BookOpen,
  Calendar,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  FolderKanban,
  Image as ImageIcon,
  Loader2,
  Lock,
  MessageSquare,
  Pencil,
  Plus,
  SlidersHorizontal,
  Trash2,
  X,
} from "lucide-react";

/* ============================== KONSTANTA & HELPER ============================== */

const MAX_FOTO = 5;
const MAX_UKURAN_MB = 5;
const MIN_KARAKTER = 50;
const INITIAL_VISIBLE = 6;

const STATUS = {
  MENUNGGU: "Menunggu Verifikasi",
  DISETUJUI: "Disetujui",
  REVISI: "Perlu Revisi",
};

const isLocked = (item) => item?.status === STATUS.DISETUJUI;

const todayISO = () => new Date().toLocaleDateString("sv-SE");

const formatTanggal = (iso) => {
  if (!iso) return "-";
  return new Date(`${iso}T00:00:00`).toLocaleDateString("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
};

const getCompactDateParts = (iso) => {
  if (!iso) return { dayName: "-", dayNum: "-", monthName: "-" };
  const d = new Date(`${iso}T00:00:00`);
  const dayName = d
    .toLocaleDateString("id-ID", { weekday: "short" })
    .replace(".", "")
    .toUpperCase();
  const dayNum = String(d.getDate());
  const monthName = d
    .toLocaleDateString("id-ID", { month: "short" })
    .replace(".", "");
  return { dayName, dayNum, monthName };
};

const monthKey = (iso) => String(iso || "").slice(0, 7);

const monthLabel = (key) =>
  new Date(`${key}-01T00:00:00`).toLocaleDateString("id-ID", {
    month: "long",
    year: "numeric",
  });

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

const stripHtml = (html) => {
  if (!html) return "";
  const str = String(html);
  if (typeof document !== "undefined") {
    const tmp = document.createElement("div");
    tmp.innerHTML = str;
    return (tmp.textContent || tmp.innerText || "").replace(/\u00a0/g, " ").trim();
  }
  return str.replace(/<[^>]*>/g, " ").replace(/&nbsp;/gi, " ").replace(/\s+/g, " ").trim();
};

const sanitizeRichHtml = (html) => {
  if (!html) return "";
  const raw = String(html);
  if (!/<[a-z][\s\S]*>/i.test(raw)) {
    return raw
      .split(/\n+/)
      .map((line) => `<p>${line.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")}</p>`)
      .join("");
  }
  if (typeof document === "undefined") return raw;
  const tpl = document.createElement("template");
  tpl.innerHTML = raw;
  tpl.content.querySelectorAll("script,style,iframe,object,embed,form,input,textarea,button").forEach((el) => el.remove());
  tpl.content.querySelectorAll("*").forEach((el) => {
    for (const attr of Array.from(el.attributes)) {
      const name = attr.name.toLowerCase();
      const val = attr.value.trim().toLowerCase();
      if (name.startsWith("on") || ((name === "href" || name === "src") && val.startsWith("javascript:"))) {
        el.removeAttribute(attr.name);
      }
    }
    if (el.tagName === "A") {
      el.setAttribute("target", "_blank");
      el.setAttribute("rel", "noopener noreferrer");
    }
  });
  return tpl.innerHTML;
};

const normalizeText = (s) => stripHtml(s).toLowerCase().replace(/\s+/g, " ").trim();

const countHtmlImages = (html) =>
  (String(html || "").match(/<img\b[^>]*>/gi) || []).length;

function TinyMceField({
  value,
  onChange,
  placeholder,
  height = 220,
  error,
  allowImage = false,
  maxImages = MAX_FOTO,
  onImageError,
}) {
  const editorRef = useRef(null);

  const handleImagePick = (cb) => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "image/*";
    input.onchange = async () => {
      const file = input.files?.[0];
      if (!file) return;

      if (!file.type.startsWith("image/")) {
        onImageError?.(`"${file.name}" bukan file gambar.`);
        return;
      }
      if (file.size > MAX_UKURAN_MB * 1024 * 1024) {
        onImageError?.(`Ukuran foto "${file.name}" melebihi ${MAX_UKURAN_MB} MB.`);
        return;
      }

      const currentHtml = editorRef.current?.getContent() || value || "";
      if (countHtmlImages(currentHtml) >= maxImages) {
        onImageError?.(`Maksimal ${maxImages} foto dalam satu catatan.`);
        return;
      }

      try {
        const compressedUrl = await fileToCompressedDataUrl(file);
        onImageError?.("");
        cb(compressedUrl, { alt: file.name.replace(/\.[^.]+$/, "") });
      } catch {
        onImageError?.("Gagal memproses gambar. Coba pilih foto lain.");
      }
    };
    input.click();
  };

  return (
    <div
      className={`overflow-hidden rounded-xl border bg-white transition-colors ${
        error
          ? "border-rose-400 ring-2 ring-rose-200"
          : "border-gray-200 focus-within:border-[#1B5E3A] focus-within:ring-2 focus-within:ring-[#1B5E3A]/20"
      }`}
    >
      <Editor
        tinymceScriptSrc="/tinymce/tinymce.min.js"
        licenseKey="gpl"
        onInit={(_evt, editor) => {
          editorRef.current = editor;
        }}
        value={value}
        onEditorChange={(content) => onChange(content)}
        init={{
          height,
          menubar: false,
          branding: false,
          promotion: false,
          statusbar: false,
          placeholder,
          plugins: allowImage ? ["lists", "link", "autolink", "image"] : ["lists", "link", "autolink"],
          toolbar: allowImage
            ? "undo redo | bold italic underline | bullist numlist | image link removeformat"
            : "undo redo | bold italic underline | bullist numlist | link removeformat",
          toolbar_mode: "sliding",
          ...(allowImage
            ? {
                file_picker_types: "image",
                image_dimensions: false,
                automatic_uploads: true,
                file_picker_callback: handleImagePick,
                images_upload_handler: async (blobInfo) => {
                  const currentHtml = editorRef.current?.getContent() || "";
                  if (countHtmlImages(currentHtml) > maxImages) {
                    throw new Error(`Maksimal ${maxImages} foto dalam satu catatan.`);
                  }
                  const file = new File([blobInfo.blob()], blobInfo.filename() || "dokumentasi.jpg", {
                    type: blobInfo.blob().type || "image/jpeg",
                  });
                  return await fileToCompressedDataUrl(file);
                },
              }
            : {}),
          skin: "oxide",
          content_css: "default",
          content_style: `
            body {
              font-family: ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
              font-size: 13px;
              line-height: 1.6;
              color: #111827;
              margin: 12px 14px;
            }
            body.mce-content-body[data-mce-placeholder]:not(.mce-visualblocks)::before {
              color: #9ca3af;
              font-style: normal;
            }
            p { margin: 0 0 8px; }
            p:last-child { margin-bottom: 0; }
            ul, ol { margin: 0 0 8px; padding-left: 20px; }
            a { color: #14472B; text-decoration: underline; }
            img {
              max-width: 100%;
              height: auto;
              border-radius: 10px;
              margin: 8px 0;
              border: 1px solid #e5e7eb;
              display: block;
            }
          `,
        }}
      />
    </div>
  );
}

function RichHtmlView({ html, className = "" }) {
  const clean = useMemo(() => sanitizeRichHtml(html), [html]);
  return (
    <div
      className={`[&_p]:mb-2 [&_p:last-child]:mb-0 [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:mb-2 [&_ol]:list-decimal [&_ol]:pl-5 [&_ol]:mb-2 [&_li]:my-0.5 [&_a]:text-[#14472B] [&_a]:underline [&_strong]:font-bold [&_b]:font-bold [&_em]:italic [&_img]:max-w-full [&_img]:h-auto [&_img]:rounded-xl [&_img]:my-2.5 [&_img]:border [&_img]:border-gray-200 ${className}`}
      dangerouslySetInnerHTML={{ __html: clean }}
    />
  );
}

/* ============================== MODE DROPDOWN (KANAN HEADER) ============================== */

function ViewModeDropdown({ value, onChange }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const onOutside = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    const onKey = (e) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onOutside);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onOutside);
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  const modes = [
    {
      value: "harian",
      label: "Jurnal Harian",
      desc: "Catatan aktivitas & rutinitas kerja harian",
      icon: BookOpen,
    },
    {
      value: "project",
      label: "Catatan Project",
      desc: "Dokumentasi & progres pengerjaan proyek PKL",
      icon: FolderKanban,
    },
  ];

  const activeMode = modes.find((m) => m.value === value) || modes[0];
  const ActiveIcon = activeMode.icon;

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="listbox"
        aria-expanded={open}
        className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-semibold transition-colors cursor-pointer focus:outline-none ${
          open
            ? "border-[#14472B]/40 bg-[#E8F3EC]/60 text-[#0D3B22]"
            : "border-gray-200 bg-[#F6F7F5] text-[#111827] hover:bg-gray-100/80"
        }`}
      >
        <ActiveIcon className="h-3.5 w-3.5 text-[#14472B] shrink-0" />
        <span>{activeMode.label}</span>
        <ChevronDown
          className={`h-3.5 w-3.5 text-gray-400 transition-transform duration-200 ${
            open ? "rotate-180 text-[#14472B]" : ""
          }`}
        />
      </button>

      {open && (
        <div
          role="listbox"
          className="absolute right-0 mt-2 w-72 rounded-2xl border border-gray-200/90 bg-white p-1.5 shadow-xl z-30"
        >
          <p className="px-3 pt-1.5 pb-1 text-[10px] font-bold uppercase tracking-wider text-gray-400">
            Jenis Catatan
          </p>

          {modes.map((m) => {
            const Icon = m.icon;
            const selected = m.value === value;
            return (
              <button
                key={m.value}
                type="button"
                role="option"
                aria-selected={selected}
                onClick={() => {
                  onChange(m.value);
                  setOpen(false);
                }}
                className={`flex w-full items-start justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition-colors cursor-pointer ${
                  selected ? "bg-[#E8F3EC]/70" : "hover:bg-gray-50"
                }`}
              >
                <div className="flex items-start gap-2.5 min-w-0">
                  <div
                    className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${
                      selected
                        ? "bg-[#14472B] text-white"
                        : "bg-gray-100 text-gray-500"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                  </div>
                  <div className="min-w-0">
                    <p
                      className={`text-xs font-bold ${
                        selected ? "text-[#0D3B22]" : "text-[#111827]"
                      }`}
                    >
                      {m.label}
                    </p>
                    <p className="mt-0.5 text-[11px] text-gray-500 leading-snug">
                      {m.desc}
                    </p>
                  </div>
                </div>

                {selected && (
                  <Check className="mt-1 h-4 w-4 shrink-0 text-[#14472B]" />
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* ============================== KASTA 3: FILTER SELECT ============================== */

function FilterSelect({ value, onChange, options, ariaLabel }) {
  const isFiltered = value !== "ALL";
  return (
    <div className="relative inline-flex items-center">
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-label={ariaLabel}
        className={`h-8 appearance-none rounded-lg border pl-2.5 pr-7 text-xs transition-colors cursor-pointer focus:outline-none ${
          isFiltered
            ? "border-[#14472B]/35 bg-[#E8F3EC]/50 font-semibold text-[#0D3B22]"
            : "border-gray-200/90 bg-white font-medium text-gray-600 hover:border-gray-300 hover:text-[#111827]"
        }`}
      >
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
      <ChevronDown
        className={`pointer-events-none absolute right-2 h-3 w-3 ${
          isFiltered ? "text-[#0D3B22]" : "text-gray-400"
        }`}
      />
    </div>
  );
}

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
        } mx-auto max-h-[90vh] overflow-y-auto rounded-2xl shadow-2xl border border-gray-200/80`}
      >
        <div className="sticky top-0 z-10 bg-white flex items-center justify-between px-5 sm:px-6 py-4 border-b border-gray-100">
          <h3 className="text-sm sm:text-base font-extrabold text-[#111827]">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="p-2 rounded-xl text-gray-400 hover:text-gray-700 hover:bg-gray-100 flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-5 sm:p-6">{children}</div>
      </div>
    </div>
  );
}

function Field({ label, error, hint, children }) {
  return (
    <div className="space-y-1.5">
      <label className="block text-[11px] font-bold text-gray-600">
        {label} <span className="text-rose-500">*</span>
      </label>
      {children}
      {hint && !error && <p className="text-[11px] text-gray-400">{hint}</p>}
      {error && <p className="text-[11px] text-rose-600 font-medium">{error}</p>}
    </div>
  );
}

const inputClass = (error) =>
  `w-full px-3.5 py-2.5 bg-white border rounded-xl text-xs text-[#111827] placeholder:text-gray-400 focus:outline-none focus:ring-2 ${
    error
      ? "border-rose-400 focus:ring-rose-200"
      : "border-gray-200 focus:ring-[#1B5E3A]/20 focus:border-[#1B5E3A]"
  }`;

function FormActions({ onCancel, submitLabel, disabled = false }) {
  return (
    <div className="flex gap-3 pt-2">
      <button
        type="button"
        onClick={onCancel}
        className="flex-1 px-4 py-2.5 rounded-xl border border-gray-200 text-xs font-bold text-gray-600 hover:bg-gray-50 cursor-pointer"
      >
        Batal
      </button>
      <button
        type="submit"
        disabled={disabled}
        className="flex-1 px-4 py-2.5 rounded-xl bg-[#14472B] hover:bg-[#0D3B22] disabled:opacity-50 text-white text-xs font-bold transition-colors cursor-pointer"
      >
        {submitLabel}
      </button>
    </div>
  );
}

function StatusInline({ status, locked }) {
  const cfg =
    status === STATUS.DISETUJUI
      ? { label: "Disetujui", dot: "bg-emerald-500", text: "text-emerald-700" }
      : status === STATUS.REVISI
      ? { label: "Revisi", dot: "bg-rose-500", text: "text-rose-700" }
      : { label: "Menunggu", dot: "bg-amber-500", text: "text-amber-700" };

  return (
    <div className="flex flex-wrap items-center gap-2 text-xs">
      <span className={`inline-flex items-center gap-1.5 font-bold ${cfg.text}`}>
        <span className={`h-1.5 w-1.5 rounded-full ${cfg.dot}`} />
        <span>{cfg.label}</span>
      </span>

      {locked && (
        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-gray-400">
          <Lock className="h-3 w-3" />
          <span>Terkunci</span>
        </span>
      )}
    </div>
  );
}

function MentorNote({ item }) {
  if (!item?.komentarMentor) return null;
  return (
    <div className="mt-2 flex gap-2 rounded-xl bg-[#F6F7F5] border border-gray-200/80 px-3 py-2 text-xs">
      <MessageSquare className="w-3.5 h-3.5 text-gray-400 shrink-0 mt-0.5" />
      <div className="min-w-0">
        <span className="font-bold text-gray-700">Komentar mentor: </span>
        <span className="text-gray-600 break-words">{item.komentarMentor}</span>
      </div>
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

  const plainLength = useMemo(() => stripHtml(form.uraian).length, [form.uraian]);

  const validate = () => {
    const e = {};
    const plain = stripHtml(form.uraian);

    if (!form.tanggal) e.tanggal = "Tanggal wajib diisi.";
    else if (form.tanggal < minDate || form.tanggal > maxDate)
      e.tanggal = "Tanggal harus berada dalam periode PKL kamu.";
    else if (existing.some((d) => d.tanggal === form.tanggal))
      e.tanggal = "Jurnal untuk tanggal ini sudah ada. Edit jurnal yang sudah ada.";

    if (!plain) e.uraian = "Uraian pekerjaan wajib diisi.";
    else if (plain.length < MIN_KARAKTER)
      e.uraian = `Uraian minimal ${MIN_KARAKTER} karakter (sekarang ${plain.length}).`;
    else {
      const prev = form.tanggal ? findPrevious(existing, form.tanggal) : null;
      if (prev && normalizeText(prev.uraian) === normalizeText(plain))
        e.uraian = "Isinya sama persis dengan jurnal sebelumnya. Tuliskan kegiatan hari ini.";
    }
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
      uraian: form.uraian.trim(),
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
          onChange={(e) => setForm({ ...form, tanggal: e.target.value })}
          className={inputClass(errors.tanggal)}
        />
      </Field>

      <Field
        label="Uraian Pekerjaan / Rutinitas"
        error={errors.uraian}
        hint={`Minimal ${MIN_KARAKTER} karakter (${plainLength} sekarang).`}
      >
        <TinyMceField
          value={form.uraian}
          onChange={(val) => setForm((prev) => ({ ...prev, uraian: val }))}
          placeholder="Tuliskan detail kegiatan dan rutinitas kerja hari ini..."
          height={230}
          error={errors.uraian}
        />
      </Field>

      {initial?.status === STATUS.REVISI && (
        <p className="text-[11px] text-gray-500">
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
  const [imgWarning, setImgWarning] = useState("");
  const [errors, setErrors] = useState({});

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });
  const plainPelaksanaanLen = useMemo(() => stripHtml(form.pelaksanaan).length, [form.pelaksanaan]);
  const inlineImageCount = useMemo(() => countHtmlImages(form.pelaksanaan), [form.pelaksanaan]);
  const legacyFotoCount = initial?.fotos?.length ?? 0;

  const validate = () => {
    const e = {};
    const plainPerencanaan = stripHtml(form.perencanaan);
    const plainPelaksanaan = stripHtml(form.pelaksanaan);
    const totalImages = countHtmlImages(form.pelaksanaan) + legacyFotoCount;

    if (!form.tanggal) e.tanggal = "Tanggal wajib diisi.";
    else if (form.tanggal < minDate || form.tanggal > maxDate)
      e.tanggal = "Tanggal harus berada dalam periode PKL kamu.";
    if (!form.namaProject.trim()) e.namaProject = "Nama pekerjaan / project wajib diisi.";
    if (!plainPerencanaan) e.perencanaan = "Perencanaan kegiatan wajib diisi.";

    if (!plainPelaksanaan) e.pelaksanaan = "Pelaksanaan kegiatan wajib diisi.";
    else if (plainPelaksanaan.length < MIN_KARAKTER)
      e.pelaksanaan = `Pelaksanaan minimal ${MIN_KARAKTER} karakter (sekarang ${plainPelaksanaan.length}).`;
    else if (totalImages === 0)
      e.pelaksanaan = "Sisipkan minimal 1 foto dokumentasi lewat ikon gambar pada toolbar di atas.";
    else if (totalImages > MAX_FOTO)
      e.pelaksanaan = `Maksimal ${MAX_FOTO} foto dokumentasi (sekarang ${totalImages}).`;
    else {
      const prev = form.tanggal ? findPrevious(existing, form.tanggal) : null;
      if (prev && normalizeText(prev.pelaksanaan) === normalizeText(plainPelaksanaan))
        e.pelaksanaan = "Isinya sama persis dengan catatan sebelumnya. Tuliskan kegiatan terbaru.";
    }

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
      fotos: initial?.fotos ?? [],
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
        <TinyMceField
          value={form.perencanaan}
          onChange={(val) => setForm((prev) => ({ ...prev, perencanaan: val }))}
          placeholder="Tuliskan rencana atau target pengerjaan proyek..."
          height={150}
          error={errors.perencanaan}
        />
      </Field>

      <Field
        label="Pelaksanaan Kegiatan / Hasil (Uraian Proses Kerja & Dokumentasi Foto)"
        error={errors.pelaksanaan}
        hint={`Minimal ${MIN_KARAKTER} karakter (${plainPelaksanaanLen} sekarang) · ${inlineImageCount}/${MAX_FOTO} foto terlampir (maks. ${MAX_UKURAN_MB} MB/foto).`}
      >
        <TinyMceField
          value={form.pelaksanaan}
          onChange={(val) => setForm((prev) => ({ ...prev, pelaksanaan: val }))}
          placeholder="Uraikan langkah proses kerja dan sisipkan foto dokumentasi lewat ikon gambar di toolbar..."
          height={240}
          error={errors.pelaksanaan}
          allowImage
          maxImages={MAX_FOTO}
          onImageError={setImgWarning}
        />
        {imgWarning && <p className="text-[11px] text-amber-600 font-medium">{imgWarning}</p>}
      </Field>

      {initial?.status === STATUS.REVISI && (
        <p className="text-[11px] text-gray-500">
          Setelah disimpan, catatan ini kembali berstatus {STATUS.MENUNGGU}.
        </p>
      )}

      <FormActions
        onCancel={onCancel}
        submitLabel={initial ? "Simpan Perubahan" : "Simpan"}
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
    <Modal title={`Dokumentasi · ${formatTanggal(item.tanggal)}`} onClose={onClose} wide>
      <div className="space-y-3">
        <div className="relative bg-gray-100 rounded-2xl overflow-hidden flex items-center justify-center aspect-video">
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

        <p className="text-center text-[11px] font-semibold text-gray-500">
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
                i === index ? "border-[#14472B]" : "border-transparent opacity-70 hover:opacity-100"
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

/* ============================== DETAIL MODAL ============================== */

function DetailModal({ item, isHarian, onClose, onEdit, onOpenGallery }) {
  if (!item) return null;
  const locked = isLocked(item);

  return (
    <Modal
      title={isHarian ? "Detail Jurnal Harian" : "Detail Catatan Project"}
      onClose={onClose}
    >
      <div className="space-y-4 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-100 pb-3">
          <div className="flex items-center gap-2 font-bold text-[#111827]">
            <Calendar className="h-4 w-4 text-[#1B5E3A]" />
            <span>{formatTanggal(item.tanggal)}</span>
          </div>
          <StatusInline status={item.status} locked={locked} />
        </div>

        {isHarian ? (
          <div className="space-y-1.5">
            <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
              Uraian Pekerjaan / Rutinitas
            </span>
            <RichHtmlView html={stripHtml(item.uraian)} className="leading-relaxed text-[#111827]" />
          </div>
        ) : (
          <div className="space-y-3">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
                Nama Pekerjaan / Project
              </span>
              <p className="mt-0.5 font-bold text-[#111827]">{item.namaProject}</p>
            </div>
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
                Perencanaan Kegiatan
              </span>
              <RichHtmlView html={item.perencanaan} className="mt-0.5 leading-relaxed text-gray-700" />
            </div>
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
                Catatan Instruktur
              </span>
              <p className="mt-0.5 text-gray-700">{item.catatanInstruktur || "-"}</p>
            </div>
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
                Pelaksanaan Kegiatan / Hasil
              </span>
              <RichHtmlView html={item.pelaksanaan} className="mt-0.5 leading-relaxed text-[#111827]" />
            </div>
            {item.fotos?.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenGallery(item);
                }}
                className="inline-flex items-center gap-1 font-bold text-[#1B5E3A] hover:underline cursor-pointer"
              >
                <span>Lihat Dokumentasi Foto ({item.fotos.length})</span>
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        )}

        <MentorNote item={item} />

        <div className="flex items-center justify-end gap-2.5 border-t border-gray-100 pt-3">
          {!locked && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onEdit(item);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#14472B] px-4 py-2 text-xs font-bold text-white hover:bg-[#0D3B22] cursor-pointer"
            >
              <Pencil className="h-3.5 w-3.5" />
              <span>Ubah Catatan</span>
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-gray-200 px-4 py-2 text-xs font-bold text-gray-600 hover:bg-gray-50 cursor-pointer"
          >
            Tutup
          </button>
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
        <p className="text-xs text-gray-600 leading-relaxed">
          {label.charAt(0).toUpperCase() + label.slice(1)} tanggal{" "}
          <span className="font-bold text-[#111827]">{formatTanggal(item.tanggal)}</span> akan
          dihapus dan tidak bisa dikembalikan.
        </p>
        <div className="flex gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="flex-1 px-4 py-2.5 rounded-xl border border-gray-200 text-xs font-bold text-gray-600 hover:bg-gray-50 cursor-pointer"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="flex-1 px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer"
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
  const { url } = usePage();
  const { profile } = useProfile();
  const { isLocked: periodLocked, message: periodLockMessage } = usePeriodStatus();

  const [viewMode, setViewMode] = useState("harian"); // 'harian' | 'project'
  const [selectedMonth, setSelectedMonth] = useState("ALL");
  const [selectedStatus, setSelectedStatus] = useState("ALL");
  const [showAllEntries, setShowAllEntries] = useState(false);

  const searchQuery = useMemo(() => {
    const idx = url.indexOf("?");
    if (idx === -1) return "";
    const params = new URLSearchParams(url.slice(idx + 1));
    return (params.get("q") || "").trim().toLowerCase();
  }, [url]);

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

  const loadJournalEntries = useCallback(async (targetIsHarian = true) => {
    if (!getToken()) return;
    const endpoint = targetIsHarian ? "/api/student/journals" : "/api/student/projects";
    const res = await api(endpoint);
    if (!res.ok) return;
    const rows = Array.isArray(res.data?.data)
      ? res.data.data
      : Array.isArray(res.data)
      ? res.data
      : [];
    if (targetIsHarian) {
      const mapped = rows.map(normalizeJournalItem);
      setDataHarian(mapped);
      try {
        sessionStorage.setItem("sipkl_cache_harian", JSON.stringify(mapped));
      } catch {}
    } else {
      const mapped = rows.map(normalizeProjectItem);
      setDataProject(mapped);
      try {
        sessionStorage.setItem("sipkl_cache_project", JSON.stringify(mapped));
      } catch {}
    }
  }, []);

  useEffect(() => {
    loadJournalEntries(true);
  }, [loadJournalEntries]);

  const [formState, setFormState] = useState(null);
  const [detailItem, setDetailItem] = useState(null);
  const [galleryItem, setGalleryItem] = useState(null);
  const [deleting, setDeleting] = useState(null);

  const [toast, setToast] = useState({ show: false, message: "", type: "success" });
  const toastTimer = useRef(null);
  useEffect(() => () => clearTimeout(toastTimer.current), []);
  const showToast = (message, type = "success") => {
    clearTimeout(toastTimer.current);
    setToast({ show: true, message, type });
    toastTimer.current = setTimeout(() => setToast((t) => ({ ...t, show: false })), 3000);
  };

  const isHarian = viewMode === "harian";
  const activeData = isHarian ? dataHarian : dataProject;
  const label = isHarian ? "jurnal harian" : "catatan project";

  const minDate = profile?.penempatan?.mulai || PKL.mulai;
  const selesaiPkl = profile?.penempatan?.selesai || PKL.selesai;
  const maxDate = selesaiPkl < todayISO() ? selesaiPkl : todayISO();

  const monthOptions = useMemo(
    () => buildMonthRange(minDate, maxDate).reverse(),
    [minDate, maxDate]
  );

  const filtered = useMemo(() => {
    return activeData
      .filter((d) => selectedMonth === "ALL" || monthKey(d.tanggal) === selectedMonth)
      .filter((d) => selectedStatus === "ALL" || d.status === selectedStatus)
      .filter((d) => {
        if (!searchQuery) return true;
        const hay = [
          d.tanggal,
          d.uraian,
          d.namaProject,
          d.perencanaan,
          d.pelaksanaan,
          d.komentarMentor,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        return hay.includes(searchQuery);
      })
      .sort((a, b) => b.tanggal.localeCompare(a.tanggal));
  }, [activeData, selectedMonth, selectedStatus, searchQuery]);

  const visibleEntries = useMemo(() => {
    if (showAllEntries || searchQuery || selectedMonth !== "ALL" || selectedStatus !== "ALL") {
      return filtered;
    }
    return filtered.slice(0, INITIAL_VISIBLE);
  }, [filtered, showAllEntries, searchQuery, selectedMonth, selectedStatus]);

  const approvedCount = useMemo(
    () => activeData.filter((d) => d.status === STATUS.DISETUJUI).length,
    [activeData]
  );
  const revisiCount = useMemo(
    () => activeData.filter((d) => d.status === STATUS.REVISI).length,
    [activeData]
  );
  const hasFilter = selectedMonth !== "ALL" || selectedStatus !== "ALL" || Boolean(searchQuery);
  const hasDropdownFilter = selectedMonth !== "ALL" || selectedStatus !== "ALL";

  const handleSwitch = (mode) => {
    setViewMode(mode);
    setSelectedMonth("ALL");
    setSelectedStatus("ALL");
    setShowAllEntries(false);
    loadJournalEntries(mode === "harian");
  };

  const openEdit = (item) => {
    if (periodLocked) {
      showToast(periodLockMessage || "Periode PKL belum berjalan.", "error");
      return;
    }
    if (isLocked(item)) {
      showToast("Jurnal yang sudah disetujui tidak bisa diubah.", "error");
      return;
    }
    setFormState({ item });
  };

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
        const norm = normalizeJournalItem({ ...savedRow, uraian: entry.uraian });
        setDataHarian((prev) => {
          const next = old ? prev.map((x) => (x.id === old.id ? norm : x)) : [norm, ...prev];
          try {
            sessionStorage.setItem("sipkl_cache_harian", JSON.stringify(next));
          } catch {}
          return next;
        });
      } else {
        const norm = normalizeProjectItem({
          ...savedRow,
          namaProject: entry.namaProject,
          perencanaan: entry.perencanaan,
          pelaksanaan: entry.pelaksanaan,
          fotos: entry.fotos,
        });
        setDataProject((prev) => {
          const next = old ? prev.map((x) => (x.id === old.id ? norm : x)) : [norm, ...prev];
          try {
            sessionStorage.setItem("sipkl_cache_project", JSON.stringify(next));
          } catch {}
          return next;
        });
      }
    } else {
      await loadJournalEntries(isHarian);
    }

    setFormState(null);
    showToast(old ? "Perubahan berhasil disimpan." : "Berhasil disimpan.");
  };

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
    <div className="space-y-5">
      {/* TOAST */}
      <div
        className={`fixed top-16 lg:top-4 right-4 left-4 sm:left-auto z-[70] transition-all duration-300 ${
          toast.show ? "opacity-100 translate-y-0" : "opacity-0 -translate-y-4 pointer-events-none"
        }`}
        role="status"
        aria-live="polite"
      >
        <div className="bg-slate-900 text-white px-4 py-3 rounded-2xl shadow-xl flex items-center gap-3 sm:w-fit sm:ml-auto">
          <Bell
            className={`w-4 h-4 shrink-0 ${
              toast.type === "error" ? "text-rose-400" : "text-emerald-400"
            }`}
          />
          <span className="text-xs font-medium">{toast.message}</span>
        </div>
      </div>

      {/* KARTU UTAMA */}
      <section className="rounded-2xl border border-gray-200/80 bg-white shadow-2xs">
        {/* HEADER KARTU: Judul Bersih di Kiri, Mode Dropdown + Primary CTA di Kanan */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-gray-100 px-5 py-4 sm:px-6 sm:py-5">
          <div>
            <h2 className="text-base sm:text-lg font-extrabold tracking-tight text-[#111827]">
              {isHarian ? "Riwayat Jurnal Harian" : "Riwayat Catatan Project"}
            </h2>
            <p className="mt-0.5 text-xs text-gray-500">
              {activeData.length} entri · {approvedCount} disetujui pembimbing
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <ViewModeDropdown value={viewMode} onChange={handleSwitch} />

            <button
              type="button"
              disabled={periodLocked}
              title={periodLocked ? periodLockMessage : undefined}
              onClick={() => {
                if (periodLocked) {
                  showToast(periodLockMessage || "Periode PKL belum berjalan.", "error");
                  return;
                }
                setFormState({});
              }}
              className={`hidden sm:inline-flex shrink-0 items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold shadow-xs transition-colors ${
                periodLocked
                  ? "cursor-not-allowed border border-amber-200 bg-amber-50 text-amber-800"
                  : "bg-[#14472B] hover:bg-[#0D3B22] text-white cursor-pointer"
              }`}
            >
              {periodLocked ? <Lock className="h-4 w-4 text-amber-600" /> : <Plus className="h-4 w-4" />}
              <span>{periodLocked ? "Terkunci (Pra-Periode)" : isHarian ? "Tulis jurnal" : "Tulis project"}</span>
            </button>
          </div>
        </div>

        {/* SUB-TOOLBAR FILTER SEKUNDER */}
        <div className="flex flex-wrap items-center gap-2 border-b border-gray-100 bg-[#F9FAF9] px-5 py-2.5 sm:px-6">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-gray-400 mr-0.5">
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span>Saring</span>
          </span>

          <FilterSelect
            value={selectedStatus}
            onChange={setSelectedStatus}
            ariaLabel="Filter status"
            options={[
              { value: "ALL", label: "Semua status" },
              ...Object.values(STATUS).map((s) => ({ value: s, label: s })),
            ]}
          />

          <FilterSelect
            value={selectedMonth}
            onChange={setSelectedMonth}
            ariaLabel="Filter bulan"
            options={[
              { value: "ALL", label: "Semua bulan" },
              ...monthOptions.map((key) => ({ value: key, label: monthLabel(key) })),
            ]}
          />

          {hasDropdownFilter && (
            <button
              type="button"
              onClick={() => {
                setSelectedStatus("ALL");
                setSelectedMonth("ALL");
              }}
              className="text-[11px] font-semibold text-gray-400 hover:text-rose-600 px-1.5 py-1 cursor-pointer"
            >
              Reset
            </button>
          )}
        </div>

        {/* Pengingat Revisi */}
        {revisiCount > 0 && selectedStatus !== STATUS.REVISI && (
          <div className="flex items-center justify-between gap-3 border-b border-rose-100 bg-rose-50/80 px-5 py-2.5 text-xs text-rose-700 sm:px-6">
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

        {/* Empty State */}
        {visibleEntries.length === 0 ? (
          <div className="px-6 py-12 text-center space-y-2">
            <BookOpen className="w-8 h-8 mx-auto text-gray-300" />
            <p className="text-sm font-bold text-[#111827]">
              {hasFilter ? "Tidak ada catatan yang cocok" : `Belum ada ${label}`}
            </p>
            <p className="text-xs text-gray-500 max-w-sm mx-auto">
              {hasFilter
                ? "Ubah filter status, bulan, atau kata kunci pencarian untuk melihat catatan lain."
                : `Klik tombol "+ Tulis ${isHarian ? "jurnal" : "project"}" untuk mulai mencatat kegiatan PKL kamu.`}
            </p>
          </div>
        ) : (
          /* Daftar Card Jurnal dengan Kolom Tanggal Ringkas di Kiri */
          <div className="divide-y divide-gray-100">
            {visibleEntries.map((item) => {
              const { dayName, dayNum, monthName } = getCompactDateParts(item.tanggal);
              const locked = isLocked(item);

              return (
                <article
                  key={item.id}
                  className="group flex items-start gap-4 px-5 py-4 sm:px-6 hover:bg-gray-50/70 transition-colors"
                >
                  {/* Kolom Tanggal Ringkas (SEN / 30 / Nov) */}
                  <div className="w-11 shrink-0 pt-0.5 text-center select-none">
                    <span className="block text-[10px] font-bold uppercase tracking-wider text-gray-400">
                      {dayName}
                    </span>
                    <span className="block text-lg font-extrabold leading-tight text-[#111827]">
                      {dayNum}
                    </span>
                    <span className="block text-[11px] font-medium text-gray-400">
                      {monthName}
                    </span>
                  </div>

                  {/* Konten Utama */}
                  <div
                    onClick={() => setDetailItem(item)}
                    className="min-w-0 flex-1 cursor-pointer space-y-1.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <StatusInline status={item.status} locked={locked} />

                      {!locked && (
                        <div
                          onClick={(e) => e.stopPropagation()}
                          className="flex items-center gap-1"
                        >
                          <button
                            type="button"
                            onClick={() => openEdit(item)}
                            aria-label="Edit catatan"
                            title="Edit"
                            className="rounded-lg p-1 text-gray-400 hover:bg-emerald-50 hover:text-[#1B5E3A] cursor-pointer"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleting(item)}
                            aria-label="Hapus catatan"
                            title="Hapus"
                            className="rounded-lg p-1 text-gray-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      )}
                    </div>

                    {isHarian ? (
                      <>
                        <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
                          URAIAN PEKERJAAN / RUTINITAS
                        </p>
                        <p className="text-xs sm:text-[13px] font-medium text-[#111827] leading-relaxed break-words">
                          {item.uraian}
                        </p>
                      </>
                    ) : (
                      <div className="space-y-1">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
                          NAMA PROJECT
                        </p>
                        <p className="text-xs sm:text-[13px] font-bold text-[#111827]">
                          {item.namaProject}
                        </p>
                        <p className="text-xs text-gray-600 leading-relaxed line-clamp-2">
                          <span className="font-semibold text-gray-500">Pelaksanaan: </span>
                          {stripHtml(item.pelaksanaan || item.perencanaan)}
                        </p>
                        {countHtmlImages(item.pelaksanaan) > 0 && (
                          <span className="inline-flex items-center gap-1 pt-0.5 text-[11px] font-semibold text-[#1B5E3A]">
                            <ImageIcon className="h-3 w-3" />
                            <span>{countHtmlImages(item.pelaksanaan)} foto dokumentasi</span>
                          </span>
                        )}
                        {item.fotos?.length > 0 && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setGalleryItem(item);
                            }}
                            className="inline-flex items-center gap-1 pt-0.5 text-[11px] font-bold text-[#1B5E3A] hover:underline cursor-pointer"
                          >
                            <span>See All ({item.fotos.length})</span>
                            <ChevronRight className="h-3 w-3" />
                          </button>
                        )}
                      </div>
                    )}

                    <MentorNote item={item} />
                  </div>

                  {/* Chevron Detail */}
                  <button
                    type="button"
                    onClick={() => setDetailItem(item)}
                    aria-label="Lihat detail catatan"
                    className="mt-2 shrink-0 rounded-lg p-1 text-gray-300 group-hover:text-gray-500 cursor-pointer"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </article>
              );
            })}
          </div>
        )}

        {/* Footer Kartu */}
        <div className="flex items-center justify-between border-t border-gray-100 px-5 py-3.5 text-xs sm:px-6">
          <span className="text-gray-400">
            Menampilkan {visibleEntries.length} dari {filtered.length} entri
          </span>

          {filtered.length > INITIAL_VISIBLE && (
            <button
              type="button"
              onClick={() => setShowAllEntries((s) => !s)}
              className="inline-flex items-center gap-1 font-bold text-[#14472B] hover:text-[#0D3B22] cursor-pointer"
            >
              <span>{showAllEntries ? "Tampilkan ringkas" : "Lihat semua entri"}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </section>

      {/* FLOATING ACTION BUTTON MOBILE (< 640px) */}
      {!periodLocked && (
        <button
          type="button"
          onClick={() => setFormState({})}
          className="fixed bottom-20 right-5 w-14 h-14 bg-[#14472B] hover:bg-[#0D3B22] text-white rounded-full flex items-center justify-center shadow-lg transition-transform active:scale-95 z-30 cursor-pointer sm:hidden"
          title={`Tambah ${label}`}
          aria-label={`Tambah ${label}`}
        >
          <Plus className="w-6 h-6" />
        </button>
      )}

      {/* MODAL FORM (TAMBAH / EDIT) */}
      {formState && (
        <Modal title={formTitle} onClose={() => setFormState(null)} wide>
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

      {/* MODAL DETAIL */}
      {detailItem && (
        <DetailModal
          item={detailItem}
          isHarian={isHarian}
          onClose={() => setDetailItem(null)}
          onEdit={(item) => openEdit(item)}
          onOpenGallery={(item) => setGalleryItem(item)}
        />
      )}

      {/* MODAL GALERI FOTO */}
      {galleryItem && (
        <GalleryModal item={galleryItem} onClose={() => setGalleryItem(null)} />
      )}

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
