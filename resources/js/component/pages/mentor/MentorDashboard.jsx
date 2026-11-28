import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowUpRight,
  ChevronRight,
  Clock,
  FileCheck2,
  FileText,
  TrendingUp,
  UserCheck,
  Users,
} from "lucide-react";
import MentorLayout from "../../layout/MentorLayout";
import { Link } from "../../../utils/router";
import { getCurrentMentor } from "../../../utils/mentorAuth";
import {
  fetchApiLaravel,
  listAbsensi,
  listJurnal,
  listPenempatan,
  pullJurnalAbsensiMentorDariApi,
  todayISO,
  useMentorLiveSync,
} from "../../../utils/mentorData";

const sapaanWaktu = () => {
  const jam = new Date().getHours();
  if (jam < 11) return "Selamat pagi";
  if (jam < 15) return "Selamat siang";
  if (jam < 18) return "Selamat sore";
  return "Selamat malam";
};

const inisial = (nama) =>
  String(nama || "")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((k) => k[0])
    .join("")
    .toUpperCase() || "MT";

const formatTanggalPendek = (tgl) => {
  if (!tgl) return "27 Nov 2026";
  const d = new Date(tgl);
  if (Number.isNaN(d.getTime())) return String(tgl);
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(d);
};

export default function MentorDashboard() {
  const mentor = getCurrentMentor();
  const syncTick = useMentorLiveSync(mentor?.id);
  const [tick, setTick] = useState(0);
  const [apiStats, setApiStats] = useState(null);
  const [cari, setCari] = useState("");

  useEffect(() => {
    let aktif = true;
    (async () => {
      await pullJurnalAbsensiMentorDariApi(mentor?.id);
      const res = await fetchApiLaravel("/api/mentor/dashboard");
      if (aktif && res.ok && res.data) setApiStats(res.data.data || res.data);
      if (aktif) setTick((t) => t + 1);
    })();
    return () => {
      aktif = false;
    };
  }, [mentor?.id]);

  const penempatan = useMemo(
    () => (mentor ? listPenempatan(mentor.id) : []),
    [mentor?.id, tick, syncTick]
  );
  const jurnal = useMemo(
    () => (mentor ? listJurnal(mentor.id) : []),
    [mentor?.id, tick, syncTick]
  );
  const absensi = useMemo(
    () => (mentor ? listAbsensi(mentor.id) : []),
    [mentor?.id, tick, syncTick]
  );

  const siswaAktifList = useMemo(
    () => penempatan.filter((p) => !p.terkunci),
    [penempatan]
  );
  const jurnalMenungguList = useMemo(
    () =>
      jurnal.filter(
        (j) => (j.status || "Menunggu") === "Menunggu" && !j.penempatan?.terkunci
      ),
    [jurnal]
  );
  const jurnalDisetujuiList = useMemo(
    () => jurnal.filter((j) => j.status === "Disetujui"),
    [jurnal]
  );

  const hariIni = todayISO();
  const hadirHariIniCount = useMemo(
    () =>
      absensi.filter((a) => {
        const tgl = String(a.tanggal || a.date || a.attendance_date || "").slice(0, 10);
        if (tgl !== hariIni) return false;
        const st = String(a.status || a.status_label || "").toLowerCase();
        return (
          st.includes("hadir") ||
          st.includes("terlambat") ||
          st.includes("telat") ||
          st.includes("tepat")
        );
      }).length,
    [absensi, hariIni]
  );

  const totalSiswa = Number(
    apiStats?.total_students ?? apiStats?.totalStudents ?? siswaAktifList.length
  );
  const hadirHariIni = Number(
    apiStats?.present_today ?? apiStats?.presentToday ?? hadirHariIniCount
  );
  const pendingJurnal = Number(
    apiStats?.pending_journals ??
      apiStats?.pendingJournals ??
      jurnalMenungguList.length
  );
  const totalDisetujui = Number(
    apiStats?.total_projects ??
      apiStats?.totalProjects ??
      jurnalDisetujuiList.length
  );

  const terlambatCount = useMemo(
    () =>
      absensi.filter((a) =>
        String(a.status || "").toLowerCase().includes("terlambat")
      ).length,
    [absensi]
  );
  const alpaCount = useMemo(
    () =>
      absensi.filter((a) => {
        const s = String(a.status || "").toLowerCase();
        return s.includes("alpa") || s.includes("alpha");
      }).length,
    [absensi]
  );

  const tanggalHariIni = useMemo(
    () =>
      new Intl.DateTimeFormat("id-ID", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
      }).format(new Date()),
    []
  );

  const namaPerusahaan =
    typeof mentor?.perusahaan === "string"
      ? mentor.perusahaan
      : mentor?.perusahaan?.nama || "PT Netviro";

  const jurnalTampil = useMemo(() => {
    const q = cari.trim().toLowerCase();
    const base = jurnalMenungguList.length > 0 ? jurnalMenungguList : jurnal;
    const filtered = !q
      ? base
      : base.filter((j) => {
          const nama = String(j.penempatan?.siswa?.nama || "").toLowerCase();
          const uraian = String(j.uraian || j.namaProject || "").toLowerCase();
          return nama.includes(q) || uraian.includes(q);
        });
    return filtered.slice(0, 2);
  }, [jurnalMenungguList, jurnal, cari]);

  const siswaPerhatian = useMemo(() => {
    const q = cari.trim().toLowerCase();
    const mapped = siswaAktifList.map((p) => {
      const menunggu = jurnalMenungguList.filter(
        (j) =>
          (p.id && String(j.penempatanId || j.penempatan_id) === String(p.id)) ||
          (p.siswa?.id &&
            String(j.penempatan?.siswa?.id || j.siswa_id) === String(p.siswa.id))
      ).length;
      return { ...p, menungguJurnal: menunggu };
    });

    const filtered = !q
      ? mapped
      : mapped.filter((p) => {
          const nama = String(p.siswa?.nama || "").toLowerCase();
          const kelas = String(p.siswa?.kelas || "").toLowerCase();
          return nama.includes(q) || kelas.includes(q);
        });

    return filtered
      .sort((a, b) => b.menungguJurnal - a.menungguJurnal)
      .slice(0, 3);
  }, [siswaAktifList, jurnalMenungguList, cari]);

  const persenProgres =
    totalSiswa > 0
      ? Math.min(100, Math.round((hadirHariIni / totalSiswa) * 100))
      : 0;
  const radius = 24;
  const keliling = 2 * Math.PI * radius;
  const offset = keliling - (persenProgres / 100) * keliling;

  return (
    <MentorLayout
      title="Dashboard"
      subtitle={`${tanggalHariIni} · Ringkasan siswa bimbingan dan validasi jurnal PKL`}
      searchValue={cari}
      onSearchChange={setCari}
    >
      <div className="space-y-4 sm:space-y-5">
        {mentor?.mustChange && (
          <div className="flex flex-col justify-between gap-3 rounded-2xl border border-amber-200/80 bg-[#fef8eb] px-4 py-3.5 sm:flex-row sm:items-center sm:px-5">
            <div className="flex items-start gap-2.5 text-xs text-amber-950 sm:items-center">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 sm:mt-0" />
              <p className="leading-relaxed">
                <span className="font-bold">Password sementara masih aktif.</span>{" "}
                Demi keamanan akun, segera ganti password Anda melalui menu
                Profil atau tombol di samping.
              </p>
            </div>
            <Link
              to="/mentor/profil"
              className="w-fit shrink-0 rounded-xl bg-amber-500 px-4 py-2 text-xs font-bold text-white shadow-2xs transition hover:bg-amber-600"
            >
              Ganti Password
            </Link>
          </div>
        )}

        {/* Hero Card: Putih bersih persis seperti dashboard Gojo */}
        <section className="flex flex-col justify-between gap-4 rounded-3xl border border-slate-200/70 bg-white p-5 shadow-2xs sm:flex-row sm:items-center sm:p-6">
          <div className="space-y-1.5">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-[11px] font-semibold text-[#065f46]">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" />
              Mentor Industri · {namaPerusahaan}
            </span>
            <h2 className="pt-1 text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">
              {sapaanWaktu()}, {mentor?.nama || "Bpk. Ahmad Fauzi, S.T."}
            </h2>
            <p className="text-xs text-slate-500 sm:text-[13px]">
              Ada{" "}
              <span className="font-bold text-rose-500">
                {pendingJurnal} jurnal baru
              </span>{" "}
              dari siswa bimbingan yang menunggu validasi Anda.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <Link
              to="/mentor/jurnal"
              className="inline-flex items-center gap-2 rounded-xl bg-[#065f46] px-4 py-2.5 text-xs font-semibold text-white shadow-2xs transition hover:bg-[#044e3a]"
            >
              <FileText className="h-4 w-4" />
              Validasi jurnal
            </Link>
            <Link
              to="/mentor"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200/80 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 shadow-2xs transition hover:bg-slate-50"
            >
              <Users className="h-4 w-4 text-slate-500" />
              Siswa Bimbingan
            </Link>
          </div>
        </section>

        {/* 4 Kartu Statistik: Semua bg-white bersih tanpa latar hijau */}
        <section className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4 sm:gap-4">
          <Link
            to="/mentor"
            className="group relative rounded-3xl border border-slate-200/70 bg-white p-5 shadow-2xs transition hover:border-slate-300"
          >
            <div className="flex items-center justify-between">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                <Users className="h-4 w-4" />
              </span>
              <ArrowUpRight className="h-4 w-4 text-slate-400 transition group-hover:text-slate-600" />
            </div>
            <p className="mt-4 text-2xl font-extrabold text-slate-900 sm:text-3xl">
              {totalSiswa}
            </p>
            <p className="mt-1 text-xs font-bold text-slate-800">Siswa aktif</p>
            <p className="mt-0.5 text-[11px] font-medium text-slate-500">
              dari {Math.max(totalSiswa, penempatan.length)} siswa bimbingan
            </p>
          </Link>

          <Link
            to="/mentor/jurnal"
            className="group relative rounded-3xl border border-slate-200/70 bg-white p-5 shadow-2xs transition hover:border-slate-300"
          >
            <div className="flex items-center justify-between">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-rose-50 text-rose-500">
                <FileText className="h-4 w-4" />
              </span>
              <ArrowUpRight className="h-4 w-4 text-slate-400 transition group-hover:text-slate-600" />
            </div>
            <p className="mt-4 text-2xl font-extrabold text-slate-900 sm:text-3xl">
              {pendingJurnal}
            </p>
            <p className="mt-1 text-xs font-bold text-slate-800">Jurnal baru</p>
            <p className="mt-0.5 text-[11px] font-medium text-slate-500">perlu divalidasi</p>
          </Link>

          <Link
            to="/mentor"
            className="group relative rounded-3xl border border-slate-200/70 bg-white p-5 shadow-2xs transition hover:border-slate-300"
          >
            <div className="flex items-center justify-between">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-500">
                <Clock className="h-4 w-4" />
              </span>
              <ArrowUpRight className="h-4 w-4 text-slate-400 transition group-hover:text-slate-600" />
            </div>
            <p className="mt-4 text-2xl font-extrabold text-slate-900 sm:text-3xl">
              {hadirHariIni}
            </p>
            <p className="mt-1 text-xs font-bold text-slate-800">
              Hadir hari ini
            </p>
            <p className="mt-0.5 text-[11px] font-medium text-slate-500">
              dari {siswaAktifList.length} siswa aktif
            </p>
          </Link>

          <Link
            to="/mentor/jurnal"
            className="group relative rounded-3xl border border-slate-200/70 bg-white p-5 shadow-2xs transition hover:border-slate-300"
          >
            <div className="flex items-center justify-between">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-50 text-sky-500">
                <FileCheck2 className="h-4 w-4" />
              </span>
              <ArrowUpRight className="h-4 w-4 text-slate-400 transition group-hover:text-slate-600" />
            </div>
            <p className="mt-4 text-2xl font-extrabold text-slate-900 sm:text-3xl">
              {totalDisetujui}
            </p>
            <p className="mt-1 text-xs font-bold text-slate-800">
              Jurnal disetujui
            </p>
            <p className="mt-0.5 text-[11px] font-medium text-slate-500">sudah diverifikasi</p>
          </Link>
        </section>

        {/* 2 Kolom Tengah: Perlu Tindakan & Siswa Perlu Perhatian */}
        <section className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
          <div className="rounded-3xl border border-slate-200/70 bg-white p-5 shadow-2xs sm:p-6">
            <div className="mb-4 flex items-start justify-between gap-2">
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-500">
                  <AlertTriangle className="h-4 w-4" />
                </span>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Perlu tindakan
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    Jurnal siswa yang membutuhkan validasi Anda
                  </p>
                </div>
              </div>
              <Link
                to="/mentor/jurnal"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#065f46] hover:underline shrink-0"
              >
                Lihat semua
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {jurnalTampil.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/50 p-6 text-center text-xs text-slate-500">
                Semua jurnal siswa sudah divalidasi.
              </div>
            ) : (
              <div className="space-y-3">
                {jurnalTampil.map((j, idx) => {
                  const namaSiswa = j.penempatan?.siswa?.nama || "Siswa PKL";
                  const jenis = j.namaProject ? "PROJECT" : "HARIAN";
                  return (
                    <div
                      key={j.id || idx}
                      className="rounded-2xl border border-slate-200/70 bg-white p-4"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex min-w-0 items-center gap-2.5">
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-amber-50 text-xs font-bold text-amber-700">
                            {inisial(namaSiswa)}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-xs font-bold text-slate-900">
                              {namaSiswa}
                            </p>
                            <p className="text-[11px] text-slate-400">
                              {formatTanggalPendek(j.tanggal)} ·{" "}
                              {j.namaProject || "Jurnal harian"}
                            </p>
                          </div>
                        </div>
                        <span className="shrink-0 rounded-full bg-amber-50 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-amber-700">
                          {jenis}
                        </span>
                      </div>

                      <p className="mt-3 line-clamp-2 text-xs leading-relaxed text-slate-600">
                        {j.uraian || j.pelaksanaan || "Entri kegiatan PKL."}
                      </p>

                      <div className="mt-3.5 flex items-center justify-end gap-2">
                        <Link
                          to="/mentor"
                          className="rounded-xl border border-slate-200/80 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                        >
                          Lihat profil siswa
                        </Link>
                        <Link
                          to="/mentor/jurnal"
                          className="rounded-xl bg-[#065f46] px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-[#044e3a]"
                        >
                          Tinjau
                        </Link>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="rounded-3xl border border-slate-200/70 bg-white p-5 shadow-2xs sm:p-6">
            <div className="mb-4 flex items-start justify-between gap-2">
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                  <UserCheck className="h-4 w-4" />
                </span>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Siswa perlu perhatian
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    Kehadiran dan jurnal yang perlu dicek
                  </p>
                </div>
              </div>
              <Link
                to="/mentor"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#065f46] hover:underline shrink-0"
              >
                Semua siswa
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {siswaPerhatian.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/50 p-6 text-center text-xs text-slate-500">
                Belum ada data siswa bimbingan.
              </div>
            ) : (
              <div className="space-y-2.5">
                {siswaPerhatian.map((p, idx) => {
                  const namaSiswa = p.siswa?.nama || "Siswa Bimbingan";
                  const subInfo = `${p.siswa?.kelas || "XII RPL"} • ${namaPerusahaan}`;
                  return (
                    <Link
                      key={p.id || idx}
                      to="/mentor"
                      className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200/70 bg-white px-3.5 py-3 transition hover:border-slate-300"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-100 text-xs font-bold text-slate-700">
                          {inisial(namaSiswa)}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-xs font-bold text-slate-900">
                            {namaSiswa}
                          </p>
                          <p className="truncate text-[10px] font-medium uppercase tracking-wide text-slate-400">
                            {subInfo}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <span
                          className={
                            "rounded-full px-2.5 py-1 text-[11px] font-semibold " +
                            (p.menungguJurnal > 0
                              ? "bg-amber-50 text-amber-700"
                              : "bg-emerald-50 text-[#065f46]")
                          }
                        >
                          {p.menungguJurnal > 0
                            ? `${p.menungguJurnal} jurnal belum diverifikasi`
                            : "Terpantau baik"}
                        </span>
                        <ChevronRight className="h-4 w-4 text-slate-300" />
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}

            <p className="mt-4 text-[11px] text-slate-400">
              {siswaPerhatian.length} siswa ditampilkan dari{" "}
              {siswaAktifList.length} siswa aktif
            </p>
          </div>
        </section>

        {/* Kartu Bawah Penuh: Progres PKL */}
        <section className="rounded-3xl border border-slate-200/70 bg-white p-5 shadow-2xs sm:p-6">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
              <TrendingUp className="h-4 w-4" />
            </span>
            <div>
              <h3 className="text-sm font-bold text-slate-900">Progres PKL</h3>
              <p className="text-[11px] text-slate-400">
                Rata-rata seluruh siswa aktif dan catatan minggu ini
              </p>
            </div>
          </div>

          <div className="mt-5 flex flex-col gap-4 lg:flex-row lg:items-center">
            <div className="flex items-center gap-4 lg:w-64 shrink-0">
              <div className="relative flex h-16 w-16 shrink-0 items-center justify-center">
                <svg className="h-16 w-16 -rotate-90" viewBox="0 0 60 60">
                  <circle
                    cx="30"
                    cy="30"
                    r={radius}
                    fill="none"
                    stroke="#e2e8f0"
                    strokeWidth="6"
                  />
                  <circle
                    cx="30"
                    cy="30"
                    r={radius}
                    fill="none"
                    stroke="#065f46"
                    strokeWidth="6"
                    strokeLinecap="round"
                    strokeDasharray={keliling}
                    strokeDashoffset={offset}
                  />
                </svg>
                <span className="absolute text-sm font-extrabold text-slate-900">
                  {persenProgres}%
                </span>
              </div>
              <div>
                <p className="text-xs font-bold text-slate-900">
                  Rata-rata progres
                </p>
                <p className="text-[11px] text-slate-400">
                  dari {siswaAktifList.length} siswa aktif
                </p>
              </div>
            </div>

            <div className="grid flex-1 grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="rounded-2xl border border-slate-200/70 bg-white px-4 py-3.5">
                <p className="text-xl font-extrabold text-slate-900">
                  {terlambatCount}
                </p>
                <p className="mt-0.5 text-xs text-slate-500">Terlambat</p>
              </div>
              <div className="rounded-2xl border border-slate-200/70 bg-white px-4 py-3.5">
                <p className="text-xl font-extrabold text-slate-900">
                  {alpaCount}
                </p>
                <p className="mt-0.5 text-xs text-slate-500">Alpa</p>
              </div>
              <div className="rounded-2xl border border-slate-200/70 bg-white px-4 py-3.5">
                <p className="text-xl font-extrabold text-slate-900">
                  {pendingJurnal}
                </p>
                <p className="mt-0.5 text-xs text-slate-500">
                  Jurnal belum diverifikasi
                </p>
              </div>
            </div>
          </div>
        </section>
      </div>
    </MentorLayout>
  );
}
