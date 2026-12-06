import React from "react";
import { Link } from "@inertiajs/react";
import { ArrowRight, BookOpen, CalendarClock, Sparkles } from "lucide-react";

export default function Absensi() {
  return (
    <div className="mx-auto max-w-2xl py-6 sm:py-10">
      <div className="rounded-2xl border border-gray-200/80 bg-white p-6 text-center shadow-2xs sm:p-10">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#E8F3EC] text-[#1B5E3A]">
          <CalendarClock className="h-7 w-7" />
        </div>

        <span className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-700 border border-amber-200/80">
          <Sparkles className="h-3.5 w-3.5" />
          <span>Coming Soon</span>
        </span>

        <h2 className="mt-3 text-xl font-extrabold tracking-tight text-[#111827] sm:text-2xl">
          Fitur Absensi Sedang Disiapkan
        </h2>

        <p className="mx-auto mt-2 max-w-md text-xs leading-relaxed text-gray-500 sm:text-sm">
          Saat ini sistem SIPKL difokuskan pada pencatatan dan verifikasi{" "}
          <strong className="font-semibold text-[#111827]">Jurnal Kegiatan PKL</strong>. Modul
          absensi kehadiran akan segera aktif pada pembaruan berikutnya.
        </p>

        <div className="mt-6 flex flex-col items-center justify-center gap-2.5 sm:flex-row">
          <Link
            href="/jurnal"
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#14472B] px-5 py-2.5 text-xs font-bold text-white shadow-2xs hover:bg-[#0D3B22] sm:w-auto"
          >
            <BookOpen className="h-4 w-4" />
            <span>Isi Jurnal Hari Ini</span>
          </Link>

          <Link
            href="/dashboard"
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-gray-200 bg-white px-5 py-2.5 text-xs font-bold text-gray-700 hover:bg-gray-50 sm:w-auto"
          >
            <span>Kembali ke Dashboard</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}
