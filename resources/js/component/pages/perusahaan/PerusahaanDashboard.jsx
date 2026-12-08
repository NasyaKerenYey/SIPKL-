import { useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowUpRight,
  Award,
  BookOpen,
  ChevronRight,
  Clock,
  Flag,
  Send,
  Users,
} from "lucide-react";
import { Link } from "../../../utils/router";
import PerusahaanLayout from "../../layout/PerusahaanLayout";
import AvatarSiswa from "../../ui/AvatarSiswa";
import { formatTanggalPendek } from "../../mentor/ui";
import { getPerusahaanSession } from "../../../utils/perusahaanAuth";
import {
  getNilai,
  listJurnal,
  listLaporan,
  listPenempatan,
  usePerusahaanLiveSync,
} from "../../../utils/perusahaanData";

const pillClass = (tone) =>
  tone === "red"
    ? "bg-rose-100 text-rose-800"
    : "bg-[#F5E000]/35 text-[#111827]";

export default function PerusahaanDashboard() {
  const akun = getPerusahaanSession();
  usePerusahaanLiveSync(akun?.id);
  const [cari, setCari] = useState("");

  const penempatan = listPenempatan();
  const semuaJurnal = listJurnal();
  const semuaLaporan = listLaporan();

  const siswaAktif = useMemo(
    () => penempatan.filter((p) => !p.terkunci),
    [penempatan]
  );
  const jurnalMenunggu = useMemo(
    () => semuaJurnal.filter((j) => j.status === "Menunggu"),
    [semuaJurnal]
  );
  const jurnalDisetujui = useMemo(
    () => semuaJurnal.filter((j) => j.status === "Disetujui"),
    [semuaJurnal]
  );
  const sudahDinilai = useMemo(
    () => siswaAktif.filter((p) => Boolean(getNilai(p.id)?.dinilaiPada)).length,
    [siswaAktif]
  );
  const belumDinilai = Math.max(0, siswaAktif.length - sudahDinilai);

  const namaPerusahaan = akun?.nama || "Perusahaan Mitra";
  const namaPic = akun?.pic_nama || "Pembimbing Industri";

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

  const q = cari.trim().toLowerCase();

  const semuaSiswaPerhatian = useMemo(() => {
    return siswaAktif
      .map((p) => {
        const tunggu = jurnalMenunggu.filter(
          (j) => String(j.penempatanId) === String(p.id)
        ).length;
        const sudah = Boolean(getNilai(p.id)?.dinilaiPada);

        if (tunggu > 0) {
          return {
            ...p,
            _nama: p.siswa?.nama || "Siswa PKL",
            _kelas: p.siswa?.kelas || "XII",
            _perusahaan: namaPerusahaan,
            _tag: `${tunggu} jurnal belum diverifikasi`,
            _tone: "amber",
            _tunggu: tunggu,
          };
        }
        if (!sudah) {
          return {
            ...p,
            _nama: p.siswa?.nama || "Siswa PKL",
            _kelas: p.siswa?.kelas || "XII",
            _perusahaan: namaPerusahaan,
            _tag: "Belum dinilai 4 TP",
            _tone: "amber",
            _tunggu: 0,
          };
        }
        return null;
      })
      .filter(Boolean)
      .filter((item) => {
        if (!q) return true;
        return [item._nama, item._kelas, item._perusahaan].some((v) =>
          String(v).toLowerCase().includes(q)
        );
      });
  }, [siswaAktif, jurnalMenunggu, namaPerusahaan, q]);

  const daftarTindakan = useMemo(() => {
    const items = [];
    for (const j of jurnalMenunggu) {
      items.push({
        id: `j-${j.id}`,
        nama: j.penempatan?.siswa?.nama || "Siswa PKL",
        jenis: "Validasi Jurnal",
        tanggal: j.tanggal,
        meta: j.uraian || j.pelaksanaan || "Menunggu persetujuan mentor",
        to: "/perusahaan/jurnal",
      });
    }
    for (const l of semuaLaporan) {
      items.push({
        id: `l-${l.id || items.length}`,
        nama: l.siswaNama || "Pengajuan Penghentian PKL",
        jenis: l.status || "Diajukan",
        tanggal: l.tanggal,
        meta: l.alasan || "Diteruskan ke guru pembimbing",
        to: "/perusahaan/lapor",
      });
    }
    if (!q) return items;
    return items.filter((it) =>
      [it.nama, it.jenis, it.meta].some((v) =>
        String(v).toLowerCase().includes(q)
      )
    );
  }, [jurnalMenunggu, semuaLaporan, q]);

  const persenValidasi = useMemo(() => {
    if (!semuaJurnal.length) return 0;
    return Math.round((jurnalDisetujui.length / semuaJurnal.length) * 100);
  }, [semuaJurnal, jurnalDisetujui]);

  return (
    <PerusahaanLayout
      title="Dashboard"
      subtitle={`${tanggalHariIni} · Ringkasan siswa penempatan, validasi jurnal, dan pengajuan PKL di ${namaPerusahaan} (${namaPic})`}
      searchValue={cari}
      onSearchChange={setCari}
    >
      <div className="space-y-5">
        {/* 1. 4 KPI CARDS — Konsep Font & Jarak Persis GuruDashboard */}
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Link
            to="/perusahaan/siswa"
            className="rounded-2xl border border-gray-200/80 border-t-[3px] border-t-[#0D3B22] bg-white p-4 sm:p-5 transition hover:border-[#1B5E3A]/40 hover:shadow-xs"
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] sm:text-xs font-medium text-gray-500">
                Siswa PKL Aktif
              </span>
              <Users className="h-4 w-4 text-[#1B5E3A]" />
            </div>
            <div className="mt-2.5 sm:mt-3 flex items-baseline justify-between gap-2">
              <p className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#111827]">
                {siswaAktif.length}
              </p>
            </div>
            <p className="mt-1.5 text-[11px] sm:text-xs font-semibold text-[#1B5E3A]">
              dari {siswaAktif.length} siswa bimbingan industri
            </p>
          </Link>

          <Link
            to="/perusahaan/jurnal"
            className="rounded-2xl border border-gray-200/80 border-t-[3px] border-t-[#0D3B22] bg-white p-4 sm:p-5 transition hover:border-amber-400/60 hover:shadow-xs"
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] sm:text-xs font-medium text-gray-500">
                Jurnal Menunggu
              </span>
              <Flag className="h-4 w-4 text-amber-600" />
            </div>
            <div className="mt-2.5 sm:mt-3 flex items-baseline justify-between gap-2">
              <p className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#111827]">
                {jurnalMenunggu.length}
              </p>
            </div>
            <p className="mt-1.5 text-[11px] sm:text-xs font-semibold text-amber-600">
              perlu divalidasi mentor
            </p>
          </Link>

          <Link
            to="/perusahaan/jurnal"
            className="rounded-2xl border border-gray-200/80 border-t-[3px] border-t-[#0D3B22] bg-white p-4 sm:p-5 transition hover:border-[#1B5E3A]/40 hover:shadow-xs"
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] sm:text-xs font-medium text-gray-500">
                Jurnal Disetujui
              </span>
              <Clock className="h-4 w-4 text-[#1B5E3A]" />
            </div>
            <div className="mt-2.5 sm:mt-3 flex items-baseline justify-between gap-2">
              <p className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#111827]">
                {jurnalDisetujui.length}
              </p>
            </div>
            <p className="mt-1.5 text-[11px] sm:text-xs font-semibold text-gray-500">
              dari {semuaJurnal.length} jurnal tercatat
            </p>
          </Link>

          <Link
            to="/perusahaan/lapor"
            className="rounded-2xl border border-gray-200/80 border-t-[3px] border-t-[#0D3B22] bg-white p-4 sm:p-5 transition hover:border-[#1B5E3A]/40 hover:shadow-xs"
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] sm:text-xs font-medium text-gray-500">
                Pengajuan Henti
              </span>
              <Send className="h-4 w-4 text-[#1B5E3A]" />
            </div>
            <div className="mt-2.5 sm:mt-3 flex items-baseline justify-between gap-2">
              <p className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#111827]">
                {semuaLaporan.length}
              </p>
            </div>
            <p className="mt-1.5 text-[11px] sm:text-xs font-semibold text-[#1B5E3A]">
              diteruskan ke guru pembimbing
            </p>
          </Link>
        </section>

        {/* 2. MAIN 2-COLUMN GRID (xl:col-span-8 & xl:col-span-4) */}
        <section className="grid grid-cols-1 gap-5 xl:grid-cols-12">
          {/* Kolom Kiri (8 kolom): Siswa Perlu Perhatian & Ringkasan */}
          <div className="flex flex-col justify-between rounded-2xl border border-gray-200/80 border-l-[4px] border-l-[#0D3B22] bg-white p-5 sm:p-6 xl:col-span-8">
            <div>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-base font-bold text-[#111827]">
                    Siswa Perlu Perhatian
                  </h2>
                  <p className="text-xs text-gray-500">
                    Jurnal dan penilaian 4 TP siswa bimbingan yang perlu dicek
                  </p>
                </div>

                <Link
                  to="/perusahaan/siswa"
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
                        <th className="px-3 py-2.5">Periode PKL</th>
                        <th className="px-3 py-2.5">Catatan</th>
                        <th className="py-2.5 pl-3 text-right">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 text-xs">
                      {semuaSiswaPerhatian.slice(0, 4).map((s) => (
                        <tr
                          key={s.id}
                          className="transition hover:bg-[#F6F7F5]/60"
                        >
                          <td className="py-2.5 pr-3">
                            <div className="flex items-center gap-2.5">
                              <AvatarSiswa
                                nama={s._nama}
                                foto={s.siswa?.foto}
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
                          <td className="px-3 py-2.5 text-[11px] font-medium text-gray-700 whitespace-nowrap">
                            {formatTanggalPendek(s.mulai)} – {formatTanggalPendek(s.selesai)}
                          </td>
                          <td className="px-3 py-2.5 whitespace-nowrap">
                            <span
                              className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-bold ${pillClass(
                                s._tone
                              )}`}
                            >
                              {s._tag}
                            </span>
                          </td>
                          <td className="py-2.5 pl-3 text-right whitespace-nowrap">
                            <Link
                              to={
                                s._tunggu > 0
                                  ? "/perusahaan/jurnal"
                                  : `/perusahaan/nilai?siswa=${encodeURIComponent(s.id)}`
                              }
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
                <div className="mt-4 rounded-xl border border-gray-100 bg-[#F6F7F5]/60 px-4 py-7 text-center">
                  <p className="text-xs font-bold text-[#111827]">
                    Semua siswa terpantau baik
                  </p>
                  <p className="mt-1 text-[11px] text-gray-500">
                    Tidak ada jurnal tertunda atau penilaian 4 TP yang belum dilengkapi.
                  </p>
                </div>
              )}
            </div>

            {/* Ringkasan Angka Bawah — Konsep Font Persis GuruDashboard */}
            <div className="mt-4 grid grid-cols-2 gap-3 border-t border-gray-100 pt-4 sm:grid-cols-4">
              <div className="rounded-xl border border-gray-100 bg-[#F6F7F5]/60 p-3">
                <p className="text-[11px] font-medium text-gray-500">
                  Persetujuan Jurnal
                </p>
                <p className="mt-1 text-lg font-extrabold text-[#111827]">
                  {persenValidasi}%
                </p>
              </div>
              <div className="rounded-xl border border-gray-100 bg-[#F6F7F5]/60 p-3">
                <p className="text-[11px] font-medium text-gray-500">
                  Sudah Dinilai
                </p>
                <p className="mt-1 text-lg font-extrabold text-[#111827]">
                  {sudahDinilai}
                </p>
              </div>
              <div className="rounded-xl border border-gray-100 bg-[#F6F7F5]/60 p-3">
                <p className="text-[11px] font-medium text-gray-500">
                  Belum Dinilai
                </p>
                <p className="mt-1 text-lg font-extrabold text-[#111827]">
                  {belumDinilai}
                </p>
              </div>
              <div className="rounded-xl border border-gray-100 bg-[#F6F7F5]/60 p-3">
                <p className="text-[11px] font-medium text-gray-500">
                  Jurnal Menunggu
                </p>
                <p className="mt-1 text-lg font-extrabold text-[#111827]">
                  {jurnalMenunggu.length}
                </p>
              </div>
            </div>
          </div>

          {/* Kolom Kanan (4 kolom): Perlu Tindakan */}
          <div className="flex flex-col justify-between rounded-2xl border border-gray-200/80 border-t-[3px] border-t-[#F5E000] bg-white p-5 sm:p-6 xl:col-span-4">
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
                Jurnal menunggu validasi &amp; pengajuan penghentian PKL
              </p>

              {daftarTindakan.length > 0 ? (
                <div className="mt-4 space-y-2.5">
                  {daftarTindakan.slice(0, 3).map((item) => (
                    <Link
                      key={item.id}
                      to={item.to}
                      className="flex items-center justify-between gap-3 rounded-xl border border-gray-100 bg-[#F6F7F5]/60 p-3 transition hover:border-[#1B5E3A]/30 hover:bg-white"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#0D3B22]/10 text-[#0D3B22]">
                          <AlertTriangle className="h-4 w-4" />
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-xs font-bold text-[#111827]">
                            {item.nama} · {item.jenis}
                          </p>
                          <p className="truncate text-[11px] text-gray-500">
                            {item.tanggal ? `${formatTanggalPendek(item.tanggal)} · ` : ""}
                            {item.meta}
                          </p>
                        </div>
                      </div>
                      <ChevronRight className="h-4 w-4 shrink-0 text-gray-400" />
                    </Link>
                  ))}
                </div>
              ) : (
                <div className="mt-4 rounded-xl border border-gray-100 bg-[#F6F7F5]/60 px-4 py-7 text-center">
                  <p className="text-xs font-bold text-[#111827]">
                    Tidak ada tindakan mendesak
                  </p>
                  <p className="mt-1 text-[11px] text-gray-500">
                    Semua jurnal siswa sudah divalidasi dan tidak ada pengajuan penghentian baru.
                  </p>
                </div>
              )}
            </div>

            <Link
              to={jurnalMenunggu.length > 0 ? "/perusahaan/jurnal" : "/perusahaan/lapor"}
              className="mt-4 flex w-full items-center justify-center rounded-xl border border-gray-200 bg-white py-2.5 text-xs font-bold text-[#111827] transition hover:bg-gray-50"
            >
              Tinjau semua
            </Link>
          </div>
        </section>

        {/* 3. STRIP RINGKASAN BAWAH KHAS PERUSAHAAN */}
        <section className="grid grid-cols-1 gap-4 rounded-2xl border border-[#0D3B22]/20 border-l-[4px] border-l-[#0D3B22] bg-white px-5 py-4 sm:grid-cols-3 sm:items-center">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#0D3B22] text-[#F5E000]">
              <Award className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <p className="truncate text-xs font-bold text-[#111827]">
                Penilaian 4 TP Siswa · {sudahDinilai}/{siswaAktif.length} Selesai
              </p>
              <p className="truncate text-[11px] text-gray-500">
                {belumDinilai > 0
                  ? `${belumDinilai} siswa masih menunggu input nilai industri`
                  : "Seluruh nilai 4 Tujuan Pembelajaran sudah tercatat"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#F5E000]/30 text-[#0D3B22]">
              <BookOpen className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <p className="truncate text-xs font-bold text-[#111827]">
                Validasi Jurnal Harian · {jurnalMenunggu.length} Antrean
              </p>
              <p className="truncate text-[11px] text-gray-500">
                {jurnalDisetujui.length} jurnal telah disetujui pembimbing industri
              </p>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 sm:justify-end">
            <Link
              to="/perusahaan/nilai"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0D3B22] px-3.5 py-2 text-xs font-bold text-white transition hover:bg-[#154A2E]"
            >
              <Award className="h-3.5 w-3.5 text-[#F5E000]" />
              <span>Input Nilai 4 TP</span>
            </Link>
            <Link
              to="/perusahaan/lapor"
              className="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 bg-[#F6F7F5] px-3.5 py-2 text-xs font-bold text-[#111827] transition hover:bg-gray-100"
            >
              <Flag className="h-3.5 w-3.5 text-[#0D3B22]" />
              <span>Lapor PKL</span>
            </Link>
          </div>
        </section>
      </div>
    </PerusahaanLayout>
  );
}
