import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowUpRight,
  ChevronRight,
  Clock,
  Flag,
  Send,
  Users,
} from "lucide-react";
import { Link } from "../../../utils/router";
import { getGuruSession } from "../../../utils/guruAuth";
import { fmtTanggal, getSiswaGuru, ringkasanGuru } from "../../../utils/guruData";
import GuruLayout from "../../layout/GuruLayout";
import AvatarSiswa from "../../ui/AvatarSiswa";

const teksAman = (val, fallback = "") => {
  if (val == null) return fallback;
  if (typeof val === "string" || typeof val === "number") return String(val);
  if (typeof val === "object") {
    return String(val.nama ?? val.name ?? val.label ?? val.judul ?? fallback);
  }
  return fallback;
};

const persenPeriode = (periode) => {
  const a = new Date(periode?.mulai).getTime();
  const b = new Date(periode?.selesai).getTime();
  if (!(b > a)) return null;
  return Math.round(Math.min(1, Math.max(0, (Date.now() - a) / (b - a))) * 100);
};

export default function GuruDashboard() {
  const akun = getGuruSession();
  const [dataTick, setDataTick] = useState(0);

  useEffect(() => {
    const bump = () => setDataTick((t) => t + 1);
    window.addEventListener("guru-data-changed", bump);
    return () => window.removeEventListener("guru-data-changed", bump);
  }, []);

  const semuaSiswa = useMemo(() => getSiswaGuru(akun.id), [akun.id, dataTick]);
  const aktif = useMemo(
    () => semuaSiswa.filter((s) => s.status === "Aktif"),
    [semuaSiswa]
  );
  const data = useMemo(() => ringkasanGuru(akun.id), [akun.id, dataTick]);

  const jumlahSiswaAktif = Number(data?.siswaAktif ?? aktif.length ?? 0);
  const jumlahLaporanBaru = Number(data?.laporanBaru ?? 0);
  const jumlahMenungguData = Number(data?.perluData ?? data?.menungguData ?? 0);
  const jumlahMenungguAdmin = Number(data?.menungguAdmin ?? 0);

  const daftarTindakan = useMemo(() => {
    if (Array.isArray(data?.laporanTerbaru) && data.laporanTerbaru.length > 0) {
      return data.laporanTerbaru;
    }
    if (Array.isArray(data?.perluTindakan) && data.perluTindakan.length > 0) {
      return data.perluTindakan;
    }
    return [];
  }, [data]);

  const semuaSiswaPerhatian = useMemo(() => {
    return aktif
      .map((s) => {
        const alpa = Number(s.absensi?.alpa ?? s.alpaMingguIni ?? s.alpa ?? 0);
        const terlambat = Number(
          s.absensi?.terlambat ?? s.terlambatMingguIni ?? s.terlambat ?? 0
        );
        const jurnalBelum = Number(
          s.jurnal?.menunggu ?? s.jurnalBelumDiverifikasi ?? s.jurnalPending ?? 0
        );
        const alasanPerhatian = Array.isArray(s.perhatian) ? s.perhatian[0] : "";

        const base = {
          ...s,
          _nama: teksAman(s.nama, "Siswa"),
          _perusahaan: teksAman(s.perusahaan, "-"),
          _kelas: teksAman(s.kelas || s.jurusan, "XII"),
        };

        if (jurnalBelum > 0) {
          return {
            ...base,
            _tag: `${jurnalBelum} jurnal belum diverifikasi`,
            _tone: "amber",
          };
        }
        if (alpa > 0) {
          return {
            ...base,
            _tag: `${alpa}x alpa`,
            _tone: "red",
          };
        }
        if (terlambat > 0) {
          return {
            ...base,
            _tag: `${terlambat}x terlambat`,
            _tone: "amber",
          };
        }
        if (alasanPerhatian) {
          const lower = String(alasanPerhatian).toLowerCase();
          return {
            ...base,
            _tag: String(alasanPerhatian),
            _tone: lower.includes("alpa") ? "red" : "amber",
          };
        }
        return null;
      })
      .filter(Boolean);
  }, [aktif]);

  const catatanMingguIni = useMemo(() => {
    const terlambat = aktif.reduce(
      (acc, s) =>
        acc +
        Number(s.absensi?.terlambat ?? s.terlambatMingguIni ?? s.terlambat ?? 0),
      0
    );
    const alpa = aktif.reduce(
      (acc, s) =>
        acc + Number(s.absensi?.alpa ?? s.alpaMingguIni ?? s.alpa ?? 0),
      0
    );
    const jurnalBelum = aktif.reduce(
      (acc, s) =>
        acc +
        Number(
          s.jurnal?.menunggu ?? s.jurnalBelumDiverifikasi ?? s.jurnalPending ?? 0
        ),
      0
    );
    return { terlambat, alpa, jurnalBelum };
  }, [aktif]);

  const rataProgres = useMemo(() => {
    if (typeof data?.rataProgres === "number") return Math.round(data.rataProgres);
    if (!aktif.length) return 0;
    const total = aktif.reduce((acc, s) => {
      const p =
        typeof s.progress === "number"
          ? s.progress
          : typeof s.progres === "number"
            ? s.progres
            : (persenPeriode(s.periode) ?? 0);
      return acc + p;
    }, 0);
    return Math.round(total / aktif.length);
  }, [aktif, data]);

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

  const pillClass = (tone) => {
    if (tone === "red") return "bg-rose-50 text-rose-700";
    if (tone === "amber") return "bg-[#F5E000]/35 text-[#111827]";
    return "bg-[#1B5E3A]/10 text-[#1B5E3A]";
  };

  return (
    <GuruLayout
      title="Dashboard"
      subtitle={`${tanggalHariIni} · Ringkasan siswa bimbingan dan laporan dari mentor`}
    >
      <div className="space-y-5">
        {/* 1. KPI CARDS — 100% Kembar AdminDashboard (2x2 Mobile/Tablet, 4 Kolom Desktop) */}
        <section className="grid grid-cols-2 gap-3.5 sm:gap-4 xl:grid-cols-4">
          <Link
            to="/guru/siswa"
            className="rounded-2xl border border-gray-200/80 bg-white p-4 sm:p-5 transition hover:border-[#1B5E3A]/40 hover:shadow-xs border-t-[3px] border-t-[#0D3B22]"
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] sm:text-xs font-medium text-gray-500">
                Siswa PKL Aktif
              </span>
              <Users className="h-4 w-4 text-[#1B5E3A]" />
            </div>
            <div className="mt-2.5 sm:mt-3 flex items-baseline justify-between gap-2">
              <p className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#111827]">
                {jumlahSiswaAktif}
              </p>
            </div>
            <p className="mt-1.5 text-[11px] sm:text-xs font-semibold text-[#1B5E3A]">
              dari {semuaSiswa.length} siswa bimbingan
            </p>
          </Link>

          <Link
            to="/guru/laporan"
            className="rounded-2xl border border-gray-200/80 bg-white p-4 sm:p-5 transition hover:border-amber-400/60 hover:shadow-xs border-t-[3px] border-t-[#0D3B22]"
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] sm:text-xs font-medium text-gray-500">
                Laporan Baru
              </span>
              <Flag className="h-4 w-4 text-amber-600" />
            </div>
            <div className="mt-2.5 sm:mt-3 flex items-baseline justify-between gap-2">
              <p className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#111827]">
                {jumlahLaporanBaru}
              </p>
            </div>
            <p className="mt-1.5 text-[11px] sm:text-xs font-semibold text-amber-600">
              perlu ditinjau guru
            </p>
          </Link>

          <Link
            to="/guru/laporan"
            className="rounded-2xl border border-gray-200/80 bg-white p-4 sm:p-5 transition hover:border-[#1B5E3A]/40 hover:shadow-xs border-t-[3px] border-t-[#0D3B22]"
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] sm:text-xs font-medium text-gray-500">
                Menunggu Data
              </span>
              <Clock className="h-4 w-4 text-[#1B5E3A]" />
            </div>
            <div className="mt-2.5 sm:mt-3 flex items-baseline justify-between gap-2">
              <p className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#111827]">
                {jumlahMenungguData}
              </p>
            </div>
            <p className="mt-1.5 text-[11px] sm:text-xs font-semibold text-gray-500">
              konfirmasi dari mentor
            </p>
          </Link>

          <Link
            to="/guru/laporan"
            className="rounded-2xl border border-gray-200/80 bg-white p-4 sm:p-5 transition hover:border-[#1B5E3A]/40 hover:shadow-xs border-t-[3px] border-t-[#0D3B22]"
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] sm:text-xs font-medium text-gray-500">
                Menunggu Admin
              </span>
              <Send className="h-4 w-4 text-[#1B5E3A]" />
            </div>
            <div className="mt-2.5 sm:mt-3 flex items-baseline justify-between gap-2">
              <p className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#111827]">
                {jumlahMenungguAdmin}
              </p>
            </div>
            <p className="mt-1.5 text-[11px] sm:text-xs font-semibold text-[#1B5E3A]">
              sudah diteruskan ke sekolah
            </p>
          </Link>
        </section>

        {/* 2. MAIN 2-COLUMN GRID (xl:col-span-8 & xl:col-span-4) — Kembar AdminDashboard */}
        <section className="grid grid-cols-1 gap-5 xl:grid-cols-12">
          {/* Kolom Kiri (8 kolom): Siswa Perlu Perhatian & Ringkasan Mingguan */}
          <div className="flex flex-col justify-between rounded-2xl border border-gray-200/80 bg-white p-5 sm:p-6 xl:col-span-8 border-l-[4px] border-l-[#0D3B22]">
            <div>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-base font-bold text-[#111827]">
                    Siswa Perlu Perhatian
                  </h2>
                  <p className="text-xs text-gray-500">
                    Kehadiran dan jurnal siswa bimbingan yang perlu dicek
                  </p>
                </div>

                <Link
                  to="/guru/siswa"
                  className="inline-flex items-center gap-1 text-xs font-bold text-[#1B5E3A] hover:underline"
                >
                  <span>Semua siswa</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              {semuaSiswaPerhatian.length > 0 ? (
                <div className="mt-4 overflow-x-auto">
                  <table className="w-full border-collapse text-left">
                    <thead>
                      <tr className="border-b border-gray-100 text-[11px] font-bold uppercase tracking-wider text-gray-400">
                        <th className="py-2.5 pr-3">Siswa</th>
                        <th className="px-3 py-2.5">Perusahaan (DUDI)</th>
                        <th className="px-3 py-2.5">Catatan</th>
                        <th className="py-2.5 pl-3 text-right">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 text-xs">
                      {semuaSiswaPerhatian.slice(0, 5).map((s) => (
                        <tr
                          key={s.id}
                          className="transition hover:bg-[#F6F7F5]/60"
                        >
                          <td className="py-3 pr-3">
                            <div className="flex items-center gap-2.5">
                              <AvatarSiswa
                                nama={s._nama}
                                foto={s.foto}
                                className="h-8 w-8 shrink-0 rounded-lg bg-[#0D3B22]/10 text-xs font-extrabold text-[#0D3B22]"
                              />
                              <div className="min-w-0">
                                <p className="truncate font-bold text-[#111827]">
                                  {s._nama}
                                </p>
                                <p className="truncate text-[11px] text-gray-500">
                                  {s._kelas}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="px-3 py-3 font-medium text-gray-700">
                            {s._perusahaan}
                          </td>
                          <td className="px-3 py-3">
                            <span
                              className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-bold ${pillClass(
                                s._tone
                              )}`}
                            >
                              {s._tag}
                            </span>
                          </td>
                          <td className="py-3 pl-3 text-right">
                            <Link
                              to={`/guru/siswa/${s.id}`}
                              className="inline-flex items-center gap-1 font-bold text-[#1B5E3A] hover:underline"
                            >
                              <span>Detail</span>
                              <ChevronRight className="h-3.5 w-3.5" />
                            </Link>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="mt-4 rounded-xl border border-gray-100 bg-[#F6F7F5]/60 px-4 py-8 text-center">
                  <p className="text-xs font-bold text-[#111827]">
                    Semua siswa terpantau baik
                  </p>
                  <p className="mt-1 text-[11px] text-gray-500">
                    Tidak ada catatan keterlambatan, alpa, atau jurnal tertunda.
                  </p>
                </div>
              )}
            </div>

            {/* Ringkasan Angka Bawah (Tanpa Chart) */}
            <div className="mt-5 grid grid-cols-2 gap-3 border-t border-gray-100 pt-4 sm:grid-cols-4">
              <div className="rounded-xl border border-gray-100 bg-[#F6F7F5]/60 p-3">
                <p className="text-[11px] font-medium text-gray-500">
                  Rata-rata Progres
                </p>
                <p className="mt-1 text-lg font-extrabold text-[#111827]">
                  {rataProgres}%
                </p>
              </div>
              <div className="rounded-xl border border-gray-100 bg-[#F6F7F5]/60 p-3">
                <p className="text-[11px] font-medium text-gray-500">Terlambat</p>
                <p className="mt-1 text-lg font-extrabold text-[#111827]">
                  {catatanMingguIni.terlambat}
                </p>
              </div>
              <div className="rounded-xl border border-gray-100 bg-[#F6F7F5]/60 p-3">
                <p className="text-[11px] font-medium text-gray-500">Alpa</p>
                <p className="mt-1 text-lg font-extrabold text-[#111827]">
                  {catatanMingguIni.alpa}
                </p>
              </div>
              <div className="rounded-xl border border-gray-100 bg-[#F6F7F5]/60 p-3">
                <p className="text-[11px] font-medium text-gray-500">
                  Jurnal Menunggu
                </p>
                <p className="mt-1 text-lg font-extrabold text-[#111827]">
                  {catatanMingguIni.jurnalBelum}
                </p>
              </div>
            </div>
          </div>

          {/* Kolom Kanan (4 kolom): Perlu Tindakan — 100% Kembar AdminDashboard */}
          <div className="flex flex-col justify-between rounded-2xl border border-gray-200/80 bg-white p-5 sm:p-6 xl:col-span-4 border-t-[3px] border-t-[#0D3B22]">
            <div>
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-base font-bold text-[#111827]">
                  Perlu Tindakan
                </h2>
                <span className="rounded-full bg-[#F5E000]/35 px-2.5 py-0.5 text-xs font-extrabold text-[#111827]">
                  {daftarTindakan.length}
                </span>
              </div>
              <p className="mt-0.5 text-xs text-gray-500">
                Laporan mentor yang membutuhkan tindak lanjut
              </p>

              {daftarTindakan.length > 0 ? (
                <div className="mt-4 space-y-2.5">
                  {daftarTindakan.slice(0, 4).map((item, idx) => {
                    const namaSiswa = teksAman(
                      item.siswa?.nama ?? item.siswaNama ?? item.nama,
                      "Siswa Bimbingan"
                    );
                    const mentorNama = teksAman(
                      item.mentorNama ?? item.mentor,
                      "Mentor Industri"
                    );
                    const jenis = teksAman(item.jenis ?? item.status, "Laporan");
                    return (
                      <Link
                        key={item.id || idx}
                        to="/guru/laporan"
                        className="flex items-center justify-between gap-3 rounded-xl border border-gray-100 bg-[#F6F7F5]/60 p-3 transition hover:border-[#1B5E3A]/30 hover:bg-white"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#0D3B22]/10 text-[#0D3B22]">
                            <AlertTriangle className="h-4 w-4" />
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-xs font-bold text-[#111827]">
                              {namaSiswa} · {jenis}
                            </p>
                            <p className="truncate text-[11px] text-gray-500">
                              {item.tanggal ? `${fmtTanggal(item.tanggal)} · ` : ""}
                              {mentorNama}
                            </p>
                          </div>
                        </div>
                        <ChevronRight className="h-4 w-4 shrink-0 text-gray-400" />
                      </Link>
                    );
                  })}
                </div>
              ) : (
                <div className="mt-4 rounded-xl border border-gray-100 bg-[#F6F7F5]/60 px-4 py-8 text-center">
                  <p className="text-xs font-bold text-[#111827]">
                    Tidak ada tindakan mendesak
                  </p>
                  <p className="mt-1 text-[11px] text-gray-500">
                    Semua laporan baru dari mentor sudah ditindaklanjuti.
                  </p>
                </div>
              )}
            </div>

            <Link
              to="/guru/laporan"
              className="mt-4 flex w-full items-center justify-center rounded-xl border border-gray-200 bg-white py-2.5 text-xs font-bold text-[#111827] transition hover:bg-gray-50"
            >
              Tinjau semua
            </Link>
          </div>
        </section>
      </div>
    </GuruLayout>
  );
}
