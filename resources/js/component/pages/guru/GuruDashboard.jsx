import React, { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Clock,
  Flag,
  Gauge,
  Send,
  Users,
} from "lucide-react";
import { Link } from "../../../utils/router";
import { getGuruSession } from "../../../utils/guruAuth";
import { fmtTanggal, getSiswaGuru, ringkasanGuru } from "../../../utils/guruData";
import { Badge, Button, Card, EmptyState } from "../../guru/ui";
import GuruLayout from "../../layout/GuruLayout";

const teksAman = (val, fallback = "") => {
  if (val == null) return fallback;
  if (typeof val === "string" || typeof val === "number") return String(val);
  if (typeof val === "object") {
    return String(val.nama ?? val.name ?? val.label ?? val.judul ?? fallback);
  }
  return fallback;
};

const sapaanWaktu = () => {
  const jam = new Date().getHours();
  if (jam < 11) return "Selamat pagi";
  if (jam < 15) return "Selamat siang";
  if (jam < 18) return "Selamat sore";
  return "Selamat malam";
};

const sapaanNama = (nama) => {
  const bersih = teksAman(nama, "").split(",")[0].trim();
  const bagian = bersih.split(/\s+/).filter(Boolean);
  if (bagian.length >= 2 && /^(Ibu|Bpk|Bapak)$/i.test(bagian[0])) {
    return `${bagian[0]} ${bagian[1]}`;
  }
  return bersih || "Guru Pembimbing";
};

const inisial = (nama) =>
  teksAman(nama, "")
    .split(" ")
    .filter((k) => k && !/\.$|^(Ibu|Bpk|Bapak)$/i.test(k))
    .slice(0, 2)
    .map((k) => k[0])
    .join("")
    .toUpperCase() || "GB";

const tahunAjaranSekarang = () => {
  const now = new Date();
  const y = now.getFullYear();
  const m = now.getMonth() + 1;
  return m >= 7 ? `${y}/${y + 1}` : `${y - 1}/${y}`;
};

const persenPeriode = (periode) => {
  const a = new Date(periode?.mulai).getTime();
  const b = new Date(periode?.selesai).getTime();
  if (!(b > a)) return null;
  return Math.round(Math.min(1, Math.max(0, (Date.now() - a) / (b - a))) * 100);
};

const badgeToneJenis = (jenis) => {
  const s = teksAman(jenis, "").toLowerCase();
  if (s.includes("penghentian")) return "red";
  return "amber";
};

export default function GuruDashboard() {
  const akun = getGuruSession();
  const [dataTick, setDataTick] = useState(0);
  const [idxTindakan, setIdxTindakan] = useState(0);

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

  const amanIdx = daftarTindakan.length > 0 ? idxTindakan % daftarTindakan.length : 0;
  const itemUtama = daftarTindakan[amanIdx] || null;

  const namaTindakan = itemUtama
    ? teksAman(
        itemUtama.siswa?.nama ?? itemUtama.siswaNama ?? itemUtama.nama,
        "Siswa Bimbingan"
      )
    : "";
  const mentorTindakan = itemUtama
    ? teksAman(itemUtama.mentorNama ?? itemUtama.mentor, "")
    : "";
  const jenisTindakan = itemUtama
    ? teksAman(itemUtama.jenis ?? itemUtama.status, "Masalah")
    : "";
  const uraianTindakan = itemUtama
    ? teksAman(
        itemUtama.uraian ?? itemUtama.catatan ?? itemUtama.ringkasan,
        "Laporan mentor memerlukan pemeriksaan dan tindak lanjut Anda."
      )
    : "";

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

  const kartuMetrik = [
    {
      key: "aktif",
      label: "Siswa aktif",
      angka: jumlahSiswaAktif,
      sub: `dari ${semuaSiswa.length} siswa bimbingan`,
      to: "/guru/siswa",
      icon: Users,
      iconCls: "bg-emerald-100 text-emerald-800",
    },
    {
      key: "laporan",
      label: "Laporan baru",
      angka: jumlahLaporanBaru,
      sub: "perlu ditinjau",
      to: "/guru/laporan",
      icon: Flag,
      iconCls: "bg-rose-100 text-rose-700",
    },
    {
      key: "menunggu",
      label: "Menunggu data",
      angka: jumlahMenungguData,
      sub: "dari mentor",
      to: "/guru/laporan",
      icon: Clock,
      iconCls: "bg-amber-100 text-amber-800",
    },
    {
      key: "admin",
      label: "Menunggu admin",
      angka: jumlahMenungguAdmin,
      sub: "sudah diteruskan",
      to: "/guru/laporan",
      icon: Send,
      iconCls: "bg-sky-100 text-sky-800",
    },
  ];

  const radius = 40;
  const keliling = 2 * Math.PI * radius;
  const offset =
    keliling - (Math.min(100, Math.max(0, rataProgres)) / 100) * keliling;

  return (
    <GuruLayout
      title="Dashboard"
      subtitle={`${tanggalHariIni} · Ringkasan siswa bimbingan dan laporan dari mentor`}
    >
      <div className="space-y-4 sm:space-y-5">
        {/* Hero Banner Sapaan */}
        <Card className="p-5 sm:p-6">
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
            <div className="min-w-0">
              <span className="inline-flex items-center gap-2 rounded-full border border-emerald-200/80 bg-emerald-50 px-3 py-1 text-[11px] font-semibold text-emerald-800">
                <span className="h-2 w-2 rounded-full bg-emerald-600" />
                Guru Pembimbing · TA Tahun Ajaran {tahunAjaranSekarang()}
              </span>

              <h2 className="mt-3 text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">
                {sapaanWaktu()}, {sapaanNama(akun.nama)}
              </h2>

              <p className="mt-1 text-xs leading-relaxed text-slate-500 sm:text-sm">
                Ada{" "}
                <span className="font-bold text-rose-600">
                  {jumlahLaporanBaru} laporan baru
                </span>{" "}
                dari mentor yang menunggu tindak lanjut Anda.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <Link to="/guru/laporan">
                <Button className="px-4 py-2.5 text-xs">
                  <Flag className="h-3.5 w-3.5" />
                  Tinjau laporan
                </Button>
              </Link>
              <Link to="/guru/siswa">
                <Button variant="secondary" className="px-4 py-2.5 text-xs">
                  <Users className="h-3.5 w-3.5 text-emerald-800" />
                  Siswa Bimbingan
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
          {/* Kartu Kiri: Perlu tindakan */}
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
                      Laporan mentor yang membutuhkan tindak lanjut Anda
                    </p>
                  </div>
                </div>

                <Link
                  to="/guru/laporan"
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
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-amber-100 text-xs font-bold text-amber-900">
                        {inisial(namaTindakan)}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-xs font-bold text-slate-900">
                          {namaTindakan}
                        </p>
                        <p className="mt-0.5 truncate text-[11px] font-medium text-slate-500">
                          {itemUtama.tanggal ? fmtTanggal(itemUtama.tanggal) : "Terbaru"}
                          {mentorTindakan ? ` · ${mentorTindakan}` : ""}
                        </p>
                      </div>
                    </div>

                    <Badge tone={badgeToneJenis(jenisTindakan)} upper>
                      {jenisTindakan}
                    </Badge>
                  </div>

                  <p className="mt-3 text-xs font-medium leading-relaxed text-slate-600">
                    {uraianTindakan}
                  </p>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                    {daftarTindakan.length > 1 ? (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          aria-label="Laporan sebelumnya"
                          onClick={() =>
                            setIdxTindakan(
                              (prev) =>
                                (prev - 1 + daftarTindakan.length) %
                                daftarTindakan.length
                            )
                          }
                          className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:border-emerald-300 hover:text-emerald-800"
                        >
                          <ChevronLeft className="h-3.5 w-3.5" />
                        </button>
                        <span className="px-1 text-[11px] font-semibold text-slate-500">
                          {amanIdx + 1}/{daftarTindakan.length}
                        </span>
                        <button
                          type="button"
                          aria-label="Laporan berikutnya"
                          onClick={() =>
                            setIdxTindakan((prev) => (prev + 1) % daftarTindakan.length)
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
                      {itemUtama.siswaId ? (
                        <Link to={`/guru/siswa/${itemUtama.siswaId}`}>
                          <Button variant="secondary" className="px-3.5 py-1.5 text-xs">
                            Lihat profil siswa
                          </Button>
                        </Link>
                      ) : null}
                      <Link to="/guru/laporan">
                        <Button className="px-4 py-1.5 text-xs">Tinjau</Button>
                      </Link>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="mt-4">
                  <EmptyState
                    title="Tidak ada tindakan mendesak"
                    desc="Semua laporan baru dari mentor sudah ditindaklanjuti."
                  />
                </div>
              )}
            </div>
          </Card>

          {/* Kartu Kanan: Siswa perlu perhatian */}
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
                      Kehadiran dan jurnal yang perlu dicek
                    </p>
                  </div>
                </div>

                <Link
                  to="/guru/siswa"
                  className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-emerald-800 hover:underline"
                >
                  Semua siswa
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              {semuaSiswaPerhatian.length > 0 ? (
                <div className="mt-4 divide-y divide-slate-100">
                  {semuaSiswaPerhatian.slice(0, 4).map((s) => (
                    <Link
                      key={s.id}
                      to={`/guru/siswa/${s.id}`}
                      className="group flex items-center justify-between gap-3 rounded-xl px-1.5 py-3 transition first:pt-1 last:pb-1 hover:bg-emerald-50/40"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-emerald-200/70 bg-emerald-50 text-xs font-bold text-emerald-800">
                          {inisial(s._nama)}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-xs font-bold text-slate-900 group-hover:text-emerald-800">
                            {s._nama}
                          </p>
                          <p className="truncate text-[11px] font-medium text-slate-500">
                            {s._perusahaan}
                          </p>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-2">
                        <Badge tone={s._tone}>{s._tag}</Badge>
                        <ChevronRight className="h-4 w-4 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-emerald-700" />
                      </div>
                    </Link>
                  ))}
                </div>
              ) : (
                <div className="mt-4">
                  <EmptyState
                    title="Semua siswa terpantau baik"
                    desc="Tidak ada catatan keterlambatan, alpa, atau jurnal tertunda."
                  />
                </div>
              )}
            </div>

            <div className="mt-4 border-t border-slate-100 pt-3">
              <p className="text-[11px] font-medium text-slate-500">
                {semuaSiswaPerhatian.length} siswa perlu perhatian dari{" "}
                {jumlahSiswaAktif} siswa aktif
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
                Rata-rata seluruh siswa aktif dan catatan minggu ini
              </p>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-1 items-center gap-4 lg:grid-cols-[auto_1fr_1fr_1fr]">
            {/* Donut Chart & Rata-rata */}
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
                  {rataProgres}%
                </span>
              </div>

              <div>
                <p className="text-xs font-bold text-slate-900">
                  Rata-rata progres
                </p>
                <p className="mt-0.5 text-[11px] font-medium text-slate-500">
                  dari {jumlahSiswaAktif} siswa aktif
                </p>
              </div>
            </div>

            {/* 3 Kotak Catatan Minggu Ini */}
            <Link
              to="/guru/siswa"
              className="rounded-2xl border border-slate-200/80 bg-slate-50/50 p-4 transition hover:border-emerald-200 hover:bg-emerald-50/30"
            >
              <p className="text-2xl font-extrabold text-slate-900">
                {catatanMingguIni.terlambat}
              </p>
              <p className="mt-1 text-xs font-medium text-slate-500">
                Terlambat
              </p>
            </Link>

            <Link
              to="/guru/siswa"
              className="rounded-2xl border border-slate-200/80 bg-slate-50/50 p-4 transition hover:border-emerald-200 hover:bg-emerald-50/30"
            >
              <p className="text-2xl font-extrabold text-slate-900">
                {catatanMingguIni.alpa}
              </p>
              <p className="mt-1 text-xs font-medium text-slate-500">Alpa</p>
            </Link>

            <Link
              to="/guru/siswa"
              className="rounded-2xl border border-slate-200/80 bg-slate-50/50 p-4 transition hover:border-emerald-200 hover:bg-emerald-50/30"
            >
              <p className="text-2xl font-extrabold text-slate-900">
                {catatanMingguIni.jurnalBelum}
              </p>
              <p className="mt-1 text-xs font-medium text-slate-500">
                Jurnal belum diverifikasi
              </p>
            </Link>
          </div>
        </Card>
      </div>
    </GuruLayout>
  );
}
