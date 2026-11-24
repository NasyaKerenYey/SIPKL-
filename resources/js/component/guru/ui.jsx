import { useCallback, useEffect, useRef, useState } from "react";
import { getGuruSession } from "../../utils/guruAuth";

const TONES = {
  slate: "bg-slate-100 text-slate-600",
  green: "bg-emerald-100 text-emerald-800",
  blue: "bg-sky-100 text-sky-800",
  amber: "bg-amber-100 text-amber-800",
  red: "bg-red-100 text-red-700",
  violet: "bg-violet-100 text-violet-700",
};
const TILE = {
  green: "bg-emerald-100 text-emerald-800",
  amber: "bg-amber-100 text-amber-800",
  blue: "bg-sky-100 text-sky-800",
  red: "bg-red-100 text-red-700",
  violet: "bg-violet-100 text-violet-700",
  slate: "bg-slate-100 text-slate-700",
};

const STATUS_TONE = {
  Baru: "blue",
  "Perlu data tambahan": "amber",
  "Menunggu admin": "violet",
  Disetujui: "green",
  Ditolak: "red",
  Selesai: "blue",
  Aktif: "green",
  Dihentikan: "red",
  "Tepat Waktu": "green",
  Terlambat: "amber",
  "Izin (Sah)": "blue",
  "Sakit (Sah)": "amber",
  Alpa: "red",
  Menunggu: "amber",
  "Belum Diisi": "slate",
  "Disimpan Mentor": "blue",
  "Final Admin": "green",
  Masalah: "amber",
  Penghentian: "red",
};

export function Badge({ tone = "slate", upper = false, children }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-3 py-1 text-[11px] font-bold ${upper ? "uppercase tracking-wide" : ""} ${TONES[tone]}`}
    >
      {children}
    </span>
  );
}
export const StatusBadge = ({ status }) => (
  <Badge tone={STATUS_TONE[status] || "slate"} upper>
    {status}
  </Badge>
);

export function Card({ children, className = "" }) {
  return (
    <div className={`rounded-3xl bg-white shadow-sm ${className}`}>
      {children}
    </div>
  );
}

const BTN = {
  primary:
    "bg-emerald-700 text-white hover:bg-emerald-800 disabled:bg-emerald-300",
  secondary:
    "bg-white text-slate-700 ring-1 ring-inset ring-slate-200 hover:bg-slate-50 disabled:text-slate-400",
  danger: "bg-red-600 text-white hover:bg-red-700 disabled:bg-red-300",
  ghost: "text-slate-600 hover:bg-slate-100 disabled:text-slate-400",
};
// Dipakai juga untuk <Link> yang tampil seperti tombol: <Link className={btnCls('primary')}>
export const btnCls = (variant = "primary", extra = "") =>
  `inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 disabled:cursor-not-allowed ${BTN[variant]} ${extra}`;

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

// Kotak statistik pastel (seperti Hadir / Sakit / Izin / Alpa di halaman mentor)
export function Tile({ value, label, tone = "slate" }) {
  return (
    <div className={`rounded-xl px-2 py-3 text-center ${TILE[tone]}`}>
      <p className="text-2xl font-bold leading-none">{value}</p>
      <p className="mt-1.5 text-[10px] font-bold uppercase tracking-wider opacity-80">
        {label}
      </p>
    </div>
  );
}

export function PageHeader({ title, subtitle }) {
  const akun = getGuruSession();
  return (
    <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
      <div>
        <h1 className="text-3xl font-bold text-slate-900">{title}</h1>
        {subtitle && (
          <p className="mt-1 text-sm font-medium text-slate-500">{subtitle}</p>
        )}
      </div>
      <div className="flex items-center gap-3 rounded-2xl bg-white px-4 py-2 shadow-sm">
        <span className="text-3xl font-black leading-none">
          <span className="text-yellow-400">SIP</span>
          <span className="text-emerald-800">KL</span>
        </span>
        <div className="text-right leading-tight">
          <p className="text-sm font-bold text-slate-800">{akun?.nama}</p>
          <p className="text-xs font-medium text-slate-500">Guru Pembimbing</p>
        </div>
      </div>
    </div>
  );
}

export function EmptyState({ title, desc }) {
  return (
    <div className="px-4 py-10 text-center">
      <p className="font-semibold text-slate-700">{title}</p>
      {desc && <p className="mt-1 text-sm text-slate-500">{desc}</p>}
    </div>
  );
}

export const inputCls =
  "block w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-100";

export function Field({ label, error, hint, children }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-semibold text-slate-700">
        {label}
      </span>
      {children}
      {hint && !error && (
        <span className="mt-1 block text-xs text-slate-500">{hint}</span>
      )}
      {error && (
        <span
          className="mt-1 block text-xs font-medium text-red-600"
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
          className={`-mb-px whitespace-nowrap border-b-2 pb-3 text-base font-semibold transition ${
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
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 sm:items-center sm:p-4"
      onMouseDown={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="max-h-[90vh] w-full overflow-y-auto rounded-t-3xl bg-white shadow-xl sm:max-w-lg sm:rounded-3xl"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 pt-5">
          <h2 className="text-lg font-bold text-slate-900">{title}</h2>
          <button
            onClick={onClose}
            aria-label="Tutup"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            ✕
          </button>
        </div>
        <div className="space-y-4 px-6 py-4">{children}</div>
        {footer && (
          <div className="flex justify-end gap-2 px-6 pb-5">{footer}</div>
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
      className={`fixed bottom-24 left-1/2 z-[60] -translate-x-1/2 rounded-xl px-5 py-3 text-sm font-semibold text-white shadow-lg md:bottom-6 ${
        toast.type === "error" ? "bg-red-600" : "bg-emerald-800"
      }`}
    >
      {toast.message}
    </div>
  ) : null;
  return { show, node };
}
