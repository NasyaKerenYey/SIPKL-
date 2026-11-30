import { useState } from "react";
import { Link } from "../../../utils/router";
import { CheckCheck, FileText, Lock, MapPin, Users } from "lucide-react";
import MentorLayout from "../../layout/MentorLayout";
import AvatarSiswa from "../../ui/AvatarSiswa";
import {
  Badge,
  btnCls,
  Card,
  EmptyState,
  StatusBadge,
} from "../../guru/ui";
import { formatTanggalPendek } from "../../mentor/ui";
import useToast from "../../../hooks/useToast";
import { getCurrentMentor } from "../../../utils/mentorAuth";
import {
  countJurnalMenunggu,
  listAbsensi,
  listPenempatan,
  statistikAbsensi,
  useMentorLiveSync,
  verifyAllAbsensi,
} from "../../../utils/mentorData";

const ABSEN_STYLE = {
  green: "bg-emerald-50/90 text-emerald-700 border-emerald-200/60",
  amber: "bg-amber-50/90 text-amber-700 border-amber-200/60",
  blue: "bg-sky-50/90 text-sky-700 border-sky-200/60",
  red: "bg-rose-50/90 text-rose-600 border-rose-200/60",
};

function KotakAbsen({ value, label, tone }) {
  return (
    <div
      className={`rounded-2xl border px-2 py-2.5 text-center transition ${
        ABSEN_STYLE[tone] || "bg-slate-50 text-slate-700 border-slate-200/60"
      }`}
    >
      <p className="text-base font-extrabold leading-tight sm:text-lg">
        {value}
      </p>
      <p className="mt-0.5 text-[11px] font-semibold opacity-90">{label}</p>
    </div>
  );
}

const statusPenempatan = (p) => {
  if (p.status === "Aktif" && !p.terkunci) return "Aktif";
  if (p.status === "Aktif") return "Periode berakhir";
  if (p.status === "Selesai") return "Selesai";
  return p.status || "Aktif";
};

const isItemPendingVerify = (a) =>
  a.status !== "ALPA" &&
  (a.verifikasi === "Menunggu Verifikasi" ||
    a.verifikasi === "Menunggu Persetujuan" ||
    a.leaveRequest?.status === "pending" ||
    a.earlyLeaveRequest?.status === "pending");

function SiswaCard({ p, mentorId }) {
  const absensiList = listAbsensi(mentorId, p.id);
  const stats = statistikAbsensi(absensiList);
  const pendingAbsen = absensiList.filter(isItemPendingVerify).length;
  const pendingJurnal = countJurnalMenunggu(mentorId, p.id);
  const statusLabel = statusPenempatan(p);

  return (
    <article className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs transition hover:border-slate-300/90 sm:p-5">
      <div className="space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <AvatarSiswa
              nama={p.siswa.nama}
              foto={p.siswa.foto}
              className="h-10 w-10 rounded-full bg-emerald-50 text-xs font-extrabold text-emerald-700"
            />
            <div className="min-w-0">
              <h3 className="truncate text-sm font-bold text-slate-900">
                {p.siswa.nama}
              </h3>
              <p className="truncate text-xs font-medium text-slate-500">
                {p.siswa.kelas} &bull; NISN {p.siswa.nisn}
              </p>
            </div>
          </div>
          <StatusBadge status={statusLabel} />
        </div>

        <div className="space-y-1 rounded-2xl bg-slate-50/80 p-3 text-xs font-medium text-slate-600">
          <p>
            <span className="text-slate-400">Periode:</span>{" "}
            {formatTanggalPendek(p.mulai)} - {formatTanggalPendek(p.selesai)}
          </p>
          <p className="truncate">
            <span className="text-slate-400">Guru pembimbing:</span>{" "}
            {p.guruNama || "-"}
          </p>
        </div>

        <div className="grid grid-cols-4 gap-2">
          <KotakAbsen value={stats.HADIR} label="Hadir" tone="green" />
          <KotakAbsen value={stats.SAKIT} label="Sakit" tone="amber" />
          <KotakAbsen value={stats.IZIN} label="Izin" tone="blue" />
          <KotakAbsen value={stats.ALPA} label="Alpa" tone="red" />
        </div>
      </div>

      <div className="mt-4 flex flex-col gap-2 border-t border-slate-100 pt-3.5 sm:flex-row sm:flex-wrap sm:items-center">
        <Link
          to={`/mentor/absensi?siswa=${p.id}`}
          className={btnCls(
            "secondary",
            "h-9 w-full sm:w-auto inline-flex items-center justify-center gap-1.5"
          )}
        >
          <span>Lihat & Verifikasi Absensi</span>
          {pendingAbsen > 0 && (
            <Badge tone="amber">{pendingAbsen} perlu cek</Badge>
          )}
        </Link>
        <Link
          to={`/mentor/jurnal?siswa=${p.id}`}
          className={btnCls(
            "primary",
            "h-9 w-full sm:w-auto inline-flex items-center justify-center gap-1.5"
          )}
        >
          <FileText className="h-3.5 w-3.5" />
          <span>Jurnal</span>
          {pendingJurnal > 0 && (
            <span className="rounded-full bg-amber-300 px-1.5 py-0.5 text-[10px] font-bold text-slate-900">
              {pendingJurnal} menunggu
            </span>
          )}
        </Link>
        {p.terkunci && (
          <span className="flex items-center justify-center gap-1 pt-1 text-[11px] font-medium text-slate-400 sm:ml-auto sm:justify-start sm:pt-0">
            <Lock className="h-3 w-3" /> Data terkunci
          </span>
        )}
      </div>
    </article>
  );
}

export default function MentorSiswa() {
  const mentor = getCurrentMentor();
  useMentorLiveSync(mentor?.id);
  const { toastEl, showToast } = useToast();
  const [cari, setCari] = useState("");
  const [submittingBulk, setSubmittingBulk] = useState(false);

  const semua = listPenempatan(mentor.id);
  const q = cari.trim().toLowerCase();
  const daftar = semua.filter(
    (p) =>
      !q ||
      [p.siswa?.nama, p.siswa?.nisn, p.siswa?.kelas, p.guruNama]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q))
  );
  const aktif = daftar.filter((p) => !p.terkunci);
  const riwayat = daftar.filter((p) => p.terkunci);

  const totalPendingAll = aktif.reduce(
    (sum, p) =>
      sum + listAbsensi(mentor.id, p.id).filter(isItemPendingVerify).length,
    0
  );

  const handleBulkVerifyAll = async () => {
    setSubmittingBulk(true);
    try {
      const res = await verifyAllAbsensi(mentor.id, null);
      if (res.ok) {
        showToast(
          res.count > 0
            ? `Berhasil memverifikasi ${res.count} data absensi.`
            : "Semua absensi sudah terverifikasi."
        );
      } else {
        showToast(res.message || "Gagal memverifikasi semua absensi.", "error");
      }
    } finally {
      setSubmittingBulk(false);
    }
  };

  return (
    <MentorLayout
      title="Siswa PKL"
      subtitle="Periksa bukti foto selfie, koordinat GPS, jarak dari lokasi perusahaan, dan verifikasi kehadiran siswa."
      searchValue={cari}
      onSearchChange={setCari}
      toastEl={toastEl}
    >
      <div className="space-y-5">
        <div className="flex items-start gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs sm:p-5">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
            <MapPin className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <h2 className="text-sm font-bold text-slate-900 break-words">
              {mentor.perusahaan?.nama || "Perusahaan Mitra"}
            </h2>
            <p className="mt-0.5 text-xs font-medium text-slate-500 break-words">
              {mentor.perusahaan?.alamat || "-"}
            </p>
          </div>
        </div>

        <section className="space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-sm font-bold text-slate-900 sm:text-base">
              Siswa aktif ({aktif.length})
            </h2>
            {totalPendingAll > 0 && (
              <button
                type="button"
                disabled={submittingBulk}
                onClick={handleBulkVerifyAll}
                className={btnCls(
                  "primary",
                  "h-9 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                )}
              >
                <CheckCheck className="h-4 w-4" />
                <span>
                  {submittingBulk
                    ? "Memverifikasi..."
                    : `Verifikasi Semua (${totalPendingAll})`}
                </span>
              </button>
            )}
          </div>

          {semua.length === 0 ? (
            <Card className="p-4">
              <EmptyState
                icon={Users}
                title="Belum ada siswa aktif"
                desc="Siswa muncul setelah admin menempatkannya di perusahaanmu."
              />
            </Card>
          ) : aktif.length === 0 ? (
            <Card className="p-4">
              <EmptyState
                title="Siswa tidak ditemukan"
                desc="Tidak ada siswa aktif yang cocok dengan kata kunci pencarian."
              />
            </Card>
          ) : (
            <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
              {aktif.map((p) => (
                <SiswaCard key={p.id} p={p} mentorId={mentor.id} />
              ))}
            </div>
          )}
        </section>

        {riwayat.length > 0 && (
          <section className="space-y-3.5">
            <h2 className="text-sm font-bold text-slate-900 sm:text-base">
              Riwayat ({riwayat.length})
            </h2>
            <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
              {riwayat.map((p) => (
                <SiswaCard key={p.id} p={p} mentorId={mentor.id} />
              ))}
            </div>
          </section>
        )}
      </div>
    </MentorLayout>
  );
}