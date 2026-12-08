import { useEffect } from "react";
import { LogOut, X } from "lucide-react";

export default function LogoutConfirmModal({
  open = false,
  onClose = () => {},
  onConfirm = () => {},
}) {
  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (e) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="logout-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-2xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm rounded-2xl border border-gray-200/90 bg-white p-6 text-[#111827] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-rose-200/80 bg-rose-50 text-rose-600">
            <LogOut className="h-5 w-5" />
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup konfirmasi keluar"
            className="rounded-lg p-1.5 text-gray-400 transition hover:bg-gray-100 hover:text-gray-600"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4">
          <h3
            id="logout-modal-title"
            className="text-base font-extrabold tracking-tight text-[#111827]"
          >
            Yakin ingin keluar dari akun?
          </h3>
          <p className="mt-1.5 text-xs leading-relaxed text-gray-500">
            Sesi Anda akan diakhiri dan Anda perlu masuk kembali untuk mengakses
            halaman dashboard SIPKL.
          </p>
        </div>

        <div className="mt-6 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-xl border border-gray-200 bg-white px-4 py-2 text-xs font-bold text-gray-700 transition hover:bg-gray-50"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="cursor-pointer rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-rose-700"
          >
            Ya, Keluar
          </button>
        </div>
      </div>
    </div>
  );
}
