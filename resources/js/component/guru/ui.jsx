import { useCallback, useEffect, useRef, useState } from "react";

const TONES = {
  slate: "bg-slate-100 text-slate-600",
  green: "bg-emerald-100 text-emerald-800",
  blue: "bg-emerald-100 text-emerald-800",
  amber: "bg-amber-100 text-amber-800",
  red: "bg-rose-100 text-rose-800",
  violet: "bg-emerald-100 text-emerald-800",
};

// Kotak statistik: hadir hijau, sakit kuning, izin biru, alpa merah
const TILE = {
  green: "bg-emerald-100 text-emerald-800",
  amber: "bg-amber-100 text-amber-800",
  blue: "bg-sky-100 text-sky-800",
  red: "bg-rose-100 text-rose-800",
  violet: "bg-emerald-100 text-emerald-800",
  slate: "bg-slate-100 text-slate-700",
};

const STATUS_TONE = {
  Baru: "amber",
  "Perlu data tambahan": "slate",
  "Menunggu admin": "amber",
  Disetujui: "green",
  Ditolak: "red",
  Selesai: "green",
  Aktif: "green",
  Dihentikan: "red",
  "Tepat Waktu": "green",
  Terlambat: "amber",
  "Lupa Masuk": "amber",
  "Pulang Telat": "amber",
  "Izin (Sah)": "slate",
  "Sakit (Sah)": "amber",
  Alpa: "red",
  Menunggu: "amber",
  "Belum Diisi": "slate",
  "Disimpan Mentor": "slate",
  "Final Admin": "green",
  Masalah: "amber",
  Penghentian: "red",
};

export function Badge({ tone = "slate", upper = false, children }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold ${upper ? "uppercase tracking-wide" : ""} ${TONES[tone] || TONES.slate}`}
    >
      {children}
    </span>
  );
}
export const StatusBadge = ({ status }) => {
  const text = String(status || "");
  const tone =
    STATUS_TONE[text] ||
    (text.startsWith("Pulang Telat") || text.startsWith("Terlambat")
      ? "amber"
      : "slate");
  return (
    <Badge tone={tone} upper>
      {text}
    </Badge>
  );
};

export function Card({ children, className = "" }) {
  return (
    <div className={`rounded-2xl sm:rounded-3xl bg-white shadow-xs border border-slate-100 ${className}`}>
      {children}
    </div>
  );
}

const BTN = {
  primary:
    "bg-emerald-800 text-white hover:bg-emerald-900 disabled:bg-emerald-300",
  secondary:
    "bg-white text-slate-700 border border-slate-300 hover:bg-slate-50 disabled:text-slate-400",
  danger: "bg-rose-600 text-white hover:bg-rose-700 disabled:bg-rose-300",
  ghost: "text-slate-600 hover:bg-slate-100 disabled:text-slate-400",
};
// Dipakai juga untuk <Link> yang tampil seperti tombol: <Link className={btnCls('primary')}>
export const btnCls = (variant = "primary", extra = "") =>
  `inline-flex items-center justify-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 disabled:cursor-not-allowed ${BTN[variant]} ${extra}`;

export function Button({
  variant = "primary",
  className = "",
  type = "button",
  ...props
}) {
  return (
    <button type={type} className={btnCls(variant, className)} {...props} />
  );
}

// Kotak statistik (Hadir / Sakit / Izin / Alpa): angka besar, label 12px
export function Tile({ value, label, tone = "slate" }) {
  return (
    <div className={`rounded-xl py-3 text-center ${TILE[tone] || TILE.slate}`}>
      <p className="text-2xl font-bold text-slate-800">{value}</p>
      <p className="text-xs font-semibold text-slate-500">
        {label}
      </p>
    </div>
  );
}

export function PageHeader({ title, subtitle }) {
  return (
    <div className="mb-5 sm:mb-6 min-w-0">
      <h1 className="text-xl sm:text-2xl font-bold text-slate-900">{title}</h1>
      {subtitle && (
        <p className="text-xs text-slate-500 mt-1 line-clamp-2 font-medium">
          {subtitle}
        </p>
      )}
    </div>
  );
}

export function EmptyState({ title, desc }) {
  return (
    <div className="px-4 py-10 text-center">
      <p className="text-sm font-bold text-slate-700">{title}</p>
      {desc && (
        <p className="mt-1 text-xs font-medium text-slate-500 leading-relaxed">
          {desc}
        </p>
      )}
    </div>
  );
}

export const inputCls =
  "block w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs font-medium text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-100";

// Dropdown (<select>) bergaya sama dengan input
export const selectCls = `${inputCls} cursor-pointer`;

export function Field({ label, error, hint, children }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-semibold text-slate-700">
        {label}
      </span>
      {children}
      {hint && !error && (
        <span className="mt-1 block text-[11px] font-medium text-slate-400">
          {hint}
        </span>
      )}
      {error && (
        <span
          className="mt-1 block text-xs font-medium text-rose-600"
          role="alert"
        >
          {error}
        </span>
      )}
    </label>
  );
}

export function Tabs({ tabs, active, onChange }) {
  return (
    <div
      className="flex gap-6 overflow-x-auto border-b border-slate-100"
      role="tablist"
    >
      {tabs.map((t) => (
        <button
          key={t.key}
          role="tab"
          aria-selected={active === t.key}
          onClick={() => onChange(t.key)}
          className={`-mb-px whitespace-nowrap border-b-2 pb-3 text-sm font-semibold transition cursor-pointer ${
            active === t.key
              ? "border-emerald-600 text-emerald-600"
              : "border-transparent text-slate-400 hover:text-slate-600"
          }`}
        >
          {t.label}
        </button>
      ))}
    </div>
  );
}

// Modal melayang di tengah, ada jarak di semua sisi (juga di HP)
export function Modal({ open, title, onClose, children, footer }) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
      onMouseDown={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white shadow-xl sm:rounded-3xl"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3 px-5 pt-5 sm:px-6">
          <h2 className="text-base font-bold text-slate-900">{title}</h2>
          <button
            onClick={onClose}
            aria-label="Tutup"
            className="rounded-lg px-2 py-1 text-base leading-none text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
          >
            &times;
          </button>
        </div>
        <div className="space-y-4 px-5 py-4 sm:px-6">{children}</div>
        {footer && (
          <div className="flex flex-wrap justify-end gap-2 px-5 pb-5 sm:px-6">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}

// Toast milik halaman guru (tidak bergantung pada hooks/useToast.jsx milik mentor).
export function useGuruToast() {
  const [toast, setToast] = useState(null);
  const timer = useRef(null);
  const show = useCallback((message, type = "success") => {
    clearTimeout(timer.current);
    setToast({ message, type });
    timer.current = setTimeout(() => setToast(null), 3200);
  }, []);
  useEffect(() => () => clearTimeout(timer.current), []);
  const node = toast ? (
    <div
      role="status"
      className={`fixed bottom-24 left-1/2 z-[60] -translate-x-1/2 rounded-xl px-5 py-3 text-xs font-semibold text-white shadow-lg md:bottom-6 ${
        toast.type === "error" ? "bg-rose-600" : "bg-emerald-800"
      }`}
    >
      {toast.message}
    </div>
  ) : null;
  return { show, node };
}
