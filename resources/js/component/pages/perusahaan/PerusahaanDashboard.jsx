import { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  ArrowUpRight,
  ChevronRight,
  GraduationCap,
  TrendingUp,
  UserCheck,
  Users,
} from "lucide-react";
import { Link } from "../../../utils/router";
import {
  getMentorsPerusahaan,
  getSiswaPerusahaan,
  ringkasanPerusahaan,
} from "../../../utils/perusahaanData";
import PerusahaanLayout from "../../layout/PerusahaanLayout";
import AvatarSiswa from "../../ui/AvatarSiswa";

export default function PerusahaanDashboard() {
  const [dataTick, setDataTick] = useState(0);
  const [filterMentor, setFilterMentor] = useState("all");

  useEffect(() => {
    const bump = () => setDataTick((t) => t + 1);
    window.addEventListener("perusahaan-data-changed", bump);
    return () => window.removeEventListener("perusahaan-data-changed", bump);
  }, []);

  const mentors = useMemo(() => getMentorsPerusahaan(), [dataTick]);
  const semuaSiswa = useMemo(() => getSiswaPerusahaan(), [dataTick]);
  const data = useMemo(() => ringkasanPerusahaan(), [dataTick]);

  const aktif = useMemo(
    () => semuaSiswa.filter((s) => s.status === "Aktif"),
    [semuaSiswa]
  );

  const daftarSiswaFiltered = useMemo(() => {
    return aktif.filter((s) => {
      if (filterMentor === "all") return true;
      if (filterMentor === "unassigned") return !s.mentorId;
      return String(s.mentorId) === filterMentor;
    });
  }, [aktif, filterMentor]);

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

  return (
    <PerusahaanLayout
      title="Dashboard"
      subtitle={`${tanggalHariIni} · Ringkasan siswa PKL dan distribusi akun mentor`}
    >
      <div className="space-y-5">
        {/* 1. KPI CARDS */}
        <section className="grid grid-cols-2 gap-3.5 sm:gap-4 xl:grid-cols-4">
          <Link
            to="/perusahaan/siswa"
            className="rounded-2xl border border-gray-200/80 bg-white p-4 sm:p-5 transition hover:border-[#1B5E3A]/40 hover:shadow-xs"
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] sm:text-xs font-medium text-gray-500">
                Siswa PKL Aktif
              </span>
              <GraduationCap className="h-4 w-4 text-[#1B5E3A]" />
            </div>
            <div className="mt-2.5 sm:mt-3 flex items-baseline justify-between gap-2">
              <p className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#111827]">
                {data.siswaAktif}
              </p>
            </div>
            <p className="mt-1.5 text-[11px] sm:text-xs font-semibold text-[#1B5E3A]">
              dari {data.totalSiswa} siswa penempatan
            </p>
          </Link>

          <Link
            to="/perusahaan/mentor"
            className="rounded-2xl border border-gray-200/80 bg-white p-4 sm:p-5 transition hover:border-[#1B5E3A]/40 hover:shadow-xs"
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] sm:text-xs font-medium text-gray-500">
                Akun Mentor Aktif
              </span>
              <UserCheck className="h-4 w-4 text-[#1B5E3A]" />
            </div>
            <div className="mt-2.5 sm:mt-3 flex items-baseline justify-between gap-2">
              <p className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#111827]">
                {data.mentorAktif}
              </p>
            </div>
            <p className="mt-1.5 text-[11px] sm:text-xs font-semibold text-[#1B5E3A]">
              dari {data.totalMentor} akun terdaftar
            </p>
          </Link>

          <Link
            to="/perusahaan/mentor"
            className="rounded-2xl border border-gray-200/80 bg-white p-4 sm:p-5 transition hover:border-rose-300 hover:shadow-xs"
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] sm:text-xs font-medium text-gray-500">
                Belum Ada Mentor
              </span>
              <AlertCircle
                className={`h-4 w-4 ${
                  data.belumAdaMentor > 0 ? "text-rose-600" : "text-[#1B5E3A]"
                }`}
              />
            </div>
            <div className="mt-2.5 sm:mt-3 flex items-baseline justify-between gap-2">
              <p className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#111827]">
                {data.belumAdaMentor}
              </p>
            </div>
            <p
              className={`mt-1.5 text-[11px] sm:text-xs font-semibold ${
                data.belumAdaMentor > 0 ? "text-rose-600" : "text-gray-500"
              }`}
            >
              {data.belumAdaMentor > 0 ? "perlu dibagi ke mentor" : "semua siswa terbagi"}
            </p>
          </Link>

          <Link
            to="/perusahaan/siswa"
            className="rounded-2xl border border-gray-200/80 bg-white p-4 sm:p-5 transition hover:border-[#1B5E3A]/40 hover:shadow-xs"
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] sm:text-xs font-medium text-gray-500">
                Rata-rata Progres
              </span>
              <TrendingUp className="h-4 w-4 text-[#1B5E3A]" />
            </div>
            <div className="mt-2.5 sm:mt-3 flex items-baseline justify-between gap-2">
              <p className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#111827]">
                {data.rataProgres}%
              </p>
            </div>
            <p className="mt-1.5 text-[11px] sm:text-xs font-semibold text-gray-500">
              periode berjalan TA 2026/2027
            </p>
          </Link>
        </section>

        {/* 2. BARIS KEDUA */}
        <section className="grid grid-cols-1 gap-5 xl:grid-cols-12">
          <div className="flex flex-col justify-between rounded-2xl border border-gray-200/80 bg-white p-5 sm:p-6 xl:col-span-8">
            <div>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-base font-extrabold tracking-tight text-[#111827]">
                    Penempatan Siswa & Mentor
                  </h2>
                  <p className="mt-0.5 text-xs text-gray-500">
                    Pembagian pembimbing lapangan dan status progres siswa PKL
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <select
                    value={filterMentor}
                    onChange={(e) => setFilterMentor(e.target.value)}
                    className="rounded-xl border border-gray-200/90 bg-[#F6F7F5] px-3 py-1.5 text-xs font-semibold text-gray-700 focus:border-[#1B5E3A] focus:bg-white focus:outline-none"
                  >
                    <option value="all">Semua Mentor</option>
                    <option value="unassigned">Belum Ada Mentor</option>
                    {mentors.map((m) => (
                      <option key={m.id} value={String(m.id)}>
                        {m.nama}
                      </option>
                    ))}
                  </select>

                  <Link
                    to="/perusahaan/siswa"
                    className="inline-flex items-center gap-1 text-xs font-bold text-[#1B5E3A] hover:underline"
                  >
                    <span>Semua siswa</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>

              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-left">
                  <thead>
                    <tr className="border-b border-gray-100 text-[10px] font-bold uppercase tracking-wider text-gray-400">
                      <th className="pb-2.5">SISWA</th>
                      <th className="pb-2.5">MENTOR LAPANGAN</th>
                      <th className="pb-2.5">STATUS</th>
                      <th className="pb-2.5 text-right">AKSI</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {daftarSiswaFiltered.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="py-8 text-center text-xs text-gray-400">
                          Tidak ada data siswa untuk filter ini.
                        </td>
                      </tr>
                    ) : (
                      daftarSiswaFiltered.map((s) => {
                        const belumMentor = !s.mentorId;
                        return (
                          <tr key={s.id} className="transition-colors hover:bg-gray-50/70">
                            <td className="py-3 pr-4">
                              <div className="flex items-center gap-3">
                                <AvatarSiswa nama={s.nama} foto={s.foto} size="sm" />
                                <div className="min-w-0">
                                  <p className="truncate text-xs font-bold text-[#111827]">
                                    {s.nama}
                                  </p>
                                  <p className="text-[11px] text-gray-500">
                                    {s.jurusan} · {s.kelas}
                                  </p>
                                </div>
                              </div>
                            </td>

                            <td className="py-3 pr-4">
                              <p
                                className={`text-xs font-semibold ${
                                  belumMentor ? "text-rose-600" : "text-gray-700"
                                }`}
                              >
                                {s.mentorNama}
                              </p>
                              <p className="text-[11px] text-gray-400">{s.mentorJabatan}</p>
                            </td>

                            <td className="py-3 pr-4">
                              {belumMentor ? (
                                <span className="inline-flex items-center rounded-full bg-rose-50 px-2.5 py-1 text-[11px] font-bold text-rose-700">
                                  Perlu pilih mentor
                                </span>
                              ) : (
                                <span className="inline-flex items-center rounded-full bg-[#1B5E3A]/10 px-2.5 py-1 text-[11px] font-bold text-[#1B5E3A]">
                                  Aktif · Progres {s.progres}%
                                </span>
                              )}
                            </td>

                            <td className="py-3 text-right">
                              <Link
                                to={belumMentor ? "/perusahaan/mentor" : "/perusahaan/siswa"}
                                className="inline-flex items-center gap-0.5 text-xs font-bold text-[#1B5E3A] hover:underline"
                              >
                                <span>{belumMentor ? "Atur" : "Detail"}</span>
                                <ChevronRight className="h-3.5 w-3.5" />
                              </Link>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-xl border border-gray-200/70 bg-[#F6F7F5] p-3.5">
                <p className="text-[11px] font-medium text-gray-500">Total Akun Mentor</p>
                <p className="mt-1 text-xl font-extrabold text-[#111827]">
                  {data.totalMentor}
                </p>
              </div>
              <div className="rounded-xl border border-gray-200/70 bg-[#F6F7F5] p-3.5">
                <p className="text-[11px] font-medium text-gray-500">Siswa Terbagi</p>
                <p className="mt-1 text-xl font-extrabold text-[#111827]">
                  {data.sudahTerbagi}
                </p>
              </div>
              <div className="rounded-xl border border-gray-200/70 bg-[#F6F7F5] p-3.5">
                <p className="text-[11px] font-medium text-gray-500">Belum Ada Mentor</p>
                <p className="mt-1 text-xl font-extrabold text-[#111827]">
                  {data.belumAdaMentor}
                </p>
              </div>
              <div className="rounded-xl border border-gray-200/70 bg-[#F6F7F5] p-3.5">
                <p className="text-[11px] font-medium text-gray-500">Riwayat Mutasi</p>
                <p className="mt-1 text-xl font-extrabold text-[#111827]">
                  {data.totalRiwayat}
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-col justify-between rounded-2xl border border-gray-200/80 bg-white p-5 sm:p-6 xl:col-span-4">
            <div>
              <div className="flex items-center justify-between">
                <h2 className="text-base font-extrabold tracking-tight text-[#111827]">
                  Kapasitas Akun Mentor
                </h2>
                <span className="rounded-full bg-[#F5E000]/35 px-2.5 py-0.5 text-xs font-extrabold text-[#111827]">
                  {mentors.length}
                </span>
              </div>
              <p className="mt-0.5 text-xs text-gray-500">
                Distribusi siswa per akun pembimbing lapangan
              </p>

              <div className="mt-4 space-y-3">
                {mentors.map((mentor) => {
                  const kuota = Number(mentor.kuotaIdeal || 5);
                  const percent = Math.min(100, Math.round((mentor.siswaCount / kuota) * 100));
                  const over = mentor.siswaCount > kuota;
                  return (
                    <div
                      key={mentor.id}
                      className="rounded-xl border border-gray-200/70 bg-[#F6F7F5] p-3.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <p className="truncate text-xs font-bold text-[#111827]">
                              {mentor.nama}
                            </p>
                            <span
                              className={`shrink-0 rounded-full px-1.5 py-0.5 text-[9.5px] font-bold ${
                                mentor.status === "Aktif"
                                  ? "bg-[#1B5E3A]/10 text-[#1B5E3A]"
                                  : "bg-gray-200 text-gray-600"
                              }`}
                            >
                              {mentor.status}
                            </span>
                          </div>
                          <p className="truncate text-[11px] text-gray-500">
                            {mentor.jabatan}
                          </p>
                        </div>
                        <span
                          className={`shrink-0 text-xs font-extrabold ${
                            over ? "text-rose-600" : "text-[#1B5E3A]"
                          }`}
                        >
                          {mentor.siswaCount} / {kuota} siswa
                        </span>
                      </div>
                      <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-gray-200/80">
                        <div
                          className={`h-full rounded-full transition-all ${
                            over ? "bg-rose-500" : "bg-[#1B5E3A]"
                          }`}
                          style={{ width: `${percent}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <Link
              to="/perusahaan/mentor"
              className="mt-5 flex w-full items-center justify-center gap-1.5 rounded-xl border border-gray-200 bg-white py-2.5 text-center text-xs font-bold text-[#111827] transition hover:bg-gray-50"
            >
              <Users className="h-3.5 w-3.5 text-[#1B5E3A]" />
              <span>Kelola akun mentor</span>
            </Link>
          </div>
        </section>
      </div>
    </PerusahaanLayout>
  );
}
