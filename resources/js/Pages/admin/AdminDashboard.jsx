import { useEffect, useMemo, useState } from "react";
import { Link } from "@inertiajs/react";
import {
  AlertCircle,
  ArrowUpRight,
  Building2,
  Calendar,
  ChevronDown,
  ChevronRight,
  Clock,
  UserCheck,
  Users,
} from "lucide-react";
import {
  getAdminSummary,
  loadAdminState,
  onAdminDataChange,
} from "../../utils/adminData";

const JOURNAL_PERIODS = {
  "Feb – Jul 2026": [
    { month: "Feb", verified: 132, pending: 16 },
    { month: "Mar", verified: 158, pending: 24 },
    { month: "Apr", verified: 152, pending: 19 },
    { month: "Mei", verified: 184, pending: 30 },
    { month: "Jun", verified: 201, pending: 35 },
    { month: "Jul", verified: 212, pending: 46 },
  ],
  "Agu 2025 – Jan 2026": [
    { month: "Agu", verified: 118, pending: 12 },
    { month: "Sep", verified: 140, pending: 18 },
    { month: "Okt", verified: 165, pending: 21 },
    { month: "Nov", verified: 179, pending: 15 },
    { month: "Des", verified: 160, pending: 14 },
    { month: "Jan", verified: 192, pending: 20 },
  ],
};

const FALLBACK_DUDI_COMPLIANCE = [
  { name: "PT Telkom Indonesia", shortName: "PT Telkom", rate: 96 },
  { name: "Universitas Ambarukam", shortName: "Univ. Ambarukam", rate: 88 },
  { name: "Bank Mandiri", shortName: "Bank Mandiri", rate: 74 },
  { name: "CV Karya Digital", shortName: "CV Karya Digital", rate: 61 },
];

const FALLBACK_PLACEMENTS = [
  {
    id: 1,
    initial: "R",
    siswa: "Rani Puspita",
    nisn: "0071234567",
    phone: "0812-3456-7890",
    dudi: "Universitas Ambarukam",
    pembimbing: "Gojo Satoru",
    periode: "1 Jul – 31 Des 2026",
    status: "Aktif",
  },
  {
    id: 2,
    initial: "B",
    siswa: "Bagas Pratama",
    nisn: "0071234568",
    phone: "0813-2211-0099",
    dudi: "PT Telkom Indonesia",
    pembimbing: "Suguru Geto",
    periode: "1 Jul – 31 Des 2026",
    status: "Aktif",
  },
  {
    id: 3,
    initial: "N",
    siswa: "Nadia Salsabila",
    nisn: "0071234601",
    phone: "0857-4410-2233",
    dudi: "Bank Mandiri",
    pembimbing: "Belum ditetapkan",
    periode: "1 Jun – 30 Nov 2026",
    status: "Menunggu",
  },
  {
    id: 4,
    initial: "F",
    siswa: "Fajar Nugroho",
    nisn: "0071234622",
    phone: "0821-9988-7766",
    dudi: "CV Karya Digital",
    pembimbing: "Nobara Kugisaki",
    periode: "1 Jul – 31 Des 2026",
    status: "Selesai",
  },
];

function MiniSparkline({ color = "#1B5E3A" }) {
  const heights = [45, 70, 55, 90, 65];
  return (
    <div className="flex h-4 items-end gap-[3px]">
      {heights.map((h, idx) => (
        <span
          key={idx}
          className="w-[3px] rounded-full"
          style={{ height: `${h}%`, backgroundColor: color }}
        />
      ))}
    </div>
  );
}

export default function AdminDashboard() {
  const [summary, setSummary] = useState(() => getAdminSummary());
  const [rawState, setRawState] = useState(() => loadAdminState());
  const [period, setPeriod] = useState("Feb – Jul 2026");

  useEffect(() => {
    const refresh = () => {
      setSummary(getAdminSummary());
      setRawState(loadAdminState());
    };
    return onAdminDataChange(refresh);
  }, []);

  const chartData = JOURNAL_PERIODS[period];
  const totalVerified = chartData.reduce((acc, d) => acc + d.verified, 0);
  const totalPending = chartData.reduce((acc, d) => acc + d.pending, 0);
  const maxBarTotal = Math.max(...chartData.map((d) => d.verified + d.pending), 260);

  const totalSiswa = summary.totalSiswaAktif > 0 ? summary.totalSiswaAktif : 186;
  const totalDudi = summary.totalDudiAktif > 0 ? summary.totalDudiAktif : 42;
  const jurnalBulanIni = 258;
  const menungguVerif = summary.totalNilaiBelumFinal > 0 ? summary.totalNilaiBelumFinal : 34;

  const aktifCount = summary.totalSiswaAktif > 0 ? summary.totalSiswaAktif : 138;
  const selesaiCount = 33;
  const putusCount = summary.totalMutasiHistoris > 0 ? summary.totalMutasiHistoris : 15;
  const donutTotal = aktifCount + selesaiCount + putusCount;
  const aktifPct = Math.round((aktifCount / donutTotal) * 100);
  const selesaiPct = Math.round((selesaiCount / donutTotal) * 100);
  const putusPct = Math.max(0, 100 - aktifPct - selesaiPct);

  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const aktifLen = (aktifPct / 100) * circumference;
  const selesaiLen = (selesaiPct / 100) * circumference;
  const putusLen = (putusPct / 100) * circumference;

  const dudiCompliance = useMemo(() => {
    const companies = rawState.companies || [];
    if (companies.length >= 4) {
      const sampleRates = [96, 88, 74, 61];
      return companies.slice(0, 4).map((c, idx) => {
        const full = c.name || c.nama || FALLBACK_DUDI_COMPLIANCE[idx].name;
        return {
          name: full,
          shortName: full.length > 16 ? `${full.slice(0, 15)}…` : full,
          rate: sampleRates[idx],
        };
      });
    }
    return FALLBACK_DUDI_COMPLIANCE;
  }, [rawState.companies]);

  const avgCompliance = Math.round(
    dudiCompliance.reduce((sum, d) => sum + d.rate, 0) / dudiCompliance.length
  );
  const belowTargetCount = dudiCompliance.filter((d) => d.rate < 70).length;

  const recentPlacements = useMemo(() => {
    const list = rawState.placements || [];
    if (list.length > 0) {
      return list.slice(0, 4).map((p, idx) => ({
        id: p.id || idx,
        initial: String(p.student_name || p.siswa_nama || "S")[0].toUpperCase(),
        siswa: p.student_name || p.siswa_nama || "Siswa PKL",
        nisn: p.nisn || "0071234567",
        phone: p.phone || "0812-3456-7890",
        dudi: p.company_name || p.perusahaan_nama || "Mitra Industri",
        pembimbing: p.guru_name || p.mentor_name || "Belum ditetapkan",
        periode: `${p.start_date || "1 Jul"} – ${p.end_date || "31 Des 2026"}`,
        status: p.status || "Aktif",
      }));
    }
    return FALLBACK_PLACEMENTS;
  }, [rawState.placements]);

  const actionItems = [
    {
      icon: Users,
      title: "2 akun pakai password sementara",
      subtitle: "Verifikasi login siswa",
      href: "/admin/akun",
    },
    {
      icon: Clock,
      title: "3 jurnal menunggu > 3 hari",
      subtitle: "Perlu tanda tangan pembimbing",
      href: "/admin/monitoring",
    },
    {
      icon: UserCheck,
      title: "1 penempatan tanpa pembimbing",
      subtitle: "Lengkapi data penempatan",
      href: "/admin/penempatan",
    },
  ];

  const statusPillStyle = (status) => {
    if (status === "Aktif") return "bg-[#1B5E3A]/10 text-[#1B5E3A]";
    if (status === "Menunggu" || status === "Pindah") return "bg-[#F5E000]/35 text-[#111827]";
    return "bg-gray-100 text-gray-600";
  };

  return (
    <div className="space-y-5">
      {/* 1. KPI CARDS (2x2 di Mobile & Tablet, 4 kolom di Desktop) */}
      <section className="grid grid-cols-2 gap-3.5 sm:gap-4 xl:grid-cols-4">
        <Link
          href="/admin/akun?role=siswa"
          className="rounded-2xl border border-gray-200/80 bg-white p-4 sm:p-5 transition hover:border-[#1B5E3A]/40 hover:shadow-xs"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] sm:text-xs font-medium text-gray-500">Siswa PKL Aktif</span>
            <span className="hidden md:block">
              <MiniSparkline color="#1B5E3A" />
            </span>
          </div>
          <div className="mt-2.5 sm:mt-3 flex items-baseline justify-between gap-2">
            <p className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#111827]">
              {totalSiswa}
            </p>
            <span className="md:hidden">
              <MiniSparkline color="#1B5E3A" />
            </span>
          </div>
          <p className="mt-1.5 text-[11px] sm:text-xs font-semibold text-[#1B5E3A]">+12 vs bulan lalu</p>
        </Link>

        <Link
          href="/admin/perusahaan"
          className="rounded-2xl border border-gray-200/80 bg-white p-4 sm:p-5 transition hover:border-[#1B5E3A]/40 hover:shadow-xs"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] sm:text-xs font-medium text-gray-500">Perusahaan (DUDI)</span>
            <span className="hidden md:block">
              <MiniSparkline color="#1B5E3A" />
            </span>
          </div>
          <div className="mt-2.5 sm:mt-3 flex items-baseline justify-between gap-2">
            <p className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#111827]">
              {totalDudi}
            </p>
            <span className="md:hidden">
              <MiniSparkline color="#1B5E3A" />
            </span>
          </div>
          <p className="mt-1.5 text-[11px] sm:text-xs font-semibold text-[#1B5E3A]">+3 mitra baru</p>
        </Link>

        <Link
          href="/admin/monitoring"
          className="rounded-2xl border border-gray-200/80 bg-white p-4 sm:p-5 transition hover:border-[#1B5E3A]/40 hover:shadow-xs"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] sm:text-xs font-medium text-gray-500">Jurnal Bulan Ini</span>
            <span className="hidden md:block">
              <MiniSparkline color="#1B5E3A" />
            </span>
          </div>
          <div className="mt-2.5 sm:mt-3 flex items-baseline justify-between gap-2">
            <p className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#111827]">
              {jurnalBulanIni}
            </p>
            <span className="md:hidden">
              <MiniSparkline color="#1B5E3A" />
            </span>
          </div>
          <p className="mt-1.5 text-[11px] sm:text-xs font-semibold text-[#1B5E3A]">+14% vs Juni</p>
        </Link>

        <Link
          href="/admin/monitoring"
          className="rounded-2xl border border-gray-200/80 bg-white p-4 sm:p-5 transition hover:border-amber-400/60 hover:shadow-xs"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] sm:text-xs font-medium text-gray-500">Menunggu Verifikasi</span>
            <span className="hidden md:block">
              <MiniSparkline color="#EAB308" />
            </span>
          </div>
          <div className="mt-2.5 sm:mt-3 flex items-baseline justify-between gap-2">
            <p className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#111827]">
              {menungguVerif}
            </p>
            <span className="md:hidden">
              <MiniSparkline color="#EAB308" />
            </span>
          </div>
          <p className="mt-1.5 text-[11px] sm:text-xs font-semibold text-amber-600">3 lewat 3 hari</p>
        </Link>
      </section>

      {/* 2. CHARTS & ANALYTICS GRID (Responsif Mobile, Tablet, Desktop) */}
      <section className="grid grid-cols-1 gap-5 md:grid-cols-12">
        {/* Stacked Bar: Aktivitas Jurnal */}
        <div className="rounded-2xl border border-gray-200/80 bg-white p-5 sm:p-6 md:col-span-12 xl:col-span-8">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-[#111827]">Aktivitas Jurnal</h2>
              <p className="text-xs text-gray-500">Entri jurnal harian 6 bulan terakhir</p>
            </div>

            <button
              type="button"
              onClick={() =>
                setPeriod((prev) =>
                  prev === "Feb – Jul 2026" ? "Agu 2025 – Jan 2026" : "Feb – Jul 2026"
                )
              }
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50"
            >
              <span className="hidden xl:inline">{period}</span>
              <span className="xl:hidden">{period.replace(" 2026", "").replace(" 2025", "")}</span>
              <ChevronDown className="h-3.5 w-3.5 text-gray-400" />
            </button>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-5 text-xs">
            <div className="flex items-center gap-2 text-gray-600">
              <span className="h-2.5 w-2.5 rounded-xs bg-[#1B5E3A]" />
              <span>Diverifikasi</span>
              <strong className="font-extrabold text-[#111827]">
                {totalVerified.toLocaleString("id-ID")}
              </strong>
            </div>
            <div className="flex items-center gap-2 text-gray-600">
              <span className="h-2.5 w-2.5 rounded-xs bg-[#F5E000]" />
              <span>Menunggu verifikasi</span>
              <strong className="font-extrabold text-[#111827]">
                {totalPending.toLocaleString("id-ID")}
              </strong>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-6 items-end gap-2.5 sm:gap-6 pt-3">
            {chartData.map((item) => {
              const total = item.verified + item.pending;
              const verifiedHeight = Math.round((item.verified / maxBarTotal) * 160);
              const pendingHeight = Math.max(8, Math.round((item.pending / maxBarTotal) * 160));

              return (
                <div key={item.month} className="group flex flex-col items-center">
                  <span className="mb-2 text-[11px] font-bold text-gray-500">
                    {total}
                  </span>
                  <div className="flex w-6 sm:w-8 xl:w-9 flex-col overflow-hidden rounded-t-md">
                    <div
                      title={`Menunggu: ${item.pending}`}
                      className="w-full bg-[#F5E000] transition-all group-hover:brightness-95"
                      style={{ height: `${pendingHeight}px` }}
                    />
                    <div
                      title={`Diverifikasi: ${item.verified}`}
                      className="w-full bg-[#1B5E3A] transition-all group-hover:brightness-110"
                      style={{ height: `${verifiedHeight}px` }}
                    />
                  </div>
                  <span className="mt-2.5 text-xs font-medium text-gray-500">
                    {item.month}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Donut Chart: Status Penempatan */}
        <div className="flex flex-col justify-between rounded-2xl border border-gray-200/80 bg-white p-5 sm:p-6 md:col-span-6 xl:col-span-4">
          <div className="flex items-start justify-between">
            <div>
              <h2 className="text-base font-bold text-[#111827]">Status Penempatan</h2>
              <p className="hidden md:block text-xs text-gray-500">Distribusi {donutTotal} siswa aktif</p>
            </div>
            <span className="md:hidden text-xs text-gray-400">{donutTotal} siswa aktif</span>
          </div>

          {/* Mobile: Donut kiri + Legend kanan | Tablet & Desktop: Donut atas + Legend bawah */}
          <div className="mt-4 flex flex-row items-center justify-between gap-4 md:flex-col md:justify-center">
            <div className="relative flex h-32 w-32 sm:h-40 sm:w-40 shrink-0 items-center justify-center md:my-3">
              <svg className="h-full w-full -rotate-90" viewBox="0 0 130 130">
                <circle cx="65" cy="65" r={radius} fill="none" stroke="#E5E7EB" strokeWidth="15" />
                <circle
                  cx="65"
                  cy="65"
                  r={radius}
                  fill="none"
                  stroke="#1B5E3A"
                  strokeWidth="15"
                  strokeDasharray={`${aktifLen} ${circumference}`}
                  strokeDashoffset={0}
                />
                <circle
                  cx="65"
                  cy="65"
                  r={radius}
                  fill="none"
                  stroke="#F5E000"
                  strokeWidth="15"
                  strokeDasharray={`${selesaiLen} ${circumference}`}
                  strokeDashoffset={-aktifLen}
                />
                <circle
                  cx="65"
                  cy="65"
                  r={radius}
                  fill="none"
                  stroke="#D1D5DB"
                  strokeWidth="15"
                  strokeDasharray={`${putusLen} ${circumference}`}
                  strokeDashoffset={-(aktifLen + selesaiLen)}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="text-xl sm:text-2xl font-extrabold text-[#111827]">{donutTotal}</span>
                <span className="text-[10px] sm:text-[11px] font-medium text-gray-500">Total siswa</span>
              </div>
            </div>

            <div className="w-full space-y-2.5 text-xs">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 font-medium text-gray-700">
                  <span className="h-2.5 w-2.5 rounded-xs bg-[#1B5E3A]" />
                  <span>Aktif</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <strong className="font-bold text-[#111827]">{aktifCount}</strong>
                  <span className="w-7 text-right text-gray-400">{aktifPct}%</span>
                </div>
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 font-medium text-gray-700">
                  <span className="h-2.5 w-2.5 rounded-xs bg-[#F5E000]" />
                  <span>Selesai</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <strong className="font-bold text-[#111827]">{selesaiCount}</strong>
                  <span className="w-7 text-right text-gray-400">{selesaiPct}%</span>
                </div>
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 font-medium text-gray-700">
                  <span className="h-2.5 w-2.5 rounded-xs bg-gray-300" />
                  <span>Diputus / Pindah</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <strong className="font-bold text-[#111827]">{putusCount}</strong>
                  <span className="w-7 text-right text-gray-400">{putusPct}%</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Kepatuhan Jurnal per DUDI */}
        <div className="flex flex-col justify-between rounded-2xl border border-gray-200/80 bg-white p-5 sm:p-6 md:col-span-6 xl:col-span-8">
          <div>
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-[#111827]">
                  <span className="xl:hidden">Kepatuhan per DUDI</span>
                  <span className="hidden xl:inline">Kepatuhan Jurnal per DUDI</span>
                </h2>
                <p className="hidden md:block text-xs text-gray-500">
                  Persentase hari terisi dari total hari PKL
                </p>
              </div>
              <span className="text-xs font-semibold text-gray-500">
                <span className="xl:hidden">Avg {avgCompliance}%</span>
                <span className="hidden xl:inline">Rata-rata {avgCompliance}%</span>
              </span>
            </div>

            <div className="mt-5 space-y-4">
              {dudiCompliance.map((dudi) => (
                <div key={dudi.name} className="grid grid-cols-12 items-center gap-2.5 sm:gap-3">
                  <span className="col-span-4 xl:col-span-3 truncate text-xs font-semibold text-gray-700">
                    <span className="md:hidden">{dudi.shortName}</span>
                    <span className="hidden md:inline">{dudi.name}</span>
                  </span>
                  <div className="col-span-6 xl:col-span-8 h-2.5 overflow-hidden rounded-full bg-gray-100">
                    <div
                      className={`h-full rounded-full ${
                        dudi.rate < 70 ? "bg-gray-400 xl:bg-amber-400" : "bg-[#1B5E3A]"
                      }`}
                      style={{ width: `${dudi.rate}%` }}
                    />
                  </div>
                  <span className="col-span-2 xl:col-span-1 text-right text-xs font-bold text-[#111827]">
                    {dudi.rate}%
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-6 hidden md:flex items-center gap-2 border-t border-gray-100 pt-4 text-xs text-gray-500">
            <AlertCircle className="h-3.5 w-3.5 shrink-0 text-gray-400" />
            <span>
              {belowTargetCount} DUDI di bawah target 70% kepatuhan bulan ini
            </span>
          </div>
        </div>

        {/* Perlu Tindakan */}
        <div className="flex flex-col justify-between rounded-2xl border border-gray-200/80 bg-white p-5 sm:p-6 md:col-span-12 xl:col-span-4">
          <div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-[#111827]">Perlu Tindakan</h2>
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#F5E000] text-[11px] font-extrabold text-[#111827] xl:hidden">
                  {actionItems.length}
                </span>
              </div>

              <span className="hidden xl:flex h-6 w-6 items-center justify-center rounded-full bg-[#F5E000] text-xs font-extrabold text-[#111827]">
                {actionItems.length}
              </span>

              <Link
                href="/admin/akun"
                className="text-xs font-bold text-[#1B5E3A] hover:underline xl:hidden"
              >
                Lihat semua
              </Link>
            </div>

            {/* Mobile: list | Tablet: 3 kolom card | Desktop: list */}
            <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-3 xl:grid-cols-1 xl:gap-0 xl:divide-y xl:divide-gray-100">
              {actionItems.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.title}
                    href={item.href}
                    className="group flex items-center justify-between gap-3 rounded-xl border border-gray-100 bg-gray-50/50 p-3 transition hover:border-[#1B5E3A]/30 hover:bg-gray-50 md:flex-col md:items-start xl:flex-row xl:items-center xl:border-0 xl:bg-transparent xl:px-1.5 xl:py-3"
                  >
                    <div className="flex items-center gap-3 min-w-0 md:flex-col md:items-start xl:flex-row xl:items-center">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white md:bg-white xl:bg-gray-100 text-gray-600 shadow-2xs xl:shadow-none group-hover:text-[#1B5E3A]">
                        <Icon className="h-4 w-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-xs font-bold text-[#111827]">
                          {item.title}
                        </p>
                        <p className="truncate text-[11px] text-gray-500">
                          {item.subtitle}
                        </p>
                      </div>
                    </div>
                    <ChevronRight className="h-4 w-4 shrink-0 text-gray-400 group-hover:text-[#1B5E3A] md:hidden xl:block" />
                  </Link>
                );
              })}
            </div>
          </div>

          <Link
            href="/admin/akun"
            className="mt-4 hidden xl:block w-full rounded-xl border border-gray-200 py-2.5 text-center text-xs font-bold text-[#111827] transition hover:bg-gray-50"
          >
            Tinjau semua
          </Link>
        </div>
      </section>

      {/* 3. PENEMPATAN TERBARU (Mobile: Stacked Cards | Tablet & Desktop: Table) */}
      <section className="md:rounded-2xl md:border md:border-gray-200/80 md:bg-white md:p-6">
        <div className="flex items-center justify-between gap-4 pb-3.5 md:pb-4">
          <div>
            <h2 className="text-base font-bold text-[#111827]">Penempatan Terbaru</h2>
            <p className="hidden md:block text-xs text-gray-500">6 penempatan dibuat minggu ini</p>
          </div>
          <Link
            href="/admin/penempatan"
            className="inline-flex items-center gap-1 text-xs font-bold text-[#1B5E3A] hover:underline"
          >
            <span>Lihat semua</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {/* Mobile Cards View (< md) */}
        <div className="space-y-3 md:hidden">
          {recentPlacements.map((row) => (
            <div
              key={row.id}
              className="rounded-2xl border border-gray-200/80 bg-white p-4 shadow-2xs"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#1B5E3A]/10 text-xs font-bold text-[#1B5E3A]">
                    {row.initial}
                  </span>
                  <div>
                    <p className="text-xs font-bold text-[#111827]">{row.siswa}</p>
                    <p className="text-[11px] text-gray-400">{row.nisn}</p>
                    <div className="mt-1 flex items-center gap-2 text-[11px] text-gray-400">
                      <span>{row.phone}</span>
                      <span className="rounded bg-gray-100 px-1.5 py-0.5 text-[10px] font-semibold text-gray-600">
                        Siswa •
                      </span>
                    </div>
                  </div>
                </div>
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-bold ${statusPillStyle(
                    row.status
                  )}`}
                >
                  {row.status} •
                </span>
              </div>

              <div className="mt-3 space-y-1.5 border-t border-gray-100 pt-3 text-[11px] text-gray-600">
                <div className="flex items-center gap-2">
                  <Building2 className="h-3.5 w-3.5 text-gray-400" />
                  <span className="font-medium">{row.dudi}</span>
                </div>
                <div className="flex items-center gap-2 text-gray-500">
                  <Calendar className="h-3.5 w-3.5 text-gray-400" />
                  <span>
                    {row.pembimbing} · {row.periode}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Tablet & Desktop Table View (>= md) */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-y border-gray-100 text-[10px] font-bold uppercase tracking-wider text-gray-400">
                <th className="py-3 pr-4">SISWA</th>
                <th className="px-4 py-3">PERUSAHAAN (DUDI)</th>
                <th className="px-4 py-3">PEMBIMBING</th>
                <th className="hidden xl:table-cell px-4 py-3">PERIODE</th>
                <th className="pl-4 py-3 text-right">STATUS</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-xs">
              {recentPlacements.map((row) => (
                <tr key={row.id} className="hover:bg-gray-50/70">
                  <td className="py-3.5 pr-4">
                    <div className="flex items-start gap-3">
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-gray-100 text-xs font-bold text-gray-700">
                        {row.initial}
                      </span>
                      <div>
                        <p className="font-bold text-[#111827]">{row.siswa}</p>
                        <p className="text-[11px] text-gray-400">{row.nisn}</p>
                        <div className="mt-0.5 flex items-center gap-2 text-[11px] text-gray-400">
                          <span>{row.phone}</span>
                          <span className="rounded bg-gray-100 px-1.5 py-0.5 text-[10px] font-semibold text-gray-600">
                            Siswa •
                          </span>
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3.5 font-medium text-gray-700">{row.dudi}</td>
                  <td className="px-4 py-3.5 font-medium text-gray-600">{row.pembimbing}</td>
                  <td className="hidden xl:table-cell px-4 py-3.5 text-gray-500">{row.periode}</td>
                  <td className="pl-4 py-3.5 text-right">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold ${statusPillStyle(
                        row.status
                      )}`}
                    >
                      {row.status} •
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
