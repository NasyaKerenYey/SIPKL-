import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ChevronDown } from "lucide-react";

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

export const formatWaktuIndo = (stamp) => {
  if (!stamp) return "-";
  const d = new Date(stamp);
  if (isNaN(d.getTime())) return "-";
  const bulan = [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "Mei",
    "Jun",
    "Jul",
    "Agt",
    "Sep",
    "Okt",
    "Nov",
    "Des",
  ];
  const dateStr = `${d.getDate()} ${bulan[d.getMonth()]} ${d.getFullYear()}`;
  const jam = String(d.getHours()).padStart(2, "0");
  const menit = String(d.getMinutes()).padStart(2, "0");
  return `${dateStr}, ${jam}.${menit}`;
};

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
        <div className="sticky top-0 z-10 bg-white flex items-center justify-between gap-3 px-5 pt-5 sm:px-6">
          <h3 className="text-base font-bold text-slate-900 min-w-0 break-words">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="rounded-lg px-2 py-1 text-base leading-none text-slate-400 hover:bg-slate-100 hover:text-slate-700 focus:outline-emerald-500 cursor-pointer shrink-0"
          >
            &times;
          </button>
        </div>
        <div className="px-5 pb-5 pt-4 sm:px-6 sm:pb-6">{children}</div>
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

export function SelectField({
  value,
  onChange,
  options = [],
  placeholder = "Pilih...",
  disabled = false,
  id,
  className = "",
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const [coords, setCoords] = useState({ top: 0, left: 0, width: 0, openUp: false });
  const containerRef = useRef(null);
  const buttonRef = useRef(null);
  const listRef = useRef(null);

  const selectedOption = options.find((opt) => String(opt.value) === String(value));
  const displayText = selectedOption ? selectedOption.label : placeholder;

  const updateCoords = () => {
    if (buttonRef.current) {
      const rect = buttonRef.current.getBoundingClientRect();
      const vw = window.innerWidth;
      const maxW = Math.max(140, vw - 24);
      const width = Math.min(rect.width, maxW);
      const left = Math.max(12, Math.min(rect.left, vw - width - 12));
      const spaceBelow = window.innerHeight - rect.bottom;
      const isUp = spaceBelow < 200 && rect.top > spaceBelow;
      setCoords({
        top: isUp ? rect.top - 4 : rect.bottom + 4,
        left,
        width,
        openUp: isUp,
      });
    }
  };

  const handleToggle = () => {
    if (disabled) return;
    if (!isOpen) {
      updateCoords();
      setIsOpen(true);
      const currentIndex = options.findIndex((opt) => String(opt.value) === String(value));
      setHighlightedIndex(currentIndex >= 0 ? currentIndex : 0);
    } else {
      setIsOpen(false);
    }
  };

  const selectValue = (val) => {
    if (disabled) return;
    setIsOpen(false);
    if (onChange) {
      const fakeEvent = { target: { value: val, id }, value: val };
      onChange(val, fakeEvent);
    }
  };

  useEffect(() => {
    if (!isOpen) return;
    const handleClickOutside = (e) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target) &&
        listRef.current &&
        !listRef.current.contains(e.target)
      ) {
        setIsOpen(false);
      }
    };
    const handleScrollOrResize = () => {
      updateCoords();
    };

    document.addEventListener("mousedown", handleClickOutside);
    window.addEventListener("scroll", handleScrollOrResize, true);
    window.addEventListener("resize", handleScrollOrResize);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      window.removeEventListener("scroll", handleScrollOrResize, true);
      window.removeEventListener("resize", handleScrollOrResize);
    };
  }, [isOpen]);

  const handleKeyDown = (e) => {
    if (disabled) return;
    if (e.key === "Escape") {
      setIsOpen(false);
      buttonRef.current?.focus();
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      if (!isOpen) {
        handleToggle();
      } else {
        setHighlightedIndex((prev) => (prev + 1) % options.length);
      }
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (!isOpen) {
        handleToggle();
      } else {
        setHighlightedIndex((prev) => (prev - 1 + options.length) % options.length);
      }
    } else if (e.key === "Enter" || e.key === " ") {
      if (isOpen) {
        e.preventDefault();
        if (highlightedIndex >= 0 && highlightedIndex < options.length && !options[highlightedIndex].disabled) {
          selectValue(options[highlightedIndex].value);
        }
      }
    }
  };

  useEffect(() => {
    if (isOpen && listRef.current && highlightedIndex >= 0) {
      const itemEl = listRef.current.children[highlightedIndex];
      if (itemEl) {
        itemEl.scrollIntoView({ block: "nearest" });
      }
    }
  }, [highlightedIndex, isOpen]);

  return (
    <div
      ref={containerRef}
      className={`relative inline-block w-full ${className}`}
    >
      <button
        ref={buttonRef}
        id={id}
        type="button"
        disabled={disabled}
        onClick={handleToggle}
        onKeyDown={handleKeyDown}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        className={`w-full h-9 min-h-[36px] px-3.5 py-2 bg-white border border-slate-300 rounded-xl text-xs text-slate-800 flex items-center justify-between gap-2 transition-all focus:outline-none focus:ring-2 focus:ring-emerald-200 focus:border-emerald-500 disabled:bg-slate-100 disabled:text-slate-400 cursor-pointer ${
          disabled ? "cursor-not-allowed" : ""
        }`}
      >
        <span className={`truncate text-left flex-1 ${!selectedOption ? "text-slate-400" : ""}`}>
          {displayText}
        </span>
        <ChevronDown
          className={`w-4 h-4 text-slate-400 shrink-0 transition-transform duration-150 ${
            isOpen ? "rotate-180" : ""
          }`}
        />
      </button>

      {isOpen &&
        typeof document !== "undefined" &&
        createPortal(
          <ul
            ref={listRef}
            role="listbox"
            tabIndex={-1}
            style={{
              position: "fixed",
              left: `${coords.left}px`,
              width: `${coords.width}px`,
              ...(coords.openUp
                ? { bottom: `${window.innerHeight - coords.top}px` }
                : { top: `${coords.top}px` }),
              zIndex: 9999,
            }}
            className="bg-white border border-slate-200 rounded-xl shadow-lg max-h-52 overflow-y-auto p-1 text-xs space-y-0.5"
          >
            {options.map((opt, idx) => {
              const isSelected = String(opt.value) === String(value);
              const isHighlighted = idx === highlightedIndex;
              const isOptDisabled = Boolean(opt.disabled);
              return (
                <li
                  key={`${opt.value}-${idx}`}
                  role="option"
                  aria-selected={isSelected}
                  aria-disabled={isOptDisabled}
                  onClick={() => !isOptDisabled && selectValue(opt.value)}
                  onMouseEnter={() => !isOptDisabled && setHighlightedIndex(idx)}
                  className={`min-h-[36px] px-3 py-1.5 rounded-lg flex items-center transition-colors ${
                    isOptDisabled
                      ? "cursor-not-allowed text-slate-400 opacity-60"
                      : "cursor-pointer"
                  } ${
                    isSelected
                      ? "font-semibold text-emerald-800 bg-emerald-50"
                      : !isOptDisabled
                        ? "text-slate-700"
                        : ""
                  } ${isHighlighted && !isSelected && !isOptDisabled ? "bg-slate-100" : ""}`}
                >
                  <span className="truncate">{opt.label}</span>
                </li>
              );
            })}
          </ul>,
          document.body
        )}
    </div>
  );
}

