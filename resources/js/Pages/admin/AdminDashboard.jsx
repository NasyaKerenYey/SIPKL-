import { useEffect, useMemo, useState } from "react";
import { Link } from "@inertiajs/react";
import {
  AlertTriangle,
  ArrowUpRight,
  Building2,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  GitBranch,
  History,
  KeyRound,
  ShieldCheck,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { getAdminSession } from "../../utils/adminAuth";
import {
  adminApi,
  getAdminSummary,
  loadAdminState,
  onAdminDataChange,
  syncAdminFromApi,
} from "../../utils/adminData";

const STATUS_BADGE = {
  Aktif: "bg-emerald-50 text-emerald-700 border-emerald-200",
  Pindah: "bg-amber-50 text-amber-700 border-amber-200",
  Diputus: "bg-rose-50 text-rose-700 border-rose-200",
  Selesai: "bg-slate-100 text-slate-700 border-slate-200",
};

const ACTION_TITLE_MAP = {
  "placement.created": "Penempatan dibuat",
  "placement.transferred": "Siswa dipindahkan DUDI",
  "placement.terminated": "Penempatan diputus",
  "placement.completed": "Penempatan diselesaikan",
  "student.activated": "Akun siswa diaktifkan",
  "user.created": "Akun baru diterbitkan",
  "user.password_reset": "Kode / sandi direset",
  "user.status_toggled": "Status akun diperbarui",
  "siswa.csv_imported": "Impor CSV siswa",
  "company.created": "Perusahaan mitra ditambahkan",
  "company.updated": "Profil perusahaan diperbarui",
  "assessment.emergency_finalized": "Finalisasi nilai darurat",
};

function getInitials(name) {
  const parts = String(name || "U")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return "U";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

function formatShortDate(dateStr) {
  if (!dateStr) return "-";
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return String(dateStr);
  return d.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function formatAuditTimestamp(ts) {
  if (!ts) return { date: "-", time: "" };
  const d = new Date(ts);
  if (Number.isNaN(d.getTime())) {
    const parts = String(ts).split(" ");
    return { date: parts[0] || String(ts), time: parts.slice(1).join(" ") };
  }
  const date = d.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
  const time = d.toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
  return { date, time: `${time} WIB` };
}

export default function AdminDashboard() {
  const [admin] = useState(() => getAdminSession());
  const [summary, setSummary] = useState(() => getAdminSummary());
  const [rawState, setRawState] = useState(() => loadAdminState());
  const [resettingId, setResettingId] = useState(null);
  const [resetResult, setResetResult] = useState(null);
  const [copiedSecret, setCopiedSecret] = useState(false);

  useEffect(() => {
    const refresh = () => {
      setSummary(getAdminSummary());
      setRawState(loadAdminState());
    };
    return onAdminDataChange(refresh);
  }, []);

  const affectedUsers = useMemo(() => {
    return (rawState.users || [])
      .filter((u) => u.role !== "admin" && u.must_change_password && u.is_active)
      .slice(0, 4);
  }, [rawState.users]);

  const handleQuickReset = async (user) => {
    if (resettingId) return;
    setResettingId(user.id);
    setCopiedSecret(false);
    try {
      const res = await adminApi.resetUserPassword(user.id);
      if (res?.ok) {
        const data = res.data?.data || res.data || {};
        setResetResult({
          user,
          secret: data.activation_code || data.temporary_password || "-",
          isSiswa: user.role === "siswa",
          message:
            res.data?.message ||
            "Kode baru berhasil diterbitkan. Salin kode karena hanya ditampilkan sekali.",
        });
        await syncAdminFromApi();
      } else {
        alert(res?.data?.message || "Gagal mereset kode/kata sandi akun.");
      }
    } finally {
      setResettingId(null);
    }
  };

  const handleCopySecret = async (text) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedSecret(true);
      setTimeout(() => setCopiedSecret(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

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
      {/* Header Utama / Hero Card */}
      <section className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xs sm:p-7">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200/70 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              Pokja PKL Sekolah • TA {summary.tahunAjaranAktif}
            </div>
            <h2 className="mt-3 text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">
              Selamat datang, {admin?.name || "Admin Pokja PKL"}
            </h2>
            <p className="mt-1 max-w-2xl text-xs leading-relaxed text-slate-500 sm:text-sm">
              Pusat kendali akun terpusat, jadwal dan geofencing DUDI, riwayat
              penempatan siswa, serta finalisasi nilai darurat.
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <Link
              href="/admin/akun"
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-xs font-semibold text-white shadow-2xs transition hover:bg-emerald-800"
            >
              <UserPlus className="h-4 w-4" /> Buat Akun Baru
            </Link>
            <Link
              href="/admin/penempatan"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 transition hover:border-emerald-300 hover:bg-slate-50"
            >
              <GitBranch className="h-4 w-4 text-slate-500" /> Kelola Penempatan
            </Link>
          </div>
        </div>
      </section>

      {/* Kartu Ringkasan KPI (4 Kolom) */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpiCards.map((card) => {
          const Icon = card.icon;
          return (
            <Link
              key={card.label}
              href={card.href}
              className="group rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs transition hover:border-emerald-300 hover:shadow-sm"
            >
              <div className="flex items-start justify-between">
                <div className={`rounded-xl p-2.5 ${card.accent}`}>
                  <Icon className="h-5 w-5" />
                </div>
                <ArrowUpRight className="h-4 w-4 text-slate-400 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-emerald-700" />
              </div>
              <p className="mt-4 text-3xl font-extrabold tracking-tight text-slate-900">
                {card.value}
              </p>
              <p className="mt-1 text-xs font-bold text-slate-800">
                {card.label}
              </p>
              <p className="mt-0.5 text-[11px] font-medium text-slate-500">{card.sub}</p>
            </Link>
          );
        })}
      </section>

      {/* Peringatan Dini & Log Aktivitas Admin */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Kiri: Peringatan Dini & Tindak Lanjut */}
        <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xs lg:col-span-7">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-amber-50 p-2.5 text-amber-600">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 sm:text-base">
                Peringatan Dini & Tindak Lanjut
              </h3>
              <p className="text-xs text-slate-500">
                Kondisi yang membutuhkan verifikasi atau intervensi Admin
              </p>
            </div>
          </div>

          <div className="mt-5 space-y-3">
            {summary.peringatanDini.length === 0 ? (
              <div className="flex items-center gap-2.5 rounded-2xl border border-emerald-200/70 bg-emerald-50/60 p-4 text-xs font-medium text-emerald-800">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                Semua status akun, kehadiran, dan penilaian berjalan normal.
              </div>
            ) : (
              summary.peringatanDini.map((item) => (
                <div
                  key={item.id}
                  className={`rounded-2xl border p-4 ${
                    item.tingkat === "tinggi"
                      ? "border-rose-200/80 bg-rose-50/40"
                      : "border-amber-200/80 bg-amber-50/40"
                  }`}
                >
                  <span
                    className={`inline-block rounded-md px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${
                      item.tingkat === "tinggi"
                        ? "bg-rose-100 text-rose-700"
                        : "bg-amber-100 text-amber-800"
                    }`}
                  >
                    {item.tingkat === "tinggi" ? "Prioritas" : "Perhatian"}
                  </span>
                  <p className="mt-2 text-xs font-bold text-slate-900 sm:text-sm">
                    {item.judul}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">
                    {item.deskripsi}
                  </p>
                  <div className="mt-3 flex justify-end">
                    <Link
                      href={item.tautan}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-2xs transition hover:border-emerald-300 hover:text-emerald-700"
                    >
                      {item.labelAksi}
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Daftar Akun Terdampak */}
          {affectedUsers.length > 0 && (
            <div className="mt-5 border-t border-slate-100 pt-4">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Akun Terdampak
              </p>
              <div className="mt-2.5 divide-y divide-slate-100">
                {affectedUsers.map((u) => (
                  <div
                    key={u.id}
                    className="flex items-center justify-between gap-3 py-2.5 first:pt-1 last:pb-0"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-xs font-bold text-emerald-700">
                        {getInitials(u.name)}
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-xs font-bold text-slate-900">
                          {u.name}
                        </p>
                        <p className="truncate text-[11px] text-slate-500">
                          {u.role === "siswa" && !u.is_activated
                            ? "Menunggu aktivasi akun siswa"
                            : "Belum mengganti kata sandi awal"}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={resettingId === u.id}
                      onClick={() => handleQuickReset(u)}
                      className="shrink-0 cursor-pointer rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-emerald-300 hover:bg-emerald-50/50 hover:text-emerald-700 disabled:opacity-50"
                    >
                      {resettingId === u.id
                        ? "Memproses..."
                        : u.role === "siswa"
                        ? "Reset kode"
                        : "Reset sandi"}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Kanan: Log Aktivitas Admin */}
        <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xs lg:col-span-5">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-slate-100 p-2.5 text-slate-700">
              <History className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 sm:text-base">
                Log Aktivitas Admin
              </h3>
              <p className="text-xs text-slate-500">
                Catatan perubahan sensitif terbaru
              </p>
            </div>
          </div>

          <div className="mt-5 divide-y divide-slate-100">
            {summary.auditLogs.length === 0 ? (
              <p className="py-8 text-center text-xs text-slate-400">
                Belum ada catatan aktivitas terbaru.
              </p>
            ) : (
              summary.auditLogs.map((log) => {
                const formatted = formatAuditTimestamp(log.created_at);
                const readableTitle =
                  ACTION_TITLE_MAP[log.action] || log.target || log.action;
                return (
                  <div
                    key={log.id}
                    className="flex items-start justify-between gap-3 py-3.5 first:pt-1 last:pb-0"
                  >
                    <div className="flex min-w-0 items-start gap-2.5">
                      <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-emerald-500" />
                      <div className="min-w-0">
                        <p className="truncate text-xs font-bold text-slate-900">
                          {readableTitle}
                        </p>
                        <p className="mt-0.5 truncate font-mono text-[11px] text-slate-400">
                          {log.action}
                        </p>
                      </div>
                    </div>
                    <div className="shrink-0 text-right text-[11px] leading-tight text-slate-400">
                      <p>{formatted.date}</p>
                      {formatted.time && (
                        <p className="mt-0.5">{formatted.time}</p>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </section>

      {/* Tabel Status Penempatan Siswa (Arsip Historis Terjaga) */}
      <section className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xs">
        <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
          <div>
            <h3 className="text-sm font-bold text-slate-900 sm:text-base">
              Status Penempatan Siswa (Arsip Historis Terjaga)
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">
              Data penempatan lama tidak pernah dihapus; mutasi atau pemutusan
              dicatat sebagai status Pindah / Diputus.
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
              <tr className="border-b border-slate-200/80 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                <th className="pb-3 pr-4">Siswa</th>
                <th className="pb-3 pr-4">Perusahaan (DUDI)</th>
                <th className="pb-3 pr-4">Guru Pembimbing</th>
                <th className="pb-3 pr-4">Periode</th>
                <th className="pb-3 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {summary.penempatanTerbaru.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="py-8 text-center text-xs text-slate-400"
                  >
                    Belum ada data penempatan siswa PKL.
                  </td>
                </tr>
              ) : (
                summary.penempatanTerbaru.map((row) => (
                  <tr key={row.id} className="hover:bg-slate-50/70">
                    <td className="py-3.5 pr-4">
                      <p className="font-bold text-slate-900">
                        {row.siswa?.name || "-"}
                      </p>
                      <p className="mt-0.5 text-[11px] text-slate-500">
                        NIS {row.siswa?.nisn || row.siswa?.nis || "-"} •{" "}
                        {row.siswa?.jurusan || "-"}
                      </p>
                    </td>
                    <td className="py-3.5 pr-4 font-medium text-slate-800">
                      {row.perusahaan?.nama || "-"}
                    </td>
                    <td className="py-3.5 pr-4 text-slate-600">
                      {row.guru?.name || "-"}
                    </td>
                    <td className="py-3.5 pr-4 text-slate-600">
                      {formatShortDate(row.tanggal_mulai)}
                      {row.tanggal_selesai
                        ? ` - ${formatShortDate(row.tanggal_selesai)}`
                        : " - Sekarang"}
                    </td>
                    <td className="py-3.5 text-right">
                      <span
                        className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                          STATUS_BADGE[row.status] || STATUS_BADGE.Aktif
                        }`}
                      >
                        {row.status}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Modal Hasil Reset Kode / Kata Sandi Cepat */}
      {resetResult && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          onClick={() => setResetResult(null)}
        >
          <div
            className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="rounded-xl bg-emerald-50 p-2 text-emerald-700">
                  <KeyRound className="h-5 w-5" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-slate-900">
                    {resetResult.isSiswa
                      ? "Kode Aktivasi Baru Diterbitkan"
                      : "Kata Sandi Sementara Baru"}
                  </h4>
                  <p className="text-xs text-slate-500">
                    {resetResult.user.name} ({resetResult.user.email})
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setResetResult(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="mt-3 text-xs leading-relaxed text-slate-600">
              {resetResult.message}
            </p>

            <div className="mt-4 flex items-center justify-between gap-2 rounded-2xl border border-emerald-200 bg-emerald-50/70 px-4 py-3">
              <code className="font-mono text-base font-extrabold tracking-wider text-emerald-900">
                {resetResult.secret}
              </code>
              <button
                type="button"
                onClick={() => handleCopySecret(resetResult.secret)}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-white px-3 py-1.5 text-xs font-semibold text-emerald-700 shadow-2xs ring-1 ring-emerald-200 hover:bg-emerald-100/60"
              >
                {copiedSecret ? (
                  <>
                    <Check className="h-3.5 w-3.5" /> Tersalin
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" /> Salin
                  </>
                )}
              </button>
            </div>

            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={() => setResetResult(null)}
                className="cursor-pointer rounded-xl bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
              >
                Selesai
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
