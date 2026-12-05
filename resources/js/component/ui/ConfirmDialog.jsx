import { useEffect } from "react";
import { AlertTriangle, CheckCircle2, ShieldAlert, X } from "lucide-react";

const VARIANT_STYLES = {
  danger: {
    icon: ShieldAlert,
    iconWrap: "bg-rose-50 text-rose-600",
    button: "bg-rose-600 hover:bg-rose-700 active:bg-rose-800 text-white",
  },
  warning: {
    icon: AlertTriangle,
    iconWrap: "bg-amber-50 text-amber-600",
    button: "bg-amber-600 hover:bg-amber-700 active:bg-amber-800 text-white",
  },
  primary: {
    icon: CheckCircle2,
    iconWrap: "bg-[#1B5E3A]/10 text-[#1B5E3A]",
    button: "bg-[#1B5E3A] hover:bg-[#154A2E] active:bg-[#0D3B22] text-white",
  },
};

export default function ConfirmDialog({
  open,
  title = "Konfirmasi Tindakan",
  description = "Apakah Anda yakin ingin melanjutkan tindakan ini?",
  confirmLabel = "Ya, Lanjutkan",
  cancelLabel = "Batal",
  variant = "warning",
  loading = false,
  onConfirm,
  onCancel,
}) {
  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e) => {
      if (e.key === "Escape" && !loading) {
        onCancel?.();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, loading, onCancel]);

  if (!open) return null;

  const style = VARIANT_STYLES[variant] || VARIANT_STYLES.warning;
  const Icon = style.icon;

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/55 p-4 backdrop-blur-[1px]"
      onClick={() => !loading && onCancel?.()}
    >
      <div
        className="w-full max-w-md rounded-2xl border border-gray-200 bg-white p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3.5">
            <div
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${style.iconWrap}`}
            >
              <Icon className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-[#111827]">{title}</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-gray-600">{description}</p>
            </div>
          </div>

          <button
            type="button"
            disabled={loading}
            onClick={() => onCancel?.()}
            className="cursor-pointer rounded-lg p-1 text-gray-400 transition hover:bg-gray-100 active:scale-95 disabled:opacity-40"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-6 flex items-center justify-end gap-2.5 border-t border-gray-100 pt-4 text-xs">
          <button
            type="button"
            disabled={loading}
            onClick={() => onCancel?.()}
            className="cursor-pointer rounded-xl border border-gray-200 bg-white px-4 py-2 font-semibold text-gray-700 transition hover:bg-gray-50 active:scale-95 disabled:opacity-40"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={() => onConfirm?.()}
            className={`cursor-pointer rounded-xl px-4 py-2 font-bold shadow-xs transition active:scale-95 disabled:opacity-50 ${style.button}`}
          >
            {loading ? "Memproses..." : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
