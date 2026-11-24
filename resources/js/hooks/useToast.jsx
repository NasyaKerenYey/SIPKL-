import { useCallback, useEffect, useRef, useState } from "react";
import { Bell } from "lucide-react";

// Toast yang sama gayanya dengan Dashboard dan Journal. Pakai: {toastEl} di dalam halaman,
// lalu showToast("pesan") atau showToast("pesan", "error").
export default function useToast() {
  const [toast, setToast] = useState({
    show: false,
    message: "",
    type: "success",
  });
  const timer = useRef(null);

  useEffect(() => () => clearTimeout(timer.current), []);

  const showToast = useCallback((message, type = "success") => {
    clearTimeout(timer.current);
    setToast({ show: true, message, type });
    timer.current = setTimeout(
      () => setToast((t) => ({ ...t, show: false })),
      3500,
    );
  }, []);

  const toastEl = (
    <div
      role="status"
      aria-live="polite"
      className={`fixed top-4 right-4 left-4 sm:left-auto z-[70] transition-all duration-300 ${
        toast.show
          ? "opacity-100 translate-y-0"
          : "opacity-0 -translate-y-4 pointer-events-none"
      }`}
    >
      <div className="bg-slate-900 text-white px-4 py-3 rounded-2xl shadow-xl flex items-center gap-3 sm:w-fit sm:ml-auto">
        <Bell
          className={`w-5 h-5 shrink-0 ${toast.type === "error" ? "text-rose-400" : "text-emerald-400"}`}
        />
        <span className="text-xs font-medium">{toast.message}</span>
      </div>
    </div>
  );

  return { toastEl, showToast };
}
