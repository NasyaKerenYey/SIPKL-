import { useState } from "react";
import { Link } from "@inertiajs/react";
import { CalendarClock, ChevronDown, ChevronUp, Lock, UserCheck } from "lucide-react";
import usePeriodStatus from "../../hooks/usePeriodStatus";

export default function PeriodFloatingAlert({ profileHref = "/profile" }) {
  const { loading, phase, isLocked, period, message, startFormatted, endFormatted } =
    usePeriodStatus();
  const [minimized, setMinimized] = useState(false);

  if (loading || !isLocked) return null;

  const title =
    phase === "pre_period"
      ? `Periode PKL ${period?.name || ""} Belum Dimulai`
      : phase === "post_period"
      ? `Periode PKL ${period?.name || ""} Telah Berakhir`
      : "Belum Ada Periode PKL Aktif";

  if (minimized) {
    return (
      <div className="sticky top-16 z-30 mb-4 flex justify-end print:hidden">
        <button
          type="button"
          onClick={() => setMinimized(false)}
          className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-amber-300 bg-amber-50/95 px-3.5 py-2 text-xs font-bold text-amber-900 shadow-md backdrop-blur-xs transition hover:bg-amber-100"
        >
          <Lock className="h-3.5 w-3.5 text-amber-600" />
          <span>{title}</span>
          <ChevronDown className="h-3.5 w-3.5 text-amber-700" />
        </button>
      </div>
    );
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="sticky top-16 z-30 mb-5 rounded-2xl border border-amber-300/90 bg-amber-50/95 px-4 py-3.5 text-amber-950 shadow-md backdrop-blur-xs sm:px-5 print:hidden"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-500/15 text-amber-700">
            <CalendarClock className="h-5 w-5" />
          </div>
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-xs font-extrabold tracking-tight text-amber-950 sm:text-sm">
                {title}
              </p>
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-200/70 px-2.5 py-0.5 text-[10px] font-bold text-amber-900">
                <Lock className="h-2.5 w-2.5" />
                <span>Fitur Operasional Terkunci</span>
              </span>
              {phase === "pre_period" && period?.start_date && (
                <span className="rounded-full bg-white/90 px-2.5 py-0.5 text-[10px] font-bold text-amber-800 border border-amber-200">
                  Mulai: {startFormatted}
                </span>
              )}
              {phase === "post_period" && period?.end_date && (
                <span className="rounded-full bg-white/90 px-2.5 py-0.5 text-[10px] font-bold text-amber-800 border border-amber-200">
                  Selesai: {endFormatted}
                </span>
              )}
            </div>
            <p className="text-xs leading-relaxed text-amber-900/90">{message}</p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2 self-end sm:self-center">
          <Link
            href={profileHref}
            className="inline-flex items-center gap-1.5 rounded-xl bg-amber-600 px-3.5 py-2 text-[11px] font-bold text-white shadow-2xs transition hover:bg-amber-700"
          >
            <UserCheck className="h-3.5 w-3.5" />
            <span>Lengkapi Profil</span>
          </Link>
          <button
            type="button"
            onClick={() => setMinimized(true)}
            title="Perkecil peringatan"
            aria-label="Perkecil peringatan"
            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl border border-amber-200 bg-white/80 text-amber-800 transition hover:bg-white"
          >
            <ChevronUp className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
