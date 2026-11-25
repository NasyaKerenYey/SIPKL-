import { useEffect, useState } from "react";
import { X } from "lucide-react";

/* Potongan tampilan kecil yang dipakai bersama oleh halaman-halaman mentor.
   Gayanya mengikuti Journal.jsx (Modal) supaya terlihat seragam. */

export const formatTanggal = (iso) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

export const formatTanggalPendek = (iso) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

export const formatWaktu = (stamp) =>
  new Date(stamp).toLocaleString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

const TONES = {
  emerald: "bg-emerald-100 text-emerald-800",
  amber: "bg-amber-100 text-amber-800",
  sky: "bg-sky-100 text-sky-800",
  rose: "bg-rose-100 text-rose-800",
  slate: "bg-slate-100 text-slate-600",
};

export function Badge({ tone = "slate", children }) {
  return (
    <span
      className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wide whitespace-nowrap ${TONES[tone]}`}
    >
      {children}
    </span>
  );
}

export function Modal({ title, onClose, children, wide = false }) {
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const raf = requestAnimationFrame(() => setShown(true));
    const onKey = (e) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 overflow-y-auto transition-opacity duration-150 ${
        shown ? "opacity-100" : "opacity-0"
      }`}
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`my-auto bg-white w-full ${
          wide ? "max-w-md sm:max-w-2xl" : "max-w-md sm:max-w-lg"
        } max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-3xl shadow-xl transition-all duration-150 ease-out ${
          shown ? "opacity-100 scale-100" : "opacity-0 scale-95"
        }`}
      >
        <div className="sticky top-0 z-10 bg-white flex items-center justify-between gap-3 px-5 py-4 sm:px-6 border-b border-slate-100">
          <h3 className="text-sm font-bold text-slate-900 min-w-0 break-words">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="p-1.5 rounded-full text-slate-500 hover:bg-slate-100 focus:outline-emerald-500 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-5 sm:p-6">{children}</div>
      </div>
    </div>
  );
}

export function EmptyState({ icon: Icon, title, text }) {
  return (
    <div className="bg-white rounded-2xl sm:rounded-3xl border border-dashed border-slate-300 p-6 sm:p-10 text-center space-y-2">
      {Icon && <Icon className="w-8 h-8 mx-auto text-slate-300" />}
      <p className="text-sm font-bold text-slate-700">{title}</p>
      {text && <p className="text-xs text-slate-500">{text}</p>}
    </div>
  );
}

export const inputClass = (error) =>
  `w-full px-3.5 py-2.5 bg-white border rounded-xl text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 disabled:bg-slate-100 disabled:text-slate-400 ${
    error
      ? "border-red-400 focus:ring-red-200"
      : "border-slate-300 focus:ring-emerald-200 focus:border-emerald-500"
  }`;
