import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  ChevronRight,
  Clock,
  FileText,
  Search,
  Users,
} from "lucide-react";
import { getGuruSession } from "../../../utils/guruAuth";
import {
  fmtTanggal,
  getLaporanGuru,
  getSiswaGuru,
} from "../../../utils/guruData";
import { Link } from "../../../utils/router";
import GuruLayout from "../../layout/GuruLayout";
import AvatarSiswa from "../../ui/AvatarSiswa";

const teksAman = (val, fallback = "-") => {
  if (val == null) return fallback;
  if (typeof val === "string" || typeof val === "number") return String(val) || fallback;
  if (typeof val === "object") {
    return String(val.nama ?? val.name ?? val.label ?? fallback);
  }
  return fallback;
};

export default function GuruSiswa() {
  const akun = getGuruSession();
  const [dataTick, setDataTick] = useState(0);

  useEffect(() => {
    const bump = () => setDataTick((t) => t + 1);
    window.addEventListener("guru-data-changed", bump);
    return () => window.removeEventListener("guru-data-changed", bump);
  }, []);

  const semua = useMemo(
    () => (akun?.id ? getSiswaGuru(akun.id) : []),
    [akun?.id, dataTick]
  );
  const laporan = useMemo(
    () => (akun?.id ? getLaporanGuru(akun.id) : []),
    [akun?.id, dataTick]
  );

  const [cari, setCari] = useState(() => {
    if (typeof window === "undefined") return "";
    const params = new URLSearchParams(window.location.search);
    return params.get("q") || "";
  });
  const [statusFilter, setStatusFilter] = useState("semua");
  const [perusahaanFilter, setPerusahaanFilter] = useState("semua");

  const daftarPerusahaan = useMemo(() => {
    const set = new Set();
    semua.forEach((s) => {
      const nama = teksAman(s.perusahaan, "");
      if (nama && nama !== "-") set.add(nama);
    });
    return Array.from(set).sort();
  }, [semua]);

  const stats = useMemo(() => {
    const total = semua.length;
    const aktif = semua.filter((s) => s.status === "Aktif").length;
    const riwayat = semua.filter((s) => s.status !== "Aktif").length;
    const perhatian = semua.filter(
      (s) =>
        s.status === "Aktif" &&
        ((Array.isArray(s.perhatian) && s.perhatian.length > 0) ||
          Number(s.jurnal?.menunggu ?? 0) > 0)
    ).length;
    return { total, aktif, riwayat, perhatian };
  }, [semua]);

  const laporanBySiswa = useMemo(() => {
    const map = {};
    laporan.forEach((l) => {
      const key = String(l.siswaId || "");
      if (key) map[key] = (map[key] || 0) + 1;
    });
    return map;
  }, [laporan]);

  const tampil = useMemo(() => {
    const q = cari.trim().toLowerCase();
    return semua.filter((s) => {
      if (statusFilter === "aktif" && s.status !== "Aktif") return false;
      if (statusFilter === "riwayat" && s.status === "Aktif") return false;

      const namaPerusahaan = teksAman(s.perusahaan, "-");
      if (perusahaanFilter !== "semua" && namaPerusahaan !== perusahaanFilter) {
        return false;
      }

      if (!q) return true;
      return [
        s.nama,
        s.nisn,
        s.kelas,
        namaPerusahaan,
        teksAman(s.mentor, ""),
      ]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q));
    });
  }, [semua, cari, statusFilter, perusahaanFilter]);

  const statusPillStyle = (status) => {
    if (status === "Aktif") return "bg-[#1B5E3A]/10 text-[#1B5E3A]";
    return "bg-gray-100 text-gray-600";
  };

  return (
    <GuruLayout
      title="Siswa Bimbingan"
      subtitle="Daftar siswa PKL di bawah bimbingan Anda · TA 2026/2027"
    >
      <div className="space-y-5">
        {/* 1. KPI CARDS */}
        <section className="grid grid-cols-2 gap-3.5 sm:gap-4 xl:grid-cols-4">
          <div className="rounded-2xl border border-gray-200/80 bg-white p-4 sm:p-5 border-t-[3px] border-t-[#0D3B22] border-l-[4px] border-l-[#0D3B22]">
            <div className="flex items-center justify-between">
              <span className="text-[11px] sm:text-xs font-medium text-gray-500">
                Total Bimbingan
              </span>
              <Users className="h-4 w-4 text-[#1B5E3A]" />
            </div>
            <p className="mt-2.5 sm:mt-3 text-2xl sm:text-3xl font-extrabold tracking-tight text-[#111827]">
              {stats.total}
            </p>
            <p className="mt-1.5 text-[11px] sm:text-xs font-semibold text-[#1B5E3A]">
              siswa ditetapkan admin
            </p>
          </div>

          <div className="rounded-2xl border border-gray-200/80 bg-white p-4 sm:p-5 border-t-[3px] border-t-[#0D3B22] border-l-[4px] border-l-[#0D3B22]">
            <div className="flex items-center justify-between">
              <span className="text-[11px] sm:text-xs font-medium text-gray-500">
                Siswa Aktif
              </span>
              <CheckCircle2 className="h-4 w-4 text-[#1B5E3A]" />
            </div>
            <p className="mt-2.5 sm:mt-3 text-2xl sm:text-3xl font-extrabold tracking-tight text-[#111827]">
              {stats.aktif}
            </p>
            <p className="mt-1.5 text-[11px] sm:text-xs font-semibold text-[#1B5E3A]">
              sedang berjalan PKL
            </p>
          </div>

          <div className="rounded-2xl border border-gray-200/80 bg-white p-4 sm:p-5 border-t-[3px] border-t-[#0D3B22] border-l-[4px] border-l-[#0D3B22]">
            <div className="flex items-center justify-between">
              <span className="text-[11px] sm:text-xs font-medium text-gray-500">
                Perlu Perhatian
              </span>
              <AlertTriangle className="h-4 w-4 text-amber-600" />
            </div>
            <p className="mt-2.5 sm:mt-3 text-2xl sm:text-3xl font-extrabold tracking-tight text-[#111827]">
              {stats.perhatian}
            </p>
            <p className="mt-1.5 text-[11px] sm:text-xs font-semibold text-amber-600">
              jurnal / laporan tertunda
            </p>
          </div>

          <div className="rounded-2xl border border-gray-200/80 bg-white p-4 sm:p-5 border-t-[3px] border-t-[#0D3B22] border-l-[4px] border-l-[#0D3B22]">
            <div className="flex items-center justify-between">
              <span className="text-[11px] sm:text-xs font-medium text-gray-500">
                Riwayat / Selesai
              </span>
              <Clock className="h-4 w-4 text-gray-500" />
            </div>
            <p className="mt-2.5 sm:mt-3 text-2xl sm:text-3xl font-extrabold tracking-tight text-[#111827]">
              {stats.riwayat}
            </p>
            <p className="mt-1.5 text-[11px] sm:text-xs font-semibold text-gray-500">
              periode sebelumnya
            </p>
          </div>
        </section>

        {/* 2. CONTAINER UTAMA DAFTAR SISWA */}
        <section className="rounded-2xl border border-gray-200/80 bg-white border-t-[3px] border-t-[#0D3B22] border-l-[4px] border-l-[#0D3B22]">
          <div className="flex flex-col gap-3 border-b border-gray-100 p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h2 className="text-base font-bold text-[#111827]">
                Daftar Siswa Bimbingan
              </h2>
              <p className="text-xs text-gray-500">
                Menampilkan {tampil.length} dari {semua.length} siswa bimbingan
              </p>
            </div>

            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
              <div className="relative w-full sm:w-64">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  value={cari}
                  onChange={(e) => setCari(e.target.value)}
                  placeholder="Cari nama, NISN, atau kelas..."
                  aria-label="Cari siswa bimbingan"
                  className="h-10 xl:h-9 w-full rounded-xl border border-gray-200/90 bg-[#F6F7F5] pl-9 pr-3.5 text-xs text-gray-700 placeholder:text-gray-400 focus:border-[#1B5E3A] focus:bg-white focus:outline-none"
                />
              </div>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                aria-label="Filter status siswa"
                className="h-10 xl:h-9 rounded-xl border border-gray-200 bg-white px-3 text-xs font-semibold text-gray-700 focus:border-[#1B5E3A] focus:outline-none"
              >
                <option value="semua">Semua Status ({semua.length})</option>
                <option value="aktif">Aktif ({stats.aktif})</option>
                <option value="riwayat">Riwayat ({stats.riwayat})</option>
              </select>

              <select
                value={perusahaanFilter}
                onChange={(e) => setPerusahaanFilter(e.target.value)}
                aria-label="Filter perusahaan DUDI"
                className="h-10 xl:h-9 rounded-xl border border-gray-200 bg-white px-3 text-xs font-semibold text-gray-700 focus:border-[#1B5E3A] focus:outline-none"
              >
                <option value="semua">Semua Perusahaan</option>
                {daftarPerusahaan.map((nama) => (
                  <option key={nama} value={nama}>
                    {nama}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {semua.length === 0 ? (
            <div className="px-6 py-12 text-center">
              <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl bg-[#0D3B22]/10 text-[#0D3B22]">
                <Users className="h-5 w-5" />
              </div>
              <p className="mt-3 text-xs font-bold text-[#111827]">
                Belum ada siswa bimbingan
              </p>
              <p className="mt-1 text-[11px] text-gray-500">
                Admin sekolah belum menetapkan siswa PKL untuk Anda.
              </p>
            </div>
          ) : tampil.length === 0 ? (
            <div className="px-6 py-12 text-center">
              <p className="text-xs font-bold text-[#111827]">
                Siswa tidak ditemukan
              </p>
              <p className="mt-1 text-[11px] text-gray-500">
                Coba ubah kata kunci pencarian atau reset filter dropdown.
              </p>
            </div>
          ) : (
            <>
              {/* TABEL DESKTOP & TABLET */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full border-collapse text-left">
                  <thead>
                    <tr className="border-b border-gray-100 text-[11px] font-bold uppercase tracking-wider text-gray-400">
                      <th className="py-3 pl-5 pr-3">Siswa</th>
                      <th className="px-3 py-3">Perusahaan &amp; Mentor</th>
                      <th className="px-3 py-3">Periode PKL</th>
                      <th className="px-3 py-3">Progres Jurnal</th>
                      <th className="px-3 py-3">Status</th>
                      <th className="py-3 pl-3 pr-5 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 text-xs">
                    {tampil.map((s) => {
                      const disetujui = Number(s.jurnal?.disetujui ?? 0);
                      const menunggu = Number(s.jurnal?.menunggu ?? 0);
                      const jmlLap = laporanBySiswa[String(s.id)] || 0;
                      const perhatianList = Array.isArray(s.perhatian)
                        ? s.perhatian
                        : [];

                      return (
                        <tr
                          key={s.id}
                          className="transition hover:bg-[#F6F7F5]/60"
                        >
                          <td className="py-3.5 pl-5 pr-3">
                            <div className="flex items-center gap-3">
                              <AvatarSiswa
                                nama={s.nama}
                                foto={s.foto}
                                className="h-9 w-9 shrink-0 rounded-lg bg-[#0D3B22]/10 text-xs font-extrabold text-[#0D3B22]"
                              />
                              <div className="min-w-0">
                                <p className="truncate font-bold text-[#111827]">
                                  {s.nama}
                                </p>
                                <p className="truncate text-[11px] text-gray-500">
                                  {s.kelas} &bull; NISN {s.nisn || "-"}
                                </p>
                              </div>
                            </div>
                          </td>

                          <td className="px-3 py-3.5">
                            <p className="font-semibold text-gray-800">
                              {teksAman(s.perusahaan)}
                            </p>
                            <p className="mt-0.5 text-[11px] text-gray-500">
                              Mentor: {teksAman(s.mentor)}
                            </p>
                          </td>

                          <td className="px-3 py-3.5 text-[11px] font-medium text-gray-600">
                            {s.periode?.mulai
                              ? `${fmtTanggal(s.periode.mulai)} – ${fmtTanggal(
                                  s.periode.selesai
                                )}`
                              : "-"}
                          </td>

                          <td className="px-3 py-3.5">
                            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold">
                              <span className="rounded-md bg-[#1B5E3A]/10 px-2 py-0.5 text-[#1B5E3A]">
                                {disetujui} Disetujui
                              </span>
                              {menunggu > 0 && (
                                <span className="rounded-md bg-[#F5E000]/35 px-2 py-0.5 text-[#111827]">
                                  {menunggu} Menunggu
                                </span>
                              )}
                            </div>
                          </td>

                          <td className="px-3 py-3.5">
                            <div className="flex flex-col items-start gap-1">
                              <span
                                className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-bold ${statusPillStyle(
                                  s.status
                                )}`}
                              >
                                {s.status || "Aktif"}
                              </span>
                              {perhatianList.length > 0 && (
                                <span className="inline-flex rounded-full bg-[#F5E000]/35 px-2 py-0.5 text-[10px] font-bold text-[#111827]">
                                  {perhatianList[0]}
                                </span>
                              )}
                            </div>
                          </td>

                          <td className="py-3.5 pl-3 pr-5 text-right">
                            <div className="inline-flex items-center justify-end gap-2">
                              {jmlLap > 0 && (
                                <Link
                                  to={`/guru/laporan?siswa=${s.id}`}
                                  className="inline-flex items-center gap-1 rounded-xl border border-amber-200 bg-amber-50/80 px-2.5 py-1.5 text-[11px] font-bold text-amber-800 hover:bg-amber-100"
                                >
                                  <FileText className="h-3 w-3" />
                                  <span>{jmlLap}</span>
                                </Link>
                              )}
                              <Link
                                to={`/guru/siswa/${s.id}`}
                                className="inline-flex items-center gap-1 rounded-xl bg-[#1B5E3A] px-3 py-1.5 text-[11px] font-bold text-white shadow-2xs transition hover:bg-[#154A2E]"
                              >
                                <span>Detail</span>
                                <ChevronRight className="h-3.5 w-3.5" />
                              </Link>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* DAFTAR MOBILE */}
              <div className="divide-y divide-gray-100 md:hidden">
                {tampil.map((s) => {
                  const disetujui = Number(s.jurnal?.disetujui ?? 0);
                  const menunggu = Number(s.jurnal?.menunggu ?? 0);
                  const jmlLap = laporanBySiswa[String(s.id)] || 0;

                  return (
                    <div key={s.id} className="p-4 space-y-3">
                      <div className="flex items-start justify-between gap-2.5">
                        <div className="flex min-w-0 items-center gap-2.5">
                          <AvatarSiswa
                            nama={s.nama}
                            foto={s.foto}
                            className="h-9 w-9 shrink-0 rounded-lg bg-[#0D3B22]/10 text-xs font-extrabold text-[#0D3B22]"
                          />
                          <div className="min-w-0">
                            <p className="truncate text-xs font-bold text-[#111827]">
                              {s.nama}
                            </p>
                            <p className="truncate text-[11px] text-gray-500">
                              {s.kelas} &bull; NISN {s.nisn || "-"}
                            </p>
                          </div>
                        </div>

                        <span
                          className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${statusPillStyle(
                            s.status
                          )}`}
                        >
                          {s.status || "Aktif"}
                        </span>
                      </div>

                      <div className="rounded-xl bg-[#F6F7F5] px-3 py-2 text-[11px] text-gray-600 space-y-0.5">
                        <p className="flex items-center gap-1.5 font-semibold text-gray-800">
                          <Building2 className="h-3.5 w-3.5 text-[#1B5E3A]" />
                          <span className="truncate">{teksAman(s.perusahaan)}</span>
                        </p>
                        <p className="text-gray-500">
                          Mentor: {teksAman(s.mentor)}
                        </p>
                      </div>

                      <div className="flex items-center gap-2 text-[11px] font-bold">
                        <span className="rounded-md bg-[#1B5E3A]/10 px-2.5 py-1 text-[#1B5E3A]">
                          Jurnal Disetujui: {disetujui}
                        </span>
                        {menunggu > 0 && (
                          <span className="rounded-md bg-[#F5E000]/35 px-2.5 py-1 text-[#111827]">
                            Menunggu: {menunggu}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-2 pt-0.5">
                        <Link
                          to={`/guru/siswa/${s.id}`}
                          className="flex h-11 flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#1B5E3A] px-4 text-xs font-bold text-white shadow-2xs hover:bg-[#154A2E]"
                        >
                          <span>Lihat Detail</span>
                          <ChevronRight className="h-4 w-4" />
                        </Link>

                        {jmlLap > 0 && (
                          <Link
                            to={`/guru/laporan?siswa=${s.id}`}
                            className="flex h-11 items-center justify-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-3.5 text-xs font-bold text-amber-800"
                          >
                            <FileText className="h-3.5 w-3.5" />
                            <span>{jmlLap}</span>
                          </Link>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </section>
      </div>
    </GuruLayout>
  );
}
