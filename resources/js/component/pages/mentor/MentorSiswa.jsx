import { useState } from "react";
import { Link } from "../../../utils/router";
import { CheckCheck, FileText, Lock, MapPin, Users } from "lucide-react";
import MentorLayout from "../../layout/MentorLayout";
import { Badge, EmptyState, formatTanggalPendek } from "../../mentor/ui";
import useToast from "../../../hooks/useToast";
import { STATUS } from "../../../utils/attendance";
import { getCurrentMentor } from "../../../utils/mentorAuth";
import {
  countJurnalMenunggu,
  listAbsensi,
  listPenempatan,
  statistikAbsensi,
  useMentorLiveSync,
  verifyAllAbsensi,
} from "../../../utils/mentorData";

const statusPenempatan = (p) => {
  if (p.status === "Aktif" && !p.terkunci)
    return { tone: "emerald", label: "Aktif" };
  if (p.status === "Aktif") return { tone: "slate", label: "Periode berakhir" };
  if (p.status === "Selesai") return { tone: "slate", label: "Selesai" };
  return { tone: "rose", label: p.status };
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
  const st = statusPenempatan(p);

  return (
    <article className="bg-white p-4 sm:p-6 rounded-2xl sm:rounded-3xl shadow-xs border border-slate-100 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-2 sm:gap-3">
        <div className="min-w-0">
          <h3 className="text-sm font-bold text-slate-900 break-words">{p.siswa.nama}</h3>
          <p className="text-[11px] text-slate-500">
            {p.siswa.kelas} &bull; NISN {p.siswa.nisn}
          </p>
        </div>
        <Badge tone={st.tone}>{st.label}</Badge>
      </div>

      <div className="text-[11px] text-slate-500 space-y-0.5">
        <p>
          Periode: {formatTanggalPendek(p.mulai)} -{" "}
          {formatTanggalPendek(p.selesai)}
        </p>
        <p className="break-words">Guru pembimbing: {p.guruNama}</p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
        {["HADIR", "SAKIT", "IZIN", "ALPA"].map((k) => (
          <div key={k} className={`rounded-xl py-2 ${STATUS[k].box}`}>
            <p className="text-base font-bold text-slate-800">{stats[k]}</p>
            <p className="text-[9px] font-bold text-slate-500 tracking-wider">
              {k}
            </p>
          </div>
        ))}
      </div>

      <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-2 pt-1">
        <Link
          to={`/mentor/absensi?siswa=${p.id}`}
          className="w-full sm:w-auto px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-50 inline-flex items-center justify-center gap-1.5"
        >
          <span>Lihat & Verifikasi Absensi</span>
          {pendingAbsen > 0 && (
            <span className="bg-amber-400 text-slate-900 rounded-full px-1.5 py-0.5 text-[10px] font-extrabold">
              {pendingAbsen} perlu cek
            </span>
          )}
        </Link>
        <Link
          to={`/mentor/jurnal?siswa=${p.id}`}
          className="w-full sm:w-auto px-3.5 py-2 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5"
        >
          <FileText className="w-3.5 h-3.5" /> Jurnal
          {pendingJurnal > 0 && (
            <span className="bg-yellow-400 text-slate-900 rounded-full px-1.5 text-[10px]">
              {pendingJurnal} menunggu
            </span>
          )}
        </Link>
        {p.terkunci && (
          <span className="text-[11px] text-slate-400 flex items-center justify-center sm:justify-start gap-1 sm:ml-auto pt-1 sm:pt-0">
            <Lock className="w-3 h-3" /> Data terkunci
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
  const daftar = listPenempatan(mentor.id);
  const aktif = daftar.filter((p) => !p.terkunci);
  const riwayat = daftar.filter((p) => p.terkunci);

  const [submittingBulk, setSubmittingBulk] = useState(false);

  const totalPendingAll = aktif.reduce(
    (sum, p) => sum + listAbsensi(mentor.id, p.id).filter(isItemPendingVerify).length,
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
      toastEl={toastEl}
    >
      <section className="bg-white p-4 sm:p-5 rounded-2xl sm:rounded-3xl border border-slate-100 shadow-xs flex items-start gap-3">
        <MapPin className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
        <div className="min-w-0">
          <h2 className="text-sm font-bold text-slate-900 break-words">
            {mentor.perusahaan.nama}
          </h2>
          <p className="text-xs text-slate-500 break-words">{mentor.perusahaan.alamat}</p>
        </div>
      </section>

      <section className="mt-6 sm:mt-7 pt-5 border-t border-slate-200/70 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm sm:text-base font-bold text-slate-900">
            Siswa aktif ({aktif.length})
          </h2>
          {totalPendingAll > 0 && (
            <button
              type="button"
              disabled={submittingBulk}
              onClick={handleBulkVerifyAll}
              className="px-3.5 py-2 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-xs cursor-pointer disabled:opacity-50"
            >
              <CheckCheck className="w-4 h-4" />
              <span>
                {submittingBulk
                  ? "Memverifikasi..."
                  : `Verifikasi Semua (${totalPendingAll})`}
              </span>
            </button>
          )}
        </div>
        {aktif.length === 0 ? (
          <EmptyState
            icon={Users}
            title="Belum ada siswa aktif"
            text="Siswa muncul setelah admin menempatkannya di perusahaanmu."
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {aktif.map((p) => (
              <SiswaCard key={p.id} p={p} mentorId={mentor.id} />
            ))}
          </div>
        )}
      </section>

      {riwayat.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-sm sm:text-base font-bold text-slate-900">
            Riwayat ({riwayat.length})
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {riwayat.map((p) => (
              <SiswaCard key={p.id} p={p} mentorId={mentor.id} />
            ))}
          </div>
        </section>
      )}
    </MentorLayout>
  );
}
