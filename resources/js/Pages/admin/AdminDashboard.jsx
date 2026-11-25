import { useEffect, useState } from "react";
import { Link } from "@inertiajs/react";
import {
  AlertTriangle,
  ArrowUpRight,
  Building2,
  CheckCircle2,
  Clock,
  GitBranch,
  History,
  ShieldCheck,
  UserPlus,
  Users,
} from "lucide-react";
import { getAdminSession } from "../../utils/adminAuth";
import { getAdminSummary, onAdminDataChange } from "../../utils/adminData";

const STATUS_BADGE = {
  Aktif: "bg-emerald-50 text-emerald-700 border-emerald-200",
  Pindah: "bg-amber-50 text-amber-700 border-amber-200",
  Diputus: "bg-rose-50 text-rose-700 border-rose-200",
  Selesai: "bg-slate-100 text-slate-700 border-slate-200",
};

export default function AdminDashboard() {
  const [admin] = useState(() => getAdminSession());
  const [summary, setSummary] = useState(() => getAdminSummary());

  useEffect(() => {
    const refresh = () => setSummary(getAdminSummary());
    return onAdminDataChange(refresh);
  }, []);

  const kpiCards = [
    {
      label: "Siswa PKL Aktif",
      value: summary.totalSiswaAktif,
      sub: `${summary.totalMutasiHistoris} riwayat pindah/diputus`,
      icon: Users,
      accent: "bg-emerald-50 text-emerald-700",
      href: "/admin/penempatan",
    },
    {
      label: "Perusahaan (DUDI)",
      value: summary.totalDudiAktif,
      sub: "Mitra industri aktif",
      icon: Building2,
      accent: "bg-sky-50 text-sky-700",
      href: "/admin/perusahaan",
    },
    {
      label: "Pembimbing Aktif",
      value: summary.totalGuruAktif + summary.totalMentorAktif,
      sub: `${summary.totalGuruAktif} Guru • ${summary.totalMentorAktif} Mentor`,
      icon: ShieldCheck,
      accent: "bg-indigo-50 text-indigo-700",
      href: "/admin/akun",
    },
    {
      label: "Nilai Belum Final",
      value: summary.totalNilaiBelumFinal,
      sub: "Siap pantau / override darurat",
      icon: Clock,
      accent: "bg-amber-50 text-amber-700",
      href: "/admin/monitoring",
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header Utama */}
      <section className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xs sm:p-7">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
              <ShieldCheck className="h-3.5 w-3.5" />
              Pokja PKL Sekolah • TA {summary.tahunAjaranAktif}
            </div>
            <h1 className="mt-2.5 text-xl font-bold text-slate-900 sm:text-2xl">
              Selamat datang, {admin?.name || "Admin Pokja PKL"}
            </h1>
            <p className="mt-1 text-xs text-slate-500 sm:text-sm">
              Pusat kendali akun terpusat, jadwal & geofencing DUDI, riwayat penempatan siswa, serta finalisasi nilai darurat.
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <Link
              href="/admin/akun"
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-emerald-800"
            >
              <UserPlus className="h-4 w-4" /> Buat Akun Baru
            </Link>
            <Link
              href="/admin/penempatan"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              <GitBranch className="h-4 w-4" /> Kelola Penempatan
            </Link>
          </div>
        </div>
      </section>

      {/* Kartu Ringkasan KPI */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpiCards.map((card) => {
          const Icon = card.icon;
          return (
            <Link
              key={card.label}
              href={card.href}
              className="group rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs transition hover:border-emerald-300"
            >
              <div className="flex items-start justify-between">
                <div className={`rounded-xl p-2.5 ${card.accent}`}>
                  <Icon className="h-5 w-5" />
                </div>
                <ArrowUpRight className="h-4 w-4 text-slate-400 transition group-hover:text-emerald-700" />
              </div>
              <p className="mt-4 text-2xl font-bold text-slate-900">{card.value}</p>
              <p className="mt-0.5 text-xs font-semibold text-slate-700">{card.label}</p>
              <p className="mt-1 text-[11px] text-slate-500">{card.sub}</p>
            </Link>
          );
        })}
      </section>

      {/* Peringatan Dini & Jejak Audit */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Peringatan Dini */}
        <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xs lg:col-span-7">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="rounded-xl bg-amber-50 p-2 text-amber-600">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-slate-900 sm:text-base">
                  Peringatan Dini & Tindak Lanjut
                </h2>
                <p className="text-xs text-slate-500">
                   Kondisi yang membutuhkan verifikasi atau intervensi Admin
                </p>
              </div>
            </div>
          </div>

          <div className="mt-4 space-y-3">
            {summary.peringatanDini.length === 0 ? (
              <div className="flex items-center gap-2.5 rounded-2xl bg-emerald-50/70 p-4 text-xs font-medium text-emerald-800">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                Semua status akun, kehadiran, dan penilaian berjalan normal.
              </div>
            ) : (
              summary.peringatanDini.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 sm:flex-row sm:items-center"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                          item.tingkat === "tinggi"
                            ? "bg-rose-100 text-rose-700"
                            : "bg-amber-100 text-amber-700"
                        }`}
                      >
                        {item.tingkat === "tinggi" ? "Prioritas" : "Perhatian"}
                      </span>
                      <p className="text-xs font-bold text-slate-900">{item.judul}</p>
                    </div>
                    <p className="text-xs text-slate-600">{item.deskripsi}</p>
                  </div>
                  <Link
                    href={item.tautan}
                    className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-white px-3 py-2 text-xs font-semibold text-emerald-700 shadow-2xs ring-1 ring-slate-200 hover:bg-emerald-50"
                  >
                    {item.labelAksi}
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Jejak Audit Admin */}
        <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xs lg:col-span-5">
          <div className="flex items-center gap-2.5">
            <div className="rounded-xl bg-slate-100 p-2 text-slate-700">
              <History className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900 sm:text-base">
                Log Aktivitas Admin
              </h2>
              <p className="text-xs text-slate-500">Catatan perubahan sensitif terbaru</p>
            </div>
          </div>

          <div className="mt-4 space-y-3">
            {summary.auditLogs.map((log) => (
              <div
                key={log.id}
                className="rounded-2xl border border-slate-100 bg-slate-50/70 p-3.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-md bg-slate-200/70 px-2 py-0.5 font-mono text-[10px] font-semibold text-slate-700">
                    {log.action}
                  </span>
                  <span className="text-[11px] text-slate-400">{log.created_at}</span>
                </div>
                <p className="mt-1.5 text-xs font-bold text-slate-800">{log.target}</p>
                <p className="mt-0.5 text-[11px] leading-relaxed text-slate-600">{log.detail}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Ringkasan Riwayat Penempatan (Non-Deletion Policy) */}
      <section className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xs">
        <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-sm font-bold text-slate-900 sm:text-base">
              Status Penempatan Siswa (Arsip Historis Terjaga)
            </h2>
            <p className="text-xs text-slate-500">
              Data penempatan lama tidak pernah dihapus; mutasi atau pemutusan dicatat sebagai status Pindah / Diputus.
            </p>
          </div>
          <Link
            href="/admin/penempatan"
            className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:underline"
          >
            Lihat semua penempatan <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-[11px] font-semibold uppercase text-slate-500">
                <th className="pb-3 pr-4">Siswa</th>
                <th className="pb-3 pr-4">Perusahaan (DUDI)</th>
                <th className="pb-3 pr-4">Guru Pembimbing</th>
                <th className="pb-3 pr-4">Periode</th>
                <th className="pb-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {summary.penempatanTerbaru.map((row) => (
                <tr key={row.id} className="hover:bg-slate-50/70">
                  <td className="py-3 pr-4">
                    <p className="font-semibold text-slate-900">{row.siswa?.name || "-"}</p>
                    <p className="text-[11px] text-slate-500">
                      NIS {row.siswa?.nis || "-"} • {row.siswa?.jurusan || "-"}
                    </p>
                  </td>
                  <td className="py-3 pr-4 font-medium text-slate-800">
                    {row.perusahaan?.nama || "-"}
                  </td>
                  <td className="py-3 pr-4 text-slate-600">{row.guru?.name || "-"}</td>
                  <td className="py-3 pr-4 text-slate-600">
                    {row.tanggal_mulai}
                    {row.tanggal_selesai ? ` s.d. ${row.tanggal_selesai}` : " - Sekarang"}
                  </td>
                  <td className="py-3">
                    <span
                      className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                        STATUS_BADGE[row.status] || STATUS_BADGE.Aktif
                      }`}
                    >
                      {row.status}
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
