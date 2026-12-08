import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "@inertiajs/react";
import {
  ArrowRight,
  Building2,
  Calendar,
  Check,
  Clock,
  Flame,
  Lock,
  Pencil,
  UserCheck,
} from "lucide-react";
import useProfile from "../hooks/useProfile";
import usePeriodStatus from "../hooks/usePeriodStatus";
import { PKL } from "../utils/profile";
import { api, getToken } from "../utils/api";
import Banner from "../assets/bannerskanda.png";
import BannerM from "../assets/bannerm.png";

const HARIAN_KEY = "sipkl_jurnal_harian";

function toLocalISO(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function formatTanggalPanjang(iso) {
  return new Date(`${iso}T00:00:00`).toLocaleDateString("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function formatTanggalPendek(iso) {
  if (!iso) return "-";
  return new Date(`${iso}T00:00:00`).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function countWorkdays(startISO, endISO) {
  if (!startISO || !endISO || endISO < startISO) return 0;
  const end = new Date(`${endISO}T00:00:00`);
  let total = 0;
  for (let d = new Date(`${startISO}T00:00:00`); d <= end; d.setDate(d.getDate() + 1)) {
    const day = d.getDay();
    if (day !== 0 && day !== 6) total += 1;
  }
  return total;
}

function stripHtml(html) {
  return String(html || "").replace(/<[^>]*>/g, " ").replace(/&nbsp;/gi, " ").replace(/\s+/g, " ").trim();
}

function normalizeStatus(raw) {
  const s = String(raw || "").toLowerCase();
  if (["approved", "disetujui", "verified", "completed"].includes(s)) return "approved";
  if (["revision_required", "revision", "revisi", "rejected", "perlu_revisi"].includes(s)) {
    return "revision";
  }
  return "pending";
}

function readLocalJournals() {
  try {
    const raw = localStorage.getItem(HARIAN_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(parsed)) return [];
    return parsed.map((r, i) => ({
      id: r.id || `local-${i}`,
      tanggal: String(r.tanggal || r.local_date || "").slice(0, 10),
      kegiatan: stripHtml(r.kegiatan || r.description || r.aktivitas) || "Kegiatan harian PKL",
      status: normalizeStatus(r.status),
    }));
  } catch {
    return [];
  }
}

function getMondayOfWeek(baseDate) {
  const d = new Date(baseDate.getFullYear(), baseDate.getMonth(), baseDate.getDate());
  const day = d.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  return d;
}

function Dashboard() {
  const { profile } = useProfile();
  const { isLocked: periodLocked, startFormatted: periodStartLabel } = usePeriodStatus();
  const [journals, setJournals] = useState(() => (getToken() ? [] : readLocalJournals()));
  const [nilaiSementara, setNilaiSementara] = useState(null);

  const loadDashboardJournals = useCallback(async () => {
    if (!getToken()) {
      setJournals(readLocalJournals());
      return;
    }

    const [jRes, gRes] = await Promise.all([
      api("/api/student/journals"),
      api("/api/student/grades"),
    ]);

    if (jRes?.ok) {
      const rows = Array.isArray(jRes.data?.data)
        ? jRes.data.data
        : Array.isArray(jRes.data)
        ? jRes.data
        : [];
      setJournals(
        rows
          .map((r) => ({
            id: r.id,
            tanggal: String(r.local_date || r.tanggal || "").slice(0, 10),
            kegiatan: stripHtml(r.description || r.kegiatan || r.title) || "Kegiatan harian PKL",
            status: normalizeStatus(r.status),
          }))
          .sort((a, b) => b.tanggal.localeCompare(a.tanggal))
      );
    }

    if (gRes?.ok && gRes.data?.data) {
      const g = gRes.data.data;
      const avg =
        g.final_score ??
        g.average_score ??
        g.nilai_akhir ??
        g.rata_rata ??
        (Array.isArray(g) && g.length > 0
          ? Math.round(
              g.reduce((acc, item) => acc + Number(item.score ?? item.nilai ?? 0), 0) / g.length
            )
          : null);
      if (avg !== null && !Number.isNaN(Number(avg))) {
        setNilaiSementara(Math.round(Number(avg)));
      }
    }
  }, []);

  useEffect(() => {
    loadDashboardJournals();
  }, [loadDashboardJournals]);

  const todayDate = useMemo(() => new Date(), []);
  const todayStr = useMemo(() => toLocalISO(todayDate), [todayDate]);
  const isSunday = todayDate.getDay() === 0;

  const nama = profile?.name || "Peserta PKL";
  const namaDepan = nama.trim().split(/\s+/)[0] || "Siswa";
  const penempatan = profile?.penempatan || null;

  const jurnalHariIni = useMemo(
    () => journals.find((j) => j.tanggal === todayStr) || null,
    [journals, todayStr]
  );

  const stats = useMemo(() => {
    const total = journals.length;
    const verified = journals.filter((j) => j.status === "approved").length;
    const pending = journals.filter((j) => j.status === "pending").length;
    const revision = journals.filter((j) => j.status === "revision").length;

    const startISO = penempatan?.tanggalMulai || PKL.mulai;
    const endISO = todayStr < startISO ? startISO : todayStr;
    const targetHari = Math.max(total, countWorkdays(startISO, endISO), 1);
    const persen = Math.min(100, Math.round((total / targetHari) * 100));

    // Hitung streak beruntun (skip Minggu)
    const filledSet = new Set(journals.map((j) => j.tanggal));
    let streak = 0;
    const cursor = new Date(todayDate.getFullYear(), todayDate.getMonth(), todayDate.getDate());
    if (!filledSet.has(todayStr)) {
      cursor.setDate(cursor.getDate() - 1);
    }
    for (let i = 0; i < 120; i += 1) {
      if (cursor.getDay() === 0) {
        cursor.setDate(cursor.getDate() - 1);
        continue;
      }
      const iso = toLocalISO(cursor);
      if (filledSet.has(iso)) {
        streak += 1;
        cursor.setDate(cursor.getDate() - 1);
      } else {
        break;
      }
    }

    return { total, verified, pending, revision, targetHari, persen, streak };
  }, [journals, penempatan, todayDate, todayStr]);

  const weekSummary = useMemo(() => {
    const monday = getMondayOfWeek(todayDate);
    const dayLabels = ["Sen", "Sel", "Rab", "Kam", "Jum"];
    const filledSet = new Set(journals.map((j) => j.tanggal));

    const days = dayLabels.map((label, idx) => {
      const d = new Date(monday);
      d.setDate(monday.getDate() + idx);
      const iso = toLocalISO(d);
      return {
        label,
        dateNum: d.getDate(),
        iso,
        filled: filledSet.has(iso),
        isToday: iso === todayStr,
        isFuture: iso > todayStr,
      };
    });

    const filledCount = days.filter((d) => d.filled).length;

    // Minggu lalu (Senin - Jumat pekan sebelumnya)
    const prevMonday = new Date(monday);
    prevMonday.setDate(monday.getDate() - 7);
    let prevFilled = 0;
    for (let i = 0; i < 5; i += 1) {
      const d = new Date(prevMonday);
      d.setDate(prevMonday.getDate() + i);
      if (filledSet.has(toLocalISO(d))) prevFilled += 1;
    }

    return { days, filledCount, prevFilled };
  }, [journals, todayDate, todayStr]);

  const recentJournals = useMemo(() => journals.slice(0, 4), [journals]);

  const companyInitial = useMemo(() => {
    const comp = penempatan?.perusahaan || "PKL";
    return comp.trim()[0]?.toUpperCase() || "P";
  }, [penempatan]);

  return (
    <div className="space-y-5">
      {/* SAMBUTAN MOBILE & TABLET (Desktop sudah tampil di Topbar) */}
      <div className="lg:hidden">
        <h1 className="text-xl font-extrabold tracking-tight text-[#111827] sm:text-2xl">
          Selamat datang, {namaDepan}
        </h1>
        <p className="mt-0.5 text-xs text-gray-500">
          {formatTanggalPanjang(todayStr)}
          {penempatan?.perusahaan ? ` · ${penempatan.perusahaan}` : ""}
        </p>
      </div>

      {/* BANNER AWAL TETAP DIPERTAHANKAN */}
      <section aria-label="Banner SIPKL">
        <picture>
          <source media="(max-width: 639px)" srcSet={BannerM} />
          <img
            src={Banner}
            alt="Selamat datang di SIPKL"
            className="w-full aspect-[16/9] sm:aspect-[2/1] lg:aspect-[16/5] max-h-[360px] object-cover rounded-2xl border border-gray-200/70 shadow-2xs"
          />
        </picture>
      </section>

      {/* KARTU JURNAL HARI INI */}
      <section className="rounded-2xl border border-gray-200/80 bg-white p-5 shadow-2xs sm:p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider">
              <span
                className={`h-2 w-2 rounded-full ${
                  jurnalHariIni
                    ? "bg-emerald-500"
                    : isSunday
                    ? "bg-slate-400"
                    : "bg-amber-500"
                }`}
              />
              <span
                className={
                  jurnalHariIni
                    ? "text-emerald-700"
                    : isSunday
                    ? "text-slate-500"
                    : "text-amber-700"
                }
              >
                {jurnalHariIni
                  ? "JURNAL HARI INI · SUDAH DIISI"
                  : isSunday
                  ? "HARI LIBUR · AKHIR PEKAN"
                  : "JURNAL HARI INI · BELUM DIISI"}
              </span>
            </div>

            <h2 className="text-lg font-extrabold text-[#111827] sm:text-xl">
              {formatTanggalPanjang(todayStr)}
            </h2>

            <p className="text-xs text-gray-500">
              {jurnalHariIni
                ? "Terima kasih! Jurnal kegiatanmu hari ini sudah tersimpan dan menunggu verifikasi mentor."
                : isSunday
                ? "Hari Minggu libur kegiatan PKL. Kamu tetap bisa meninjau jurnal sebelumnya."
                : "Isi kegiatan hari ini sebelum 23.59 agar tidak terlewat."}
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between lg:justify-end lg:gap-6">
            <div className="min-w-[200px] sm:min-w-[230px]">
              <div className="flex items-center justify-between text-xs">
                <span className="text-gray-500">Progres pengisian</span>
                <span className="font-bold text-[#111827]">
                  {stats.total} / {stats.targetHari} hari
                </span>
              </div>
              <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-gray-100">
                <div
                  className="h-full rounded-full bg-[#1B5E3A] transition-all duration-500"
                  style={{ width: `${stats.persen}%` }}
                />
              </div>
              <p className="mt-1 text-[11px] text-gray-400">
                {stats.verified} diverifikasi · {stats.pending} menunggu
              </p>
            </div>

            {periodLocked ? (
              <span
                title={`Fitur jurnal dibuka mulai ${periodStartLabel}`}
                className="inline-flex w-full cursor-not-allowed items-center justify-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-5 py-3 text-xs font-bold text-amber-800 sm:w-auto sm:py-2.5"
              >
                <Lock className="h-3.5 w-3.5 text-amber-600" />
                <span>Jurnal Terkunci</span>
              </span>
            ) : (
              <Link
                href="/jurnal"
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#14472B] px-5 py-3 text-xs font-bold text-white shadow-2xs transition hover:bg-[#0D3B22] sm:w-auto sm:py-2.5"
              >
                <Pencil className="h-3.5 w-3.5" />
                <span>{jurnalHariIni ? "Lihat jurnal" : "Tulis jurnal"}</span>
              </Link>
            )}
          </div>
        </div>
      </section>

      {/* STRIP 4 METRIK RINGKAS */}
      <section
        aria-label="Ringkasan Statistik Jurnal"
        className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-0 sm:divide-x sm:divide-gray-100 sm:rounded-2xl sm:border sm:border-gray-200/80 sm:bg-white sm:shadow-2xs"
      >
        <div className="rounded-2xl border border-gray-200/80 bg-white p-4 sm:rounded-none sm:border-0 sm:px-6 sm:py-5">
          <p className="text-xl font-extrabold text-[#111827] sm:text-2xl">{stats.total}</p>
          <p className="mt-0.5 text-xs text-gray-500">Entri Jurnal</p>
        </div>

        <div className="rounded-2xl border border-gray-200/80 bg-white p-4 sm:rounded-none sm:border-0 sm:px-6 sm:py-5">
          <p className="text-xl font-extrabold text-[#111827] sm:text-2xl">{stats.verified}</p>
          <p className="mt-0.5 text-xs text-gray-500">Diverifikasi</p>
        </div>

        <div className="rounded-2xl border border-gray-200/80 bg-white p-4 sm:rounded-none sm:border-0 sm:px-6 sm:py-5">
          <p className="text-xl font-extrabold text-[#111827] sm:text-2xl">{stats.pending}</p>
          <p className="mt-0.5 text-xs text-gray-500">Menunggu</p>
        </div>

        <div className="rounded-2xl border border-gray-200/80 bg-white p-4 sm:rounded-none sm:border-0 sm:px-6 sm:py-5">
          <p className="text-xl font-extrabold text-[#111827] sm:text-2xl">
            {nilaiSementara !== null ? nilaiSementara : "-"}
          </p>
          <p className="mt-0.5 text-xs text-gray-500">Nilai Sementara</p>
        </div>
      </section>

      {/* GRID TENGAH: JURNAL MINGGU INI + KARTU PENEMPATAN DUDI */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Jurnal Minggu Ini */}
        <section className="flex flex-col justify-between rounded-2xl border border-gray-200/80 bg-white p-5 shadow-2xs sm:p-6 lg:col-span-7">
          <div>
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-sm font-extrabold text-[#111827] sm:text-base">
                  Jurnal minggu ini
                </h2>
                <p className="mt-0.5 text-xs text-gray-500">
                  {weekSummary.filledCount} dari 5 hari sudah terisi
                </p>
              </div>

              <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-bold text-amber-700 border border-amber-200/70">
                <Flame className="h-3.5 w-3.5 text-amber-500" />
                <span>{stats.streak} hari beruntun</span>
              </span>
            </div>

            <div className="mt-5 grid grid-cols-5 gap-2 sm:gap-3">
              {weekSummary.days.map((day) => {
                const isTodayUnfilled = day.isToday && !day.filled;
                return (
                  <Link
                    key={day.iso}
                    href="/jurnal"
                    className={`flex flex-col items-center justify-center rounded-xl border py-3.5 transition-all ${
                      isTodayUnfilled
                        ? "border-amber-400 bg-amber-50/40 ring-1 ring-amber-300/60"
                        : day.filled
                        ? "border-gray-200/80 bg-[#F6F7F5] hover:border-emerald-300"
                        : "border-gray-100 bg-[#F9FAF9] text-gray-400"
                    }`}
                  >
                    <span
                      className={`text-[11px] font-semibold ${
                        isTodayUnfilled
                          ? "text-amber-700"
                          : day.filled
                          ? "text-gray-600"
                          : "text-gray-400"
                      }`}
                    >
                      {day.label}
                    </span>
                    <span
                      className={`mt-1 text-sm font-extrabold ${
                        day.filled || day.isToday ? "text-[#111827]" : "text-gray-400"
                      }`}
                    >
                      {day.dateNum}
                    </span>
                    <span className="mt-1.5 flex h-4 items-center justify-center">
                      {day.filled ? (
                        <Check className="h-3.5 w-3.5 text-emerald-600" />
                      ) : day.isToday ? (
                        <Pencil className="h-3 w-3 text-amber-600" />
                      ) : (
                        <span className="text-xs text-gray-300">-</span>
                      )}
                    </span>
                  </Link>
                );
              })}
            </div>
          </div>

          <div className="mt-5 flex items-center justify-between border-t border-gray-100 pt-3.5 text-xs">
            <span className="text-gray-400">
              Minggu lalu {weekSummary.prevFilled} dari 5 hari terisi
            </span>
            <Link
              href="/jurnal"
              className="inline-flex items-center gap-1 font-bold text-[#111827] hover:text-[#1B5E3A]"
            >
              <span>Buka jurnal</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </section>

        {/* Kartu Penempatan DUDI */}
        <section className="flex flex-col justify-between rounded-2xl border border-gray-200/80 bg-white p-5 shadow-2xs sm:p-6 lg:col-span-5">
          <div>
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#E8F3EC] text-sm font-extrabold text-[#1B5E3A]">
                  {penempatan ? companyInitial : <Building2 className="h-5 w-5" />}
                </div>
                <div className="min-w-0">
                  <h2 className="truncate text-sm font-extrabold text-[#111827]">
                    {penempatan?.perusahaan || "Belum Ditempatkan"}
                  </h2>
                  <p className="truncate text-xs text-gray-500">
                    {penempatan
                      ? [penempatan.mode, penempatan.alamat || penempatan.kota]
                          .filter(Boolean)
                          .join(" · ") || "Tempat PKL aktif"
                      : "Hubungi admin Pokja untuk penempatan DUDI"}
                  </p>
                </div>
              </div>
            </div>

            <dl className="mt-5 space-y-3 text-xs">
              <div className="flex items-center justify-between gap-4">
                <dt className="inline-flex items-center gap-2 text-gray-400">
                  <UserCheck className="h-3.5 w-3.5 shrink-0" />
                  <span>Pembimbing</span>
                </dt>
                <dd className="truncate font-semibold text-[#111827]">
                  {penempatan?.pembimbing || penempatan?.guru || "-"}
                </dd>
              </div>

              <div className="flex items-center justify-between gap-4">
                <dt className="inline-flex items-center gap-2 text-gray-400">
                  <Clock className="h-3.5 w-3.5 shrink-0" />
                  <span>Jam kerja</span>
                </dt>
                <dd className="font-semibold text-[#111827]">
                  {penempatan?.jamMasuk && penempatan?.jamPulang
                    ? `${penempatan.jamMasuk} – ${penempatan.jamPulang} WIB`
                    : "08.00 – 17.00 WIB"}
                </dd>
              </div>

              <div className="flex items-center justify-between gap-4">
                <dt className="inline-flex items-center gap-2 text-gray-400">
                  <Calendar className="h-3.5 w-3.5 shrink-0" />
                  <span>Hari kerja</span>
                </dt>
                <dd className="font-semibold text-[#111827]">
                  {penempatan?.hariKerja || "Senin – Jumat"}
                </dd>
              </div>
            </dl>
          </div>

          <div className="mt-5 border-t border-gray-100 pt-3.5 lg:hidden">
            <Link
              href="/info"
              className="flex items-center justify-between text-xs font-bold text-[#111827] hover:text-[#1B5E3A]"
            >
              <span>Detail penempatan</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </section>
      </div>

      {/* JURNAL TERBARU */}
      <section className="rounded-2xl border border-gray-200/80 bg-white p-5 shadow-2xs sm:p-6">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-extrabold text-[#111827] sm:text-base">
              Jurnal Terbaru
            </h2>
            <p className="mt-0.5 text-xs text-gray-500">
              {recentJournals.length > 0
                ? `${recentJournals.length} entri terakhir yang kamu isi`
                : "Belum ada catatan jurnal kegiatan"}
            </p>
          </div>

          <Link
            href="/jurnal"
            className="inline-flex items-center gap-1 text-xs font-bold text-[#111827] hover:text-[#1B5E3A]"
          >
            <span>Lihat semua jurnal</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {recentJournals.length === 0 ? (
          <div className="mt-4 rounded-xl border border-dashed border-gray-200 bg-[#F9FAF9] px-4 py-8 text-center">
            <p className="text-xs font-semibold text-gray-600">
              Kamu belum mengisi jurnal kegiatan PKL.
            </p>
            {periodLocked ? (
              <span className="mt-3 inline-flex cursor-not-allowed items-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2 text-xs font-bold text-amber-800">
                <Lock className="h-3.5 w-3.5 text-amber-600" />
                <span>Dibuka Mulai {periodStartLabel}</span>
              </span>
            ) : (
              <Link
                href="/jurnal"
                className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-[#14472B] px-4 py-2 text-xs font-bold text-white hover:bg-[#0D3B22]"
              >
                <Pencil className="h-3.5 w-3.5" />
                <span>Mulai Tulis Jurnal</span>
              </Link>
            )}
          </div>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="hidden sm:table-row border-b border-gray-100 text-[10px] font-bold uppercase tracking-wider text-gray-400">
                  <th className="py-2.5 pr-4 w-36">Tanggal</th>
                  <th className="py-2.5 pr-4">Kegiatan</th>
                  <th className="py-2.5 text-right w-36">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-xs">
                {recentJournals.map((item) => {
                  const statusCfg =
                    item.status === "approved"
                      ? { label: "Diverifikasi", dot: "bg-emerald-500", text: "text-emerald-700" }
                      : item.status === "revision"
                      ? { label: "Perlu Revisi", dot: "bg-rose-500", text: "text-rose-700" }
                      : { label: "Menunggu", dot: "bg-amber-500", text: "text-amber-700" };

                  return (
                    <tr
                      key={item.id}
                      className="group hover:bg-gray-50/80 transition-colors"
                    >
                      <td className="py-3 pr-4 align-top sm:align-middle whitespace-nowrap text-gray-500">
                        <Link href="/jurnal" className="block">
                          <span>{formatTanggalPendek(item.tanggal)}</span>
                          <span className="mt-1 block font-semibold text-[#111827] sm:hidden line-clamp-1">
                            {item.kegiatan}
                          </span>
                        </Link>
                      </td>
                      <td className="hidden sm:table-cell py-3 pr-4 font-semibold text-[#111827]">
                        <Link href="/jurnal" className="block line-clamp-1">
                          {item.kegiatan}
                        </Link>
                      </td>
                      <td className="py-3 text-right align-top sm:align-middle whitespace-nowrap">
                        <Link
                          href="/jurnal"
                          className={`inline-flex items-center gap-1.5 font-semibold ${statusCfg.text}`}
                        >
                          <span className={`h-1.5 w-1.5 rounded-full ${statusCfg.dot}`} />
                          <span>{statusCfg.label}</span>
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

export default Dashboard;
