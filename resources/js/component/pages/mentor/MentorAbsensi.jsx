import { useState } from "react";
import { Link, useSearchParams } from "../../../utils/router";
import {
  ArrowLeft,
  CheckCheck,
  CheckCircle2,
  Clock,
  ExternalLink,
  Eye,
  MapPin,
  ShieldAlert,
  ShieldCheck,
  Users,
  XCircle,
} from "lucide-react";
import MentorLayout from "../../layout/MentorLayout";
import AvatarSiswa from "../../ui/AvatarSiswa";
import AuthImage from "../../attendance/AuthImage";
import {
  Badge,
  EmptyState,
  Modal,
  SelectField,
  formatTanggalPendek,
} from "../../mentor/ui";
import useToast from "../../../hooks/useToast";
import { STATUS, formatLongDate } from "../../../utils/attendance";
import { getCurrentMentor } from "../../../utils/mentorAuth";
import {
  decideEarlyLeaveMentor,
  decideLeaveMentor,
  listAbsensi,
  listPenempatan,
  statistikAbsensi,
  useMentorLiveSync,
  verifyAbsensi,
  verifyAllAbsensi,
} from "../../../utils/mentorData";

const googleMapsUrl = (gps) => {
  if (!gps || gps.lat == null || gps.lng == null) return null;
  return `https://www.google.com/maps?q=${gps.lat},${gps.lng}`;
};

const isItemPendingVerify = (a) =>
  a.status !== "ALPA" &&
  (a.verifikasi === "Menunggu Verifikasi" ||
    a.verifikasi === "Menunggu Persetujuan" ||
    a.leaveRequest?.status === "pending" ||
    a.earlyLeaveRequest?.status === "pending");

const FILTER_OPTIONS = [
  { key: "semua", label: "Semua" },
  { key: "pending", label: "Perlu Verifikasi" },
  { key: "verified", label: "Terverifikasi" },
  { key: "rejected", label: "Ditolak" },
];

const fmtDurasiMenit = (menit) => {
  const total = Math.max(0, Math.round(Number(menit) || 0));
  if (!total) return "";
  const jam = Math.floor(total / 60);
  const sisa = total % 60;
  if (jam > 0 && sisa > 0) return `${jam} jam ${sisa} menit`;
  if (jam > 0) return `${jam} jam`;
  return `${sisa} menit`;
};

export default function MentorAbsensi() {
  const mentor = getCurrentMentor();
  useMentorLiveSync(mentor?.id);
  const { toastEl, showToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const daftar = listPenempatan(mentor.id);
  const querySiswa = searchParams.get("siswa") || "";
  const validPlacement = daftar.find((p) => p.id === querySiswa) || null;
  const selectedPid = validPlacement ? validPlacement.id : "";

  const [filterStatus, setFilterStatus] = useState("semua");
  const [fotoModal, setFotoModal] = useState(null);
  const [notes, setNotes] = useState({});
  const [submittingKey, setSubmittingKey] = useState(null);

  const handleSelectSiswa = (val) => {
    if (typeof setSearchParams === "function") {
      setSearchParams(val ? { siswa: val } : {});
    } else {
      const url = val
        ? `/mentor/absensi?siswa=${encodeURIComponent(val)}`
        : "/mentor/absensi";
      window.history.replaceState({}, "", url);
    }
  };

  const targetPlacements = validPlacement
    ? [validPlacement]
    : daftar.filter((p) => !p.terkunci);

  const placementMap = new Map(daftar.map((p) => [p.id, p]));

  const allRecords = targetPlacements
    .flatMap((p) =>
      listAbsensi(mentor.id, p.id).map((item) => ({
        ...item,
        penempatan: placementMap.get(p.id) || p,
      }))
    )
    .sort((a, b) => String(b.tanggal).localeCompare(String(a.tanggal)));

  const stats = statistikAbsensi(allRecords);
  const pendingRecords = allRecords.filter(isItemPendingVerify);

  const filteredRecords = allRecords.filter((a) => {
    const isVerified =
      a.verifikasi === "Terverifikasi" || a.verifikasi === "Disetujui Mentor";
    const isRejected = a.verifikasi === "Ditolak Mentor";
    if (filterStatus === "pending") return isItemPendingVerify(a);
    if (filterStatus === "verified") return isVerified;
    if (filterStatus === "rejected") return isRejected;
    return true;
  });

  const handleBulkVerify = async () => {
    const key = selectedPid ? `bulk-${selectedPid}` : "bulk-all";
    setSubmittingKey(key);
    try {
      const res = await verifyAllAbsensi(mentor.id, selectedPid || null);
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
      setSubmittingKey(null);
    }
  };

  const handleVerifyAttendance = async (a, decision) => {
    const key = `att-${a.id}`;
    setSubmittingKey(key);
    try {
      const res = await verifyAbsensi(mentor.id, {
        attendanceId: a.id,
        decision,
        note: notes[key] ?? "",
      });
      if (res.ok) {
        showToast(
          decision === "validated"
            ? "Bukti absensi berhasil diverifikasi."
            : "Bukti absensi ditandai ditolak."
        );
      } else {
        showToast(res.message || "Gagal memverifikasi absensi.", "error");
      }
    } finally {
      setSubmittingKey(null);
    }
  };

  const handleDecideLeave = async (a, decision) => {
    const lv = a.leaveRequest;
    if (!lv?.id) return;
    const key = `lv-${lv.id}`;
    setSubmittingKey(key);
    try {
      const res = await decideLeaveMentor(mentor.id, {
        leaveId: lv.id,
        decision,
        reason: notes[key] ?? "",
      });
      if (res.ok) {
        showToast(
          decision === "approved"
            ? "Pengajuan sakit/izin disetujui."
            : "Pengajuan sakit/izin ditolak."
        );
      } else {
        showToast(res.message || "Gagal memproses pengajuan izin.", "error");
      }
    } finally {
      setSubmittingKey(null);
    }
  };

  const handleDecideEarlyLeave = async (a, decision) => {
    const el = a.earlyLeaveRequest;
    if (!el?.id) return;
    const key = `el-${el.id}`;
    setSubmittingKey(key);
    try {
      const res = await decideEarlyLeaveMentor(mentor.id, {
        earlyLeaveId: el.id,
        decision,
        reason: notes[key] ?? "",
      });
      if (res.ok) {
        showToast(
          decision === "approved"
            ? "Pengajuan pulang cepat disetujui."
            : "Pengajuan pulang cepat ditolak."
        );
      } else {
        showToast(res.message || "Gagal memproses pulang cepat.", "error");
      }
    } finally {
      setSubmittingKey(null);
    }
  };

  const bulkKey = selectedPid ? `bulk-${selectedPid}` : "bulk-all";
  const isLockedSelected = validPlacement?.terkunci ?? false;

  return (
    <MentorLayout
      title={
        validPlacement
          ? `Absensi — ${validPlacement.siswa.nama}`
          : "Bukti & Verifikasi Absensi"
      }
      subtitle="Periksa bukti foto selfie, koordinat GPS, jarak dari lokasi perusahaan, dan verifikasi kehadiran siswa."
      toastEl={toastEl}
    >
      {/* Bar Navigasi Atas & Pemilih Siswa */}
      <section className="bg-white p-4 sm:p-5 rounded-2xl sm:rounded-3xl border border-slate-100 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <Link
            to="/mentor"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-emerald-800 w-fit"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Kembali ke Daftar Siswa</span>
          </Link>

          <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 sm:w-auto w-full">
            <div className="w-full sm:w-64">
              <SelectField
                id="pilih-siswa-absensi"
                value={selectedPid}
                onChange={handleSelectSiswa}
                options={[
                  { value: "", label: "Semua Siswa Aktif" },
                  ...daftar.map((p) => ({
                    value: p.id,
                    label: `${p.siswa.nama}${p.terkunci ? " (Selesai)" : ""}`,
                  })),
                ]}
              />
            </div>

            {pendingRecords.length > 0 && !isLockedSelected && (
              <button
                type="button"
                disabled={submittingKey === bulkKey}
                onClick={handleBulkVerify}
                className="w-full sm:w-auto px-4 py-2 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 shadow-xs cursor-pointer disabled:opacity-50 shrink-0"
              >
                <CheckCheck className="w-4 h-4" />
                <span>
                  {submittingKey === bulkKey
                    ? "Memverifikasi..."
                    : `Verifikasi Semua (${pendingRecords.length})`}
                </span>
              </button>
            )}
          </div>
        </div>

        {/* Info Siswa & Ringkasan Statistik */}
        <div className="pt-3 border-t border-slate-100 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          {validPlacement ? (
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-sm sm:text-base font-bold text-slate-900">
                  {validPlacement.siswa.nama}
                </h2>
                <Badge tone={validPlacement.terkunci ? "slate" : "emerald"}>
                  {validPlacement.terkunci ? "Selesai" : "Aktif"}
                </Badge>
              </div>
              <p className="text-xs text-slate-500">
                {validPlacement.siswa.kelas} &bull; NISN {validPlacement.siswa.nisn} &bull; Periode{" "}
                {formatTanggalPendek(validPlacement.mulai)} –{" "}
                {formatTanggalPendek(validPlacement.selesai)}
              </p>
              <p className="text-[11px] text-slate-500">
                Guru pembimbing: {validPlacement.guruNama}
              </p>
            </div>
          ) : (
            <div className="space-y-1">
              <h2 className="text-sm sm:text-base font-bold text-slate-900">
                Rekap Seluruh Siswa Aktif ({targetPlacements.length} siswa)
              </h2>
              <p className="text-xs text-slate-500">
                Menampilkan riwayat kehadiran dan pengajuan izin seluruh siswa aktif di{" "}
                {mentor.perusahaan.nama}.
              </p>
            </div>
          )}

          <div className="grid grid-cols-4 gap-2 text-center lg:w-80 shrink-0">
            {["HADIR", "SAKIT", "IZIN", "ALPA"].map((k) => (
              <div key={k} className={`rounded-xl py-2 px-2 ${STATUS[k].box}`}>
                <p className="text-base font-bold text-slate-800">{stats[k]}</p>
                <p className="text-[9px] font-bold text-slate-500 tracking-wider">
                  {k}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Tab Filter Status */}
      <section className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {FILTER_OPTIONS.map((f) => {
            const active = filterStatus === f.key;
            const countBadge =
              f.key === "pending"
                ? pendingRecords.length
                : f.key === "semua"
                  ? allRecords.length
                  : null;
            return (
              <button
                key={f.key}
                type="button"
                onClick={() => setFilterStatus(f.key)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer inline-flex items-center gap-1.5 ${
                  active
                    ? "bg-emerald-800 text-white shadow-xs"
                    : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-50"
                }`}
              >
                <span>{f.label}</span>
                {countBadge !== null && (
                  <span
                    className={`px-1.5 py-0.5 rounded-full text-[10px] ${
                      active
                        ? "bg-white/20 text-white"
                        : f.key === "pending" && countBadge > 0
                          ? "bg-amber-400 text-slate-900"
                          : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {countBadge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <p className="text-[11px] text-slate-500">
          Menampilkan <strong>{filteredRecords.length}</strong> dari {allRecords.length} catatan
        </p>
      </section>

      {/* Daftar Riwayat Absensi (Ringkas & Full Width) */}
      {filteredRecords.length === 0 ? (
        <EmptyState
          icon={Users}
          title="Tidak ada data absensi"
          text={
            filterStatus === "semua"
              ? "Belum ada catatan kehadiran atau pengajuan izin untuk siswa ini."
              : "Tidak ada catatan absensi yang cocok dengan filter status ini."
          }
        />
      ) : (
        <section className="space-y-3">
          {filteredRecords.map((a) => {
            const inMapUrl = googleMapsUrl(a.checkInGps);
            const outMapUrl = googleMapsUrl(a.checkOutGps);
            const inDist = a.checkInGps?.distanceMeters;
            const outDist = a.checkOutGps?.distanceMeters;
            const isVerified =
              a.verifikasi === "Terverifikasi" || a.verifikasi === "Disetujui Mentor";
            const isRejected = a.verifikasi === "Ditolak Mentor";
            const attNoteKey = `att-${a.id}`;
            const lvNoteKey = a.leaveRequest ? `lv-${a.leaveRequest.id}` : "";
            const elNoteKey = a.earlyLeaveRequest ? `el-${a.earlyLeaveRequest.id}` : "";
            const lockedRow = a.penempatan?.terkunci ?? false;

            return (
              <article
                key={`${a.penempatanId}-${a.tanggal}-${a.id ?? a.leaveRequest?.id ?? "row"}`}
                className="bg-white border border-slate-100 rounded-2xl p-4 sm:p-5 shadow-xs space-y-3"
              >
                {/* Header Kartu */}
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="space-y-0.5">
                    {!validPlacement && a.penempatan?.siswa && (
                      <div className="flex items-center gap-2">
                        <AvatarSiswa nama={a.penempatan.siswa.nama} foto={a.penempatan.siswa.foto} className="h-7 w-7 rounded-full bg-emerald-50 text-[10px] font-bold text-emerald-800" />
                        <p className="text-xs font-bold text-emerald-800">
                          {a.penempatan.siswa.nama}{" "}
                          <span className="font-normal text-slate-400">
                            ({a.penempatan.siswa.kelas})
                          </span>
                        </p>
                      </div>
                    )}
                    <h3 className="text-sm font-bold text-slate-900">
                      {formatLongDate(a.tanggal)}
                    </h3>
                    {a.status !== "ALPA" && (
                      <p className="text-xs text-slate-600 flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-slate-400" />
                        <span>
                          Masuk: <strong>{a.hasCheckIn === false || a.time === "-" ? "Tidak absen masuk" : `${a.time} WIB`}</strong>
                          {a.checkInStatus === "late" && (
                            <span className="ml-1.5 text-amber-700 font-bold">
                              ({a.lateMinutes > 0 ? `Terlambat ${fmtDurasiMenit(a.lateMinutes)}` : "Terlambat"})
                            </span>
                          )}
                          {a.checkOutTime && (
                            <>
                              {" "}• Pulang: <strong>{a.checkOutTime} WIB</strong>
                          {a.checkoutStatus === "late_attend" && (
                            <span className="ml-1.5 text-amber-700 font-bold">
                              ({a.checkoutLateMinutes > 0 ? `Pulang Telat ${fmtDurasiMenit(a.checkoutLateMinutes)}` : "Pulang Telat"})
                            </span>
                          )}
                            </>
                          )}
                        </span>
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold whitespace-nowrap ${STATUS[a.status].badge}`}
                    >
                      {a.status}
                    </span>
                    {a.status !== "ALPA" && (
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold whitespace-nowrap ${
                          isVerified
                            ? "bg-emerald-100 text-emerald-800"
                            : isRejected
                              ? "bg-rose-100 text-rose-800"
                              : "bg-amber-100 text-amber-800"
                        }`}
                      >
                        {isVerified ? (
                          <ShieldCheck className="w-3 h-3" />
                        ) : (
                          <ShieldAlert className="w-3 h-3" />
                        )}
                        {a.verifikasi}
                      </span>
                    )}
                  </div>
                </div>

                {/* Strip Ringkas GPS & Tombol Lihat Bukti */}
                {a.status !== "ALPA" && (
                  <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-3 flex flex-col md:flex-row md:items-center justify-between gap-3">
                    {/* Info GPS & Radius */}
                    <div className="space-y-1.5 text-xs min-w-0">
                      {a.checkInGps ? (
                        <>
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                            <span className="font-semibold text-slate-700">GPS Masuk:</span>
                            <span className="font-mono text-[11px] text-slate-600">
                              {a.checkInGps.lat}, {a.checkInGps.lng}
                            </span>
                            {inDist != null && (
                              <span
                                className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                  inDist <= 100
                                    ? "bg-emerald-100 text-emerald-800"
                                    : "bg-rose-100 text-rose-800"
                                }`}
                              >
                                {inDist <= 100
                                  ? `Dalam radius (${inDist} m)`
                                  : `Di luar radius (${inDist} m)`}
                              </span>
                            )}
                            {inMapUrl && (
                              <a
                                href={inMapUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-emerald-700 hover:text-emerald-800 font-bold text-[11px]"
                              >
                                <MapPin className="w-3 h-3" />
                                <span>Maps Masuk</span>
                                <ExternalLink className="w-3 h-3" />
                              </a>
                            )}
                          </div>

                          {a.checkOutGps && (
                            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 pt-1 border-t border-slate-200/70">
                              <span className="font-semibold text-slate-700">GPS Pulang:</span>
                              <span className="font-mono text-[11px] text-slate-600">
                                {a.checkOutGps.lat}, {a.checkOutGps.lng}
                              </span>
                              {outDist != null && (
                                <span className="text-[10px] font-semibold text-slate-500">
                                  ({outDist} m)
                                </span>
                              )}
                              {outMapUrl && (
                                <a
                                  href={outMapUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 text-emerald-700 hover:text-emerald-800 font-bold text-[11px]"
                                >
                                  <MapPin className="w-3 h-3" />
                                  <span>Maps Pulang</span>
                                  <ExternalLink className="w-3 h-3" />
                                </a>
                              )}
                            </div>
                          )}
                        </>
                      ) : (
                        <p className="text-[11px] text-slate-500">
                          Pengajuan {a.status.toLowerCase()} (tanpa titik koordinat GPS).
                        </p>
                      )}
                    </div>

                    {/* Tombol Ringkas Lihat Bukti */}
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {a.photo || a.checkOutPhoto ? (
                    <button
                      type="button"
                      onClick={() =>
                        setFotoModal({
                          title: `Bukti Kehadiran - ${a.penempatan?.siswa?.nama || ""}`,
                          src: a.photo,
                          inTime: a.time,
                          checkOutSrc: a.checkOutPhoto,
                          outTime: a.checkOutTime,
                          isHadir: a.status === "HADIR",
                        })
                      }
                      className="px-3 py-1.5 rounded-xl bg-white border border-slate-200 hover:border-emerald-400 hover:text-emerald-800 text-xs font-bold text-slate-700 inline-flex items-center gap-1.5 shadow-2xs transition cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5 text-emerald-700" />
                      <span>Lihat Bukti</span>
                    </button>
                  ) : (
                    <span className="text-[11px] text-slate-400 italic">
                      Tidak ada foto bukti
                    </span>
                  )}
                </div>
                  </div>
                )}

                {/* Keterangan / Catatan */}
                {a.note && (
                  <div className="bg-slate-50 border border-slate-200/80 rounded-xl px-3 py-2 text-xs text-slate-700">
                    <span className="font-bold text-slate-800">Keterangan: </span>
                    {a.note}
                  </div>
                )}

                {/* Panel Keputusan Sakit / Izin */}
                {a.leaveRequest && a.leaveRequest.status === "pending" && !lockedRow && (
                  <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 space-y-2">
                    <p className="text-xs font-bold text-amber-900">
                      Pengajuan {a.status} Menunggu Keputusan Mentor
                    </p>
                    <input
                      type="text"
                      value={notes[lvNoteKey] ?? ""}
                      onChange={(e) => setNotes({ ...notes, [lvNoteKey]: e.target.value })}
                      placeholder="Catatan keputusan mentor (opsional)"
                      className="w-full px-3 py-1.5 bg-white border border-amber-300 rounded-xl text-xs outline-none focus:border-emerald-600"
                    />
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={submittingKey === lvNoteKey}
                        onClick={() => handleDecideLeave(a, "approved")}
                        className="px-3 py-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" /> Setujui {a.status}
                      </button>
                      <button
                        type="button"
                        disabled={submittingKey === lvNoteKey}
                        onClick={() => handleDecideLeave(a, "rejected")}
                        className="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                      >
                        <XCircle className="w-3.5 h-3.5" /> Tolak {a.status}
                      </button>
                    </div>
                  </div>
                )}

                {/* Panel Keputusan Pulang Cepat */}
                {a.earlyLeaveRequest && a.earlyLeaveRequest.status === "pending" && !lockedRow && (
                  <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 space-y-2">
                    <p className="text-xs font-bold text-amber-900">
                      Pengajuan Pulang Cepat (Pukul {a.earlyLeaveRequest.requestedTime} WIB)
                    </p>
                    <p className="text-xs text-amber-800">
                      Alasan: {a.earlyLeaveRequest.reason}
                    </p>
                    <input
                      type="text"
                      value={notes[elNoteKey] ?? ""}
                      onChange={(e) => setNotes({ ...notes, [elNoteKey]: e.target.value })}
                      placeholder="Catatan keputusan pulang cepat (opsional)"
                      className="w-full px-3 py-1.5 bg-white border border-amber-300 rounded-xl text-xs outline-none focus:border-emerald-600"
                    />
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={submittingKey === elNoteKey}
                        onClick={() => handleDecideEarlyLeave(a, "approved")}
                        className="px-3 py-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" /> Setujui Pulang Cepat
                      </button>
                      <button
                        type="button"
                        disabled={submittingKey === elNoteKey}
                        onClick={() => handleDecideEarlyLeave(a, "rejected")}
                        className="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                      >
                        <XCircle className="w-3.5 h-3.5" /> Tolak
                      </button>
                    </div>
                  </div>
                )}

                {/* Panel Verifikasi Kehadiran Harian */}
                {a.id && a.status === "HADIR" && !lockedRow && (
                  <div className="pt-2.5 border-t border-slate-100 flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      value={notes[attNoteKey] ?? ""}
                      onChange={(e) => setNotes({ ...notes, [attNoteKey]: e.target.value })}
                      placeholder="Catatan mentor (opsional saat setujui, isi alasan jika ditolak)"
                      className="flex-1 px-3.5 py-1.5 bg-white border border-slate-300 rounded-xl text-xs outline-none focus:border-emerald-600"
                    />
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        disabled={submittingKey === attNoteKey}
                        onClick={() => handleVerifyAttendance(a, "validated")}
                        className="px-3.5 py-1.5 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>{isVerified ? "Verifikasi Ulang" : "Verifikasi Sah"}</span>
                      </button>
                      <button
                        type="button"
                        disabled={submittingKey === attNoteKey}
                        onClick={() => handleVerifyAttendance(a, "rejected")}
                        className="px-3.5 py-1.5 rounded-xl border border-rose-300 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        <span>Tolak</span>
                      </button>
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </section>
      )}

      {fotoModal && (
    <Modal title={fotoModal.title} onClose={() => setFotoModal(null)}>
      <div className={fotoModal.checkOutSrc ? "grid grid-cols-1 sm:grid-cols-2 gap-3" : ""}>
        {fotoModal.src && (
          <div className="rounded-2xl overflow-hidden border border-slate-200 bg-slate-950 aspect-[4/3] relative">
            <AuthImage
              src={fotoModal.src}
              alt="Selfie Masuk"
              className="w-full h-full object-cover"
            />
            <span className="absolute bottom-2 left-2 rounded-lg bg-slate-900/80 px-2.5 py-1 text-[10px] font-semibold text-white">
              {fotoModal.isHadir ? `Masuk • ${fotoModal.inTime || "-"} WIB` : "Lampiran Bukti"}
            </span>
          </div>
        )}
        {fotoModal.checkOutSrc && (
          <div className="rounded-2xl overflow-hidden border border-slate-200 bg-slate-950 aspect-[4/3] relative">
            <AuthImage
              src={fotoModal.checkOutSrc}
              alt="Selfie Pulang"
              className="w-full h-full object-cover"
            />
            <span className="absolute bottom-2 left-2 rounded-lg bg-emerald-950/85 px-2.5 py-1 text-[10px] font-semibold text-emerald-100">
              Pulang • {fotoModal.outTime || "-"} WIB
            </span>
          </div>
        )}
      </div>
    </Modal>
  )}
    </MentorLayout>
  );
}
