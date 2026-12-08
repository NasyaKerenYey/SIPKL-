import { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  BookOpen,
  Calendar,
  CheckCircle2,
  ChevronRight,
  GraduationCap,
  Phone,
  Search,
  TrendingUp,
  UserCheck,
  Users,
  X,
} from "lucide-react";
import {
  formatNomorWa,
  getMentorsPerusahaan,
  getRiwayatMentor,
  getSiswaPerusahaan,
  pindahMentorSiswa,
} from "../../../utils/perusahaanData";
import PerusahaanLayout from "../../layout/PerusahaanLayout";
import AvatarSiswa from "../../ui/AvatarSiswa";

export default function PerusahaanSiswa() {
  const [dataTick, setDataTick] = useState(0);
  const [toast, setToast] = useState("");

  const [search, setSearch] = useState(() => {
    try {
      return new URLSearchParams(window.location.search).get("q") || "";
    } catch {
      return "";
    }
  });
  const [filterMentor, setFilterMentor] = useState("all");
  const [filterJurusan, setFilterJurusan] = useState("all");

  // Modal Detail Siswa
  const [detailSiswaId, setDetailSiswaId] = useState(null);
  const [mentorPilihanId, setMentorPilihanId] = useState("");
  const [catatanPindah, setCatatanPindah] = useState("");

  useEffect(() => {
    const bump = () => setDataTick((t) => t + 1);
    window.addEventListener("perusahaan-data-changed", bump);
    return () => window.removeEventListener("perusahaan-data-changed", bump);
  }, []);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(""), 3200);
  };

  const semuaSiswa = useMemo(() => getSiswaPerusahaan(), [dataTick]);
  const mentors = useMemo(() => getMentorsPerusahaan(), [dataTick]);
  const riwayat = useMemo(() => getRiwayatMentor(), [dataTick]);

  const mentorAktifList = useMemo(
    () => mentors.filter((m) => m.status === "Aktif"),
    [mentors]
  );

  const jurusanList = useMemo(() => {
    const set = new Set(semuaSiswa.map((s) => s.jurusan).filter(Boolean));
    return Array.from(set);
  }, [semuaSiswa]);

  const siswaAktif = useMemo(
    () => semuaSiswa.filter((s) => s.status === "Aktif"),
    [semuaSiswa]
  );

  const belumAdaMentor = useMemo(
    () => siswaAktif.filter((s) => !s.mentorId),
    [siswaAktif]
  );

  const rataProgres = useMemo(() => {
    if (siswaAktif.length === 0) return 0;
    const total = siswaAktif.reduce((acc, s) => acc + Number(s.progres || 0), 0);
    return Math.round(total / siswaAktif.length);
  }, [siswaAktif]);

  const siswaFiltered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return semuaSiswa.filter((s) => {
      if (filterMentor === "unassigned" && s.mentorId) return false;
      if (
        filterMentor !== "all" &&
        filterMentor !== "unassigned" &&
        String(s.mentorId) !== filterMentor
      ) {
        return false;
      }
      if (filterJurusan !== "all" && s.jurusan !== filterJurusan) return false;

      if (!q) return true;
      return (
        String(s.nama || "").toLowerCase().includes(q) ||
        String(s.nisn || "").toLowerCase().includes(q) ||
        String(s.kelas || "").toLowerCase().includes(q) ||
        String(s.jurusan || "").toLowerCase().includes(q) ||
        String(s.mentorNama || "").toLowerCase().includes(q) ||
        String(s.guruPembimbing || "").toLowerCase().includes(q)
      );
    });
  }, [semuaSiswa, search, filterMentor, filterJurusan]);

  const activeSiswa = useMemo(
    () => semuaSiswa.find((s) => s.id === detailSiswaId) || null,
    [semuaSiswa, detailSiswaId]
  );

  const riwayatSiswaAktif = useMemo(() => {
    if (!activeSiswa) return [];
    return riwayat.filter((r) => r.siswaId === activeSiswa.id);
  }, [riwayat, activeSiswa]);

  const bukaDetailSiswa = (siswa) => {
    setDetailSiswaId(siswa.id);
    setMentorPilihanId(siswa.mentorId ? String(siswa.mentorId) : "");
    setCatatanPindah("");
  };

  const handleSimpanMentorSiswa = (e) => {
    e.preventDefault();
    if (!activeSiswa || !mentorPilihanId) return;
    if (Number(mentorPilihanId) === Number(activeSiswa.mentorId)) {
      setDetailSiswaId(null);
      return;
    }

    const mentorTujuan = mentors.find((m) => m.id === Number(mentorPilihanId));
    pindahMentorSiswa({
      siswaIds: [activeSiswa.id],
      mentorBaruId: Number(mentorPilihanId),
      alasan:
        catatanPindah.trim() ||
        (activeSiswa.mentorId
          ? "Penyesuaian pembimbing lapangan"
          : "Pembagian mentor lapangan awal"),
    });

    showToast(
      `${activeSiswa.nama} berhasil ditugaskan ke ${mentorTujuan?.nama || "mentor baru"}.`
    );
    setDetailSiswaId(null);
  };

  const toastEl = toast ? (
    <div className="fixed bottom-5 left-1/2 z-50 flex -translate-x-1/2 items-center gap-2 rounded-full bg-[#0D3B22] px-4 py-2.5 text-xs font-bold text-white shadow-lg">
      <CheckCircle2 className="h-4 w-4 text-[#F5E000]" />
      <span>{toast}</span>
    </div>
  ) : null;

  return (
    <PerusahaanLayout
      title="Data Siswa PKL"
      subtitle="Pantau seluruh siswa PKL aktif dan mentor penanggung jawabnya"
      toastEl={toastEl}
    >
      <div className="space-y-5">
        {/* 1. KPI CARDS — 4 Kolom Bersih */}
        <section className="grid grid-cols-2 gap-3.5 sm:gap-4 xl:grid-cols-4">
          <div className="rounded-2xl border border-gray-200/80 bg-white p-4 sm:p-5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] sm:text-xs font-medium text-gray-500">
                Total Siswa PKL
              </span>
              <GraduationCap className="h-4 w-4 text-[#1B5E3A]" />
            </div>
            <p className="mt-2.5 sm:mt-3 text-2xl sm:text-3xl font-extrabold tracking-tight text-[#111827]">
              {semuaSiswa.length}
            </p>
            <p className="mt-1.5 text-[11px] sm:text-xs font-semibold text-[#1B5E3A]">
              penempatan SMKN 2 Pekanbaru
            </p>
          </div>

          <div className="rounded-2xl border border-gray-200/80 bg-white p-4 sm:p-5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] sm:text-xs font-medium text-gray-500">
                Siswa Aktif
              </span>
              <Users className="h-4 w-4 text-[#1B5E3A]" />
            </div>
            <p className="mt-2.5 sm:mt-3 text-2xl sm:text-3xl font-extrabold tracking-tight text-[#111827]">
              {siswaAktif.length}
            </p>
            <p className="mt-1.5 text-[11px] sm:text-xs font-semibold text-gray-500">
              periode TA 2026/2027
            </p>
          </div>

          <div className="rounded-2xl border border-gray-200/80 bg-white p-4 sm:p-5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] sm:text-xs font-medium text-gray-500">
                Belum Ada Mentor
              </span>
              <AlertCircle
                className={`h-4 w-4 ${
                  belumAdaMentor.length > 0 ? "text-rose-600" : "text-[#1B5E3A]"
                }`}
              />
            </div>
            <p className="mt-2.5 sm:mt-3 text-2xl sm:text-3xl font-extrabold tracking-tight text-[#111827]">
              {belumAdaMentor.length}
            </p>
            <p
              className={`mt-1.5 text-[11px] sm:text-xs font-semibold ${
                belumAdaMentor.length > 0 ? "text-rose-600" : "text-gray-500"
              }`}
            >
              {belumAdaMentor.length > 0 ? "perlu pembagian" : "semua siswa terbagi"}
            </p>
          </div>

          <div className="rounded-2xl border border-gray-200/80 bg-white p-4 sm:p-5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] sm:text-xs font-medium text-gray-500">
                Rata-rata Progres
              </span>
              <TrendingUp className="h-4 w-4 text-[#1B5E3A]" />
            </div>
            <p className="mt-2.5 sm:mt-3 text-2xl sm:text-3xl font-extrabold tracking-tight text-[#111827]">
              {rataProgres}%
            </p>
            <p className="mt-1.5 text-[11px] sm:text-xs font-semibold text-gray-500">
              capaian jurnal & kehadiran
            </p>
          </div>
        </section>

        {/* 2. TABEL DATA SISWA PKL */}
        <section className="rounded-2xl border border-gray-200/80 bg-white p-5 sm:p-6">
          <div className="flex flex-col justify-between gap-4 border-b border-gray-100 pb-4 lg:flex-row lg:items-center">
            <div>
              <h2 className="text-base font-extrabold tracking-tight text-[#111827]">
                Daftar Siswa PKL ({siswaFiltered.length})
              </h2>
              <p className="mt-0.5 text-xs text-gray-500">
                Data siswa penempatan sekolah beserta pembimbing lapangan dan guru sekolah
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Cari nama, NISN, mentor..."
                  className="w-56 rounded-xl border border-gray-200/90 bg-[#F6F7F5] py-2 pl-8 pr-3 text-xs text-gray-700 placeholder:text-gray-400 focus:border-[#1B5E3A] focus:bg-white focus:outline-none"
                />
              </div>

              <select
                value={filterMentor}
                onChange={(e) => setFilterMentor(e.target.value)}
                className="rounded-xl border border-gray-200/90 bg-[#F6F7F5] px-3 py-2 text-xs font-semibold text-gray-700 focus:border-[#1B5E3A] focus:bg-white focus:outline-none"
              >
                <option value="all">Semua Mentor</option>
                <option value="unassigned">Belum Ada Mentor</option>
                {mentors.map((m) => (
                  <option key={m.id} value={String(m.id)}>
                    {m.nama}
                  </option>
                ))}
              </select>

              <select
                value={filterJurusan}
                onChange={(e) => setFilterJurusan(e.target.value)}
                className="rounded-xl border border-gray-200/90 bg-[#F6F7F5] px-3 py-2 text-xs font-semibold text-gray-700 focus:border-[#1B5E3A] focus:bg-white focus:outline-none"
              >
                <option value="all">Semua Jurusan</option>
                {jurusanList.map((j) => (
                  <option key={j} value={j}>
                    {j}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-gray-100 text-[10px] font-bold uppercase tracking-wider text-gray-400">
                  <th className="pb-3">SISWA</th>
                  <th className="pb-3">MENTOR LAPANGAN</th>
                  <th className="pb-3">GURU PEMBIMBING</th>
                  <th className="pb-3">PROGRES & STATUS</th>
                  <th className="pb-3 text-right">AKSI</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {siswaFiltered.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-10 text-center text-xs text-gray-400">
                      Tidak ada siswa PKL yang cocok dengan pencarian atau filter ini.
                    </td>
                  </tr>
                ) : (
                  siswaFiltered.map((s) => {
                    const belumMentor = !s.mentorId;
                    return (
                      <tr
                        key={s.id}
                        className="transition-colors hover:bg-gray-50/70"
                      >
                        <td className="py-3.5 pr-4">
                          <div className="flex items-center gap-3">
                            <AvatarSiswa nama={s.nama} foto={s.foto} size="sm" />
                            <div className="min-w-0">
                              <p className="truncate text-xs font-bold text-[#111827]">
                                {s.nama}
                              </p>
                              <span className="mt-0.5 inline-block rounded-md bg-gray-100 px-1.5 py-0.5 text-[10.5px] font-medium text-gray-600">{s.nisn}</span>
                            </div>
                          </div>
                        </td>

                        <td className="py-3.5 pr-4">
                          <p
                            className={`text-xs font-semibold ${
                              belumMentor ? "text-rose-600" : "text-gray-800"
                            }`}
                          >
                            {s.mentorNama}
                          </p>
                          <p className="text-[11px] text-gray-400">{s.mentorJabatan}</p>
                        </td>

                        <td className="py-3.5 pr-4">
                          <p className="text-xs font-medium text-gray-800">
                            {s.guruPembimbing}
                          </p>
                          <p className="text-[11px] text-gray-400">{s.periode}</p>
                        </td>

                        <td className="py-3.5 pr-4">
                          {belumMentor ? (
                            <span className="inline-flex items-center rounded-full bg-rose-50 px-2.5 py-1 text-[11px] font-bold text-rose-700">
                              Perlu pilih mentor
                            </span>
                          ) : (
                            <div className="w-36">
                              <div className="flex items-center justify-between text-[11px] font-bold text-[#1B5E3A]">
                                <span>Aktif</span>
                                <span>{s.progres}%</span>
                              </div>
                              <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-gray-100">
                                <div
                                  className="h-full rounded-full bg-[#1B5E3A]"
                                  style={{ width: `${Math.min(100, s.progres)}%` }}
                                />
                              </div>
                            </div>
                          )}
                        </td>

                        <td className="py-3.5 text-right">
                          <button
                            type="button"
                            onClick={() => bukaDetailSiswa(s)}
                            className="inline-flex w-[64px] cursor-pointer items-center justify-between whitespace-nowrap text-xs font-bold text-[#1B5E3A] hover:underline"
                          >
                            <span>Detail</span>
                            <ChevronRight className="h-3.5 w-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      {/* MODAL DETAIL SISWA & PENGATURAN MENTOR */}
      {activeSiswa && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4">
          <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-gray-200 bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between border-b border-gray-100 pb-4">
              <div className="flex items-center gap-3">
                <AvatarSiswa nama={activeSiswa.nama} foto={activeSiswa.foto} size="md" />
                <div>
                  <h3 className="text-base font-extrabold text-[#111827]">
                    {activeSiswa.nama}
                  </h3>
                  <p className="text-xs text-gray-500">
                    NISN {activeSiswa.nisn} · {activeSiswa.kelas} · {activeSiswa.sekolah}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDetailSiswaId(null)}
                className="cursor-pointer rounded-lg p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Ringkasan Kehadiran, Jurnal & Guru Pembimbing */}
            <div className="mt-4 grid grid-cols-2 gap-3">
              <div className="rounded-xl bg-[#F6F7F5] p-3.5">
                <div className="flex items-center gap-1.5 text-[11px] font-medium text-gray-500">
                  <Calendar className="h-3.5 w-3.5 text-[#1B5E3A]" />
                  <span>Kehadiran PKL</span>
                </div>
                <p className="mt-1 text-sm font-extrabold text-[#111827]">
                  {activeSiswa.hadirHari} / {activeSiswa.totalHari} hari
                </p>
                <p className="text-[11px] text-gray-500">{activeSiswa.periode}</p>
              </div>

              <div className="rounded-xl bg-[#F6F7F5] p-3.5">
                <div className="flex items-center gap-1.5 text-[11px] font-medium text-gray-500">
                  <BookOpen className="h-3.5 w-3.5 text-[#1B5E3A]" />
                  <span>Jurnal Kegiatan</span>
                </div>
                <p className="mt-1 text-sm font-extrabold text-[#111827]">
                  {activeSiswa.jurnalDisetujui} disetujui
                </p>
                <p className="text-[11px] text-gray-500">
                  {activeSiswa.jurnalMenunggu} menunggu validasi
                </p>
              </div>
            </div>

            {/* Info Guru Pembimbing Sekolah */}
            <div className="mt-3 flex items-center justify-between rounded-xl border border-gray-200/80 px-4 py-3 text-xs">
              <div>
                <p className="text-[11px] text-gray-400">Guru Pembimbing Sekolah</p>
                <p className="font-bold text-[#111827]">{activeSiswa.guruPembimbing}</p>
              </div>
              <div className="flex items-center gap-1.5 font-semibold text-[#1B5E3A]">
                <Phone className="h-3.5 w-3.5" />
                <span>{formatNomorWa(activeSiswa.guruNoWa) || "-"}</span>
              </div>
            </div>

            {/* Form Tentukan / Ganti Mentor Lapangan */}
            <form
              onSubmit={handleSimpanMentorSiswa}
              className="mt-4 space-y-3 border-t border-gray-100 pt-4"
            >
              <div>
                <label className="flex items-center gap-1.5 text-xs font-bold text-gray-800">
                  <UserCheck className="h-3.5 w-3.5 text-[#1B5E3A]" />
                  <span>Mentor Lapangan Penanggung Jawab</span>
                </label>
                <select
                  required
                  value={mentorPilihanId}
                  onChange={(e) => setMentorPilihanId(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-gray-200 bg-[#F6F7F5] px-3.5 py-2 text-xs font-semibold text-gray-900 focus:border-[#1B5E3A] focus:bg-white focus:outline-none"
                >
                  <option value="">-- Pilih akun mentor aktif --</option>
                  {mentorAktifList.map((m) => (
                    <option key={m.id} value={String(m.id)}>
                      {m.nama} — {m.jabatan} ({m.siswaCount}/{m.kuotaIdeal} siswa)
                    </option>
                  ))}
                </select>
              </div>

              {Number(mentorPilihanId) !== Number(activeSiswa.mentorId) &&
                mentorPilihanId !== "" && (
                  <div>
                    <label className="block text-xs font-bold text-gray-700">
                      Catatan Perubahan Mentor
                    </label>
                    <input
                      type="text"
                      value={catatanPindah}
                      onChange={(e) => setCatatanPindah(e.target.value)}
                      placeholder="Contoh: Pembagian mentor lapangan awal"
                      className="mt-1 w-full rounded-xl border border-gray-200 bg-[#F6F7F5] px-3.5 py-2 text-xs text-gray-900 focus:border-[#1B5E3A] focus:bg-white focus:outline-none"
                    />
                  </div>
                )}

              {riwayatSiswaAktif.length > 0 && (
                <div className="pt-1">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
                    RIWAYAT MENTOR SISWA INI
                  </p>
                  <div className="mt-1.5 space-y-1 text-[11px] text-gray-600">
                    {riwayatSiswaAktif.slice(0, 3).map((r) => (
                      <p key={r.id}>
                        <span className="font-semibold text-gray-800">{r.mentorLama}</span>{" "}
                        → <span className="font-bold text-[#1B5E3A]">{r.mentorBaru}</span>{" "}
                        ({r.alasan})
                      </p>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex items-center justify-end gap-2 border-t border-gray-100 pt-4">
                <button
                  type="button"
                  onClick={() => setDetailSiswaId(null)}
                  className="cursor-pointer rounded-xl border border-gray-200 bg-white px-4 py-2 text-xs font-bold text-gray-600 hover:bg-gray-50"
                >
                  Tutup
                </button>
                <button
                  type="submit"
                  className="cursor-pointer rounded-xl bg-[#1B5E3A] px-4 py-2 text-xs font-bold text-white hover:bg-[#154A2E]"
                >
                  Simpan Mentor
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </PerusahaanLayout>
  );
}
