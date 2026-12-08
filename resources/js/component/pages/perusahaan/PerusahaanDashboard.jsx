import { useMemo, useState } from "react";
import { Link } from "../../../utils/router";
import {
  AlertTriangle,
  ArrowUpRight,
  Award,
  ChevronLeft,
  ChevronRight,
  FileCheck2,
  FileText,
  Gauge,
  Users,
} from "lucide-react";
import PerusahaanLayout from "../../layout/PerusahaanLayout";
import AvatarSiswa from "../../ui/AvatarSiswa";
import { Badge, Button, Card, EmptyState } from "../../guru/ui";
import { formatTanggalPendek } from "../../mentor/ui";
import { getPerusahaanSession } from "../../../utils/perusahaanAuth";
import {
  getNilai,
  listJurnal,
  listLaporan,
  listPenempatan,
  usePerusahaanLiveSync,
} from "../../../utils/perusahaanData";

function sapaanWaktu() {
  const jam = new Date().getHours();
  if (jam < 11) return "Selamat pagi";
  if (jam < 15) return "Selamat siang";
  if (jam < 19) return "Selamat sore";
  return "Selamat malam";
}

export default function PerusahaanDashboard() {
  const akun = getPerusahaanSession();
  usePerusahaanLiveSync(akun?.id);
  const [cari, setCari] = useState("");
  const [idxTindakan, setIdxTindakan] = useState(0);

  const penempatan = listPenempatan();
  const semuaJurnal = listJurnal();
  const semuaLaporan = listLaporan();

  const siswaAktifList = useMemo(
    () => penempatan.filter((p) => !p.terkunci),
    [penempatan]
  );
  const jurnalMenungguList = useMemo(
    () => semuaJurnal.filter((j) => j.status === "Menunggu"),
    [semuaJurnal]
  );

  const totalSiswa = siswaAktifList.length;
  const pendingJurnal = jurnalMenungguList.length;
  const totalDisetujui = semuaJurnal.filter((j) => j.status === "Disetujui").length;
  const sudahDinilaiCount = siswaAktifList.filter(
    (p) => Boolean(getNilai(p.id)?.dinilaiPada)
  ).length;
  const belumDinilaiCount = Math.max(0, totalSiswa - sudahDinilaiCount);

  const namaPerusahaan = akun?.nama || "Perusahaan Mitra";
  const namaPic = akun?.pic_nama || akun?.nama || "Pembimbing Industri";

  const tanggalHariIni = useMemo(
    () =>
      new Date().toLocaleDateString("id-ID", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
      }),
    []
  );

  const jurnalTampil = useMemo(() => {
    const q = cari.trim().toLowerCase();
    if (!q) return jurnalMenungguList;
    return jurnalMenungguList.filter((j) => {
      const nama = String(j.penempatan?.siswa?.nama || "").toLowerCase();
      const uraian = String(j.uraian || j.pelaksanaan || j.namaProject || "").toLowerCase();
      return nama.includes(q) || uraian.includes(q);
    });
  }, [jurnalMenungguList, cari]);

  const amanIdx = jurnalTampil.length > 0 ? idxTindakan % jurnalTampil.length : 0;
  const itemUtama = jurnalTampil[amanIdx] || null;

  const siswaPerhatian = useMemo(() => {
    const q = cari.trim().toLowerCase();
    const mapped = siswaAktifList.map((p) => {
      const menunggu = jurnalMenungguList.filter(
        (j) => String(j.penempatanId) === String(p.id)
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
      .slice(0, 4);
  }, [siswaAktifList, jurnalMenungguList, cari]);

  const kartuMetrik = [
    {
      key: "aktif",
      label: "Siswa aktif",
      angka: totalSiswa,
      sub: `dari ${penempatan.length} siswa bimbingan`,
      to: "/perusahaan/siswa",
      icon: Users,
      iconCls: "bg-emerald-100 text-emerald-800",
    },
    {
      key: "jurnal-baru",
      label: "Jurnal baru",
      angka: pendingJurnal,
      sub: "perlu divalidasi",
      to: "/perusahaan/jurnal",
      icon: FileText,
      iconCls: "bg-rose-100 text-rose-700",
    },
    {
      key: "disetujui",
      label: "Jurnal disetujui",
      angka: totalDisetujui,
      sub: "sudah diverifikasi",
      to: "/perusahaan/jurnal",
      icon: FileCheck2,
      iconCls: "bg-sky-100 text-sky-800",
    },
    {
      key: "nilai",
      label: "Sudah dinilai (4 TP)",
      angka: sudahDinilaiCount,
      sub: `dari ${totalSiswa} siswa aktif`,
      to: "/perusahaan/nilai",
      icon: Award,
      iconCls: "bg-amber-100 text-amber-800",
    },
  ];

  const totalJurnalSemua = semuaJurnal.length;
  const persenProgres =
    totalJurnalSemua > 0
      ? Math.min(100, Math.round((totalDisetujui / totalJurnalSemua) * 100))
      : totalSiswa > 0
        ? Math.min(100, Math.round((sudahDinilaiCount / totalSiswa) * 100))
        : 0;
  const radius = 40;
  const keliling = 2 * Math.PI * radius;
  const offset =
    keliling - (Math.min(100, Math.max(0, persenProgres)) / 100) * keliling;

  return (
    <PerusahaanLayout
      title="Dashboard"
      subtitle={`${tanggalHariIni} · Ringkasan siswa PKL, validasi jurnal, dan penilaian industri`}
      searchValue={cari}
      onSearchChange={setCari}
    >
      <div className="space-y-4 sm:space-y-5">
        {akun?.passwordSementara && (
          <div
            role="status"
            className="flex flex-col justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-950 shadow-2xs sm:flex-row sm:items-center"
          >
            <div className="flex items-start gap-2.5 sm:items-center">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 sm:mt-0" />
              <p className="leading-relaxed">
                <span className="font-bold">Password sementara masih aktif.</span>{" "}
                Demi keamanan akun, segera ganti password Anda melalui menu
                Profil atau tombol di samping.
              </p>
            </div>
            <Link
              to="/perusahaan/profil"
              className="w-fit shrink-0 rounded-xl bg-amber-600 px-3.5 py-2 text-[11px] font-bold text-white transition-colors hover:bg-amber-700"
            >
              Ganti Kata Sandi
            </Link>
          </div>
        )}

        {/* Hero Banner Sapaan */}
        <Card className="p-5 sm:p-6">
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
            <div className="min-w-0">
              <span className="inline-flex items-center gap-2 rounded-full border border-emerald-200/80 bg-emerald-50 px-3 py-1 text-[11px] font-semibold text-emerald-800">
                <span className="h-2 w-2 rounded-full bg-emerald-600" />
                Pembimbing Industri · {namaPerusahaan}
              </span>

              <h2 className="mt-3 text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">
                {sapaanWaktu()}, {namaPic}
              </h2>

              <p className="mt-1 text-xs leading-relaxed text-slate-500 sm:text-sm">
                Ada{" "}
                <span className="font-bold text-rose-600">
                  {pendingJurnal} jurnal baru
                </span>{" "}
                dari siswa PKL yang menunggu validasi Anda.
              </p>
            </div>

            <div className="flex shrink-0 flex-wrap items-center gap-2.5">
              <Link to="/perusahaan/jurnal">
                <Button className="px-4 py-2.5 text-xs">
                  <FileCheck2 className="h-3.5 w-3.5" />
                  Validasi jurnal
                </Button>
              </Link>
              <Link to="/perusahaan/siswa">
                <Button variant="secondary" className="px-4 py-2.5 text-xs">
                  <Users className="h-3.5 w-3.5 text-emerald-800" />
                  Siswa PKL
                </Button>
              </Link>
            </div>
          </div>
        </Card>

        {/* 4 Kartu Metrik */}
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4 sm:gap-4">
          {kartuMetrik.map(({ key, label, angka, sub, to, icon: Icon, iconCls }) => (
            <Link key={key} to={to} className="group block">
              <Card className="flex h-full flex-col justify-between p-4 transition duration-150 group-hover:-translate-y-0.5 group-hover:border-emerald-200 group-hover:shadow-sm sm:p-5">
                <div className="flex items-start justify-between gap-2">
                  <span
                    className={`flex h-9 w-9 items-center justify-center rounded-xl ${iconCls}`}
                  >
                    <Icon className="h-4 w-4" />
                  </span>
                  <ArrowUpRight className="h-4 w-4 text-slate-400 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-emerald-700" />
                </div>

                <div className="mt-4">
                  <p className="text-3xl font-extrabold tracking-tight text-slate-900">
                    {angka}
                  </p>
                  <p className="mt-2 text-xs font-bold text-slate-800">{label}</p>
                  <p className="mt-0.5 text-[11px] font-medium text-slate-500">
                    {sub}
                  </p>
                </div>
              </Card>
            </Link>
          ))}
        </div>

        {/* Baris Tengah: Perlu Tindakan & Siswa Perlu Perhatian */}
        <div className="grid grid-cols-1 gap-4 sm:gap-5 lg:grid-cols-2 lg:items-stretch">
          <Card className="flex h-full flex-col justify-between p-5 sm:p-6">
            <div>
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-800">
                    <AlertTriangle className="h-4 w-4" />
                  </span>
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">
                      Perlu tindakan
                    </h3>
                    <p className="mt-0.5 text-[11px] font-medium text-slate-500">
                      Jurnal siswa yang membutuhkan validasi Anda
                    </p>
                  </div>
                </div>

                <Link
                  to="/perusahaan/jurnal"
                  className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-emerald-800 hover:underline"
                >
                  Lihat semua
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              {itemUtama ? (
                <div className="mt-4 rounded-2xl border border-amber-200/80 bg-amber-50/45 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <AvatarSiswa
                        nama={itemUtama.penempatan?.siswa?.nama || "Siswa PKL"}
                        foto={itemUtama.penempatan?.siswa?.foto}
                        className="h-9 w-9 rounded-full bg-amber-100 text-xs font-bold text-amber-900"
                      />
                      <div className="min-w-0">
                        <p className="truncate text-xs font-bold text-slate-900">
                          {itemUtama.penempatan?.siswa?.nama || "Siswa PKL"}
                        </p>
                        <p className="mt-0.5 truncate text-[11px] font-medium text-slate-500">
                          {formatTanggalPendek(itemUtama.tanggal)} ·{" "}
                          {itemUtama.namaProject || "Jurnal harian"}
                        </p>
                      </div>
                    </div>

                    <Badge tone="amber" upper>
                      {itemUtama.tipe === "project" ? "PROJECT" : "HARIAN"}
                    </Badge>
                  </div>

                  <p className="mt-3 line-clamp-2 text-xs font-medium leading-relaxed text-slate-600">
                    {itemUtama.uraian ||
                      itemUtama.pelaksanaan ||
                      "Entri kegiatan PKL."}
                  </p>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                    {jurnalTampil.length > 1 ? (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          aria-label="Jurnal sebelumnya"
                          onClick={() =>
                            setIdxTindakan(
                              (prev) =>
                                (prev - 1 + jurnalTampil.length) %
                                jurnalTampil.length
                            )
                          }
                          className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:border-emerald-300 hover:text-emerald-800"
                        >
                          <ChevronLeft className="h-3.5 w-3.5" />
                        </button>
                        <span className="px-1 text-[11px] font-semibold text-slate-500">
                          {amanIdx + 1}/{jurnalTampil.length}
                        </span>
                        <button
                          type="button"
                          aria-label="Jurnal berikutnya"
                          onClick={() =>
                            setIdxTindakan(
                              (prev) => (prev + 1) % jurnalTampil.length
                            )
                          }
                          className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:border-emerald-300 hover:text-emerald-800"
                        >
                          <ChevronRight className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ) : (
                      <span />
                    )}

                    <div className="flex flex-wrap items-center gap-2">
                      <Link to="/perusahaan/siswa">
                        <Button variant="secondary" className="px-3.5 py-1.5 text-xs">
                          Lihat siswa
                        </Button>
                      </Link>
                      <Link to="/perusahaan/jurnal">
                        <Button className="px-4 py-1.5 text-xs">Tinjau</Button>
                      </Link>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="mt-4">
                  <EmptyState
                    title="Tidak ada tindakan mendesak"
                    desc="Semua jurnal baru dari siswa sudah divalidasi."
                  />
                </div>
              )}
            </div>
          </Card>

          <Card className="flex h-full flex-col justify-between p-5 sm:p-6">
            <div>
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-800">
                    <Users className="h-4 w-4" />
                  </span>
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">
                      Siswa perlu perhatian
                    </h3>
                    <p className="mt-0.5 text-[11px] font-medium text-slate-500">
                      Jurnal dan penilaian yang perlu dicek
                    </p>
                  </div>
                </div>

                <Link
                  to="/perusahaan/siswa"
                  className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-emerald-800 hover:underline"
                >
                  Semua siswa
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              {siswaPerhatian.length > 0 ? (
                <div className="mt-4 divide-y divide-slate-100">
                  {siswaPerhatian.map((p, idx) => {
                    const namaSiswa = p.siswa?.nama || "Siswa PKL";
                    const subInfo = `${p.siswa?.kelas || "XII"} · ${namaPerusahaan}`;
                    return (
                      <Link
                        key={p.id || idx}
                        to="/perusahaan/siswa"
                        className="group flex items-center justify-between gap-3 rounded-xl px-1.5 py-3 transition first:pt-1 last:pb-1 hover:bg-emerald-50/40"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <AvatarSiswa
                            nama={namaSiswa}
                            foto={p.siswa?.foto}
                            className="h-9 w-9 rounded-full border border-emerald-200/70 bg-emerald-50 text-xs font-bold text-emerald-800"
                          />
                          <div className="min-w-0">
                            <p className="truncate text-xs font-bold text-slate-900 group-hover:text-emerald-800">
                              {namaSiswa}
                            </p>
                            <p className="truncate text-[11px] font-medium text-slate-500">
                              {subInfo}
                            </p>
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-2">
                          <Badge tone={p.menungguJurnal > 0 ? "amber" : "green"}>
                            {p.menungguJurnal > 0
                              ? `${p.menungguJurnal} jurnal belum diverifikasi`
                              : "Terpantau baik"}
                          </Badge>
                          <ChevronRight className="h-4 w-4 shrink-0 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-emerald-700" />
                        </div>
                      </Link>
                    );
                  })}
                </div>
              ) : (
                <div className="mt-4">
                  <EmptyState
                    title="Semua siswa terpantau baik"
                    desc="Belum ada siswa PKL aktif atau semua jurnal sudah diverifikasi."
                  />
                </div>
              )}
            </div>

            <div className="mt-4 border-t border-slate-100 pt-3">
              <p className="text-[11px] font-medium text-slate-500">
                {siswaPerhatian.length} siswa ditampilkan dari{" "}
                {siswaAktifList.length} siswa aktif
              </p>
            </div>
          </Card>
        </div>

        {/* Baris Bawah: Progres PKL */}
        <Card className="p-5 sm:p-6">
          <div className="flex items-start gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-800">
              <Gauge className="h-4 w-4" />
            </span>
            <div>
              <h3 className="text-sm font-bold text-slate-900">Progres PKL</h3>
              <p className="mt-0.5 text-[11px] font-medium text-slate-500">
                Ringkasan validasi jurnal dan penilaian 4 Tujuan Pembelajaran
              </p>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-1 items-center gap-4 lg:grid-cols-[auto_1fr_1fr_1fr]">
            <div className="flex items-center gap-4 pr-2">
              <div className="relative flex h-24 w-24 shrink-0 items-center justify-center">
                <svg
                  className="h-24 w-24 -rotate-90"
                  viewBox="0 0 100 100"
                  aria-hidden="true"
                >
                  <circle
                    cx="50"
                    cy="50"
                    r={radius}
                    fill="none"
                    stroke="#e2e8f0"
                    strokeWidth="10"
                  />
                  <circle
                    cx="50"
                    cy="50"
                    r={radius}
                    fill="none"
                    stroke="#065f46"
                    strokeWidth="10"
                    strokeLinecap="round"
                    strokeDasharray={keliling}
                    strokeDashoffset={offset}
                    className="transition-all duration-300"
                  />
                </svg>
                <span className="absolute text-lg font-extrabold text-slate-900">
                  {persenProgres}%
                </span>
              </div>

              <div>
                <p className="text-xs font-bold text-slate-900">
                  Validasi jurnal
                </p>
                <p className="mt-0.5 text-[11px] font-medium text-slate-500">
                  {totalDisetujui} dari {totalJurnalSemua} jurnal
                </p>
              </div>
            </div>

            <Link
              to="/perusahaan/jurnal"
              className="rounded-2xl border border-slate-200/80 bg-slate-50/50 p-4 transition hover:border-emerald-200 hover:bg-emerald-50/30"
            >
              <p className="text-2xl font-extrabold text-slate-900">
                {pendingJurnal}
              </p>
              <p className="mt-1 text-xs font-medium text-slate-500">
                Jurnal belum diverifikasi
              </p>
            </Link>

            <Link
              to="/perusahaan/nilai"
              className="rounded-2xl border border-slate-200/80 bg-slate-50/50 p-4 transition hover:border-emerald-200 hover:bg-emerald-50/30"
            >
              <p className="text-2xl font-extrabold text-slate-900">
                {belumDinilaiCount}
              </p>
              <p className="mt-1 text-xs font-medium text-slate-500">
                Siswa belum dinilai (4 TP)
              </p>
            </Link>

            <Link
              to="/perusahaan/lapor"
              className="rounded-2xl border border-slate-200/80 bg-slate-50/50 p-4 transition hover:border-emerald-200 hover:bg-emerald-50/30"
            >
              <p className="text-2xl font-extrabold text-slate-900">
                {semuaLaporan.length}
              </p>
              <p className="mt-1 text-xs font-medium text-slate-500">
                Laporan ke guru pembimbing
              </p>
            </Link>
          </div>
        </Card>
      </div>
    </PerusahaanLayout>
  );
}
