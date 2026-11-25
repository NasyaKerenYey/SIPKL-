import React, { useMemo, useState } from "react";
import { Head, usePage } from "@inertiajs/react";
import Sidebar from "../component/layout/Sidebar";
import { getUser } from "../utils/auth";
import { ASPEK_NILAI } from "../utils/mentorData";
import {
  Award,
  BarChart3,
  BookOpenCheck,
  Building2,
  CheckCircle2,
  Clock,
  FileText,
  GraduationCap,
  Lock,
  Menu,
  Printer,
  Sparkles,
  UserCheck,
} from "lucide-react";

const getPredikat = (skor) => {
  if (skor >= 90)
    return {
      huruf: "A",
      label: "Sangat Baik",
      warna: "bg-emerald-100 text-emerald-700 border-emerald-200",
    };
  if (skor >= 80)
    return {
      huruf: "B",
      label: "Baik",
      warna: "bg-sky-100 text-sky-700 border-sky-200",
    };
  if (skor >= 70)
    return {
      huruf: "C",
      label: "Cukup",
      warna: "bg-amber-100 text-amber-700 border-amber-200",
    };
  return {
    huruf: "D",
    label: "Kurang",
    warna: "bg-rose-100 text-rose-700 border-rose-200",
  };
};

const DESKRIPSI_ASPEK = {
  disiplin:
    "Ketepatan waktu hadir, kepatuhan terhadap tata tertib perusahaan, serta etika kerja.",
  kompetensi:
    "Penguasaan keterampilan kejuruan, ketelitian menyelesaikan tugas, serta pemecahan masalah.",
  komunikasi:
    "Kemampuan berkomunikasi dengan pembimbing, inisiatif, dan kolaborasi dalam tim kerja.",
};

function bacaPenilaianDariMentor(user) {
  try {
    const raw = localStorage.getItem("sipkl_mentor_db");
    if (!raw) return null;
    const db = JSON.parse(raw);
    const penempatanList = db?.penempatan || [];
    return (
      penempatanList.find(
        (p) =>
          (user?.email &&
            p.siswa?.email?.toLowerCase() === user.email.toLowerCase()) ||
          (user?.name &&
            p.siswa?.nama?.toLowerCase() === user.name.toLowerCase()),
      ) || null
    );
  } catch {
    return null;
  }
}

export default function Nilai() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { props } = usePage();
  const user = props?.auth?.user || getUser();

  const dataPenilaian = useMemo(() => {
    // 1. Props Inertia dari backend
    if (props?.penilaian) {
      const p = props.penilaian;
      const nilaiMentor = Number(p.nilai_mentor ?? 0);
      const nilaiGuru = Number(p.nilai_guru ?? 0);
      const nilaiAkhir =
        p.nilai_akhir != null
          ? Number(p.nilai_akhir)
          : Math.round(((nilaiMentor + nilaiGuru) / 2) * 10) / 10;

      return {
        sudahDinilai: true,
        terkunciPermanen: true,
        tahunAjaran: p.tahun_ajaran?.nama || "2026 / 2027",
        kelas: p.siswa?.jurusan || "XII RPL 1",
        nis: p.siswa?.nis || "202410088",
        perusahaan: p.perusahaan?.nama || "PT Netviro Indonesia",
        mentor: p.mentor?.name || "Andi Pratama",
        guru: p.guru?.name || "Budi Santoso, S.Kom",
        nilaiMentor,
        nilaiGuru,
        nilaiAkhir,
        catatan:
          p.catatan ||
          "Telah menyelesaikan program Praktik Kerja Lapangan (PKL) dengan sangat baik.",
        detailIndustri: ASPEK_NILAI.map((a) => ({
          ...a,
          skor: Number(p.detail_mentor?.[a.key] ?? nilaiMentor),
          deskripsi: DESKRIPSI_ASPEK[a.key],
        })),
      };
    }

    // 2. Sinkronisasi dari input Mentor di localStorage (sipkl_mentor_db)
    const penempatan = bacaPenilaianDariMentor(user);
    const nilaiMentorObj = penempatan?.nilai;

    if (
      nilaiMentorObj &&
      ASPEK_NILAI.some((a) => typeof nilaiMentorObj[a.key] === "number")
    ) {
      const detailIndustri = ASPEK_NILAI.map((aspek) => ({
        ...aspek,
        skor: Number(nilaiMentorObj[aspek.key] ?? 0),
        deskripsi: DESKRIPSI_ASPEK[aspek.key],
      }));
      const nilaiMentor =
        Math.round(
          (detailIndustri.reduce((acc, item) => acc + item.skor, 0) /
            detailIndustri.length) *
            10,
        ) / 10;
      const nilaiGuru = Number(penempatan?.nilaiGuru ?? 90);
      const nilaiAkhir =
        Math.round(((nilaiMentor + nilaiGuru) / 2) * 10) / 10;
      const jumlahSimpan = nilaiMentorObj.log?.length ?? 1;

      return {
        sudahDinilai: true,
        terkunciPermanen: Boolean(penempatan?.terkunci || jumlahSimpan >= 2),
        tahunAjaran: "2026 / 2027",
        kelas: penempatan?.siswa?.kelas || "XII RPL 1",
        nis: penempatan?.siswa?.nis || "202410088",
        perusahaan: penempatan?.perusahaan?.nama || "PT Netviro Indonesia",
        mentor: penempatan?.mentor?.nama || "Andi Pratama",
        guru: "Budi Santoso, S.Kom",
        nilaiMentor,
        nilaiGuru,
        nilaiAkhir,
        catatan:
          nilaiMentorObj.catatan ||
          "Siswa menunjukkan kedisiplinan, tanggung jawab, dan penguasaan teknis yang baik selama melaksanakan PKL.",
        detailIndustri,
      };
    }

    // 3. Fallback pratinjau sementara
    const detailDefault = [
      {
        key: "disiplin",
        label: "Disiplin & Kehadiran",
        skor: 92,
        deskripsi: DESKRIPSI_ASPEK.disiplin,
      },
      {
        key: "kompetensi",
        label: "Kompetensi Teknis",
        skor: 88,
        deskripsi: DESKRIPSI_ASPEK.kompetensi,
      },
      {
        key: "komunikasi",
        label: "Komunikasi & Kerja Sama",
        skor: 90,
        deskripsi: DESKRIPSI_ASPEK.komunikasi,
      },
    ];
    const nilaiMentor = 90;
    const nilaiGuru = 89;
    const nilaiAkhir = 89.5;

    return {
      sudahDinilai: false,
      terkunciPermanen: false,
      tahunAjaran: "2026 / 2027",
      kelas: "XII RPL 1",
      nis: "202410088",
      perusahaan: "PT Netviro Indonesia",
      mentor: "Andi Pratama",
      guru: "Budi Santoso, S.Kom",
      nilaiMentor,
      nilaiGuru,
      nilaiAkhir,
      catatan:
        "Menunggu finalisasi input nilai resmi dari Pembimbing Industri (Mentor) dan Guru Pembimbing Sekolah.",
      detailIndustri: detailDefault,
    };
  }, [props?.penilaian, user]);

  const predikat = getPredikat(dataPenilaian.nilaiAkhir);

  return (
    <>
      <Head title="Penilaian & Rapor PKL" />

      {/* TAMPILAN LAYAR WEB (INTERAKTIF) */}
      <div className="min-h-screen bg-slate-100 font-poppins text-slate-800 print:hidden overflow-x-hidden">
        <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

        <div className="md:pl-24 w-full">
          <main className="w-full max-w-5xl mx-auto p-4 sm:p-6 lg:p-8 space-y-5 sm:space-y-6 overflow-x-hidden">
            {/* HEADER */}
            <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <button
                  type="button"
                  onClick={() => setSidebarOpen(true)}
                  aria-label="Buka menu"
                  className="p-2 text-slate-700 hover:text-emerald-700 md:hidden rounded-xl bg-white shadow-sm border border-slate-200 cursor-pointer transition-all active:scale-95 min-h-[44px] min-w-[44px] flex items-center justify-center shrink-0"
                >
                  <Menu className="w-5 h-5" />
                </button>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h1 className="text-xl sm:text-2xl font-bold text-slate-900">
                      Hasil Penilaian & Rapor PKL
                    </h1>
                    <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-[10px] sm:text-[11px] font-bold">
                      TA {dataPenilaian.tahunAjaran}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-1">
                    Daftar nilai resmi hasil Praktik Kerja Lapangan (IDUKA &
                    Sekolah).
                  </p>
                </div>
              </div>

              {dataPenilaian.sudahDinilai && (
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] bg-emerald-800 hover:bg-emerald-900 text-white rounded-xl text-xs font-bold shadow-xs transition-all cursor-pointer w-full sm:w-auto"
                >
                  <Printer className="w-4 h-4" />
                  Cetak / Simpan Rapor PDF
                </button>
              )}
            </header>

          {/* STATUS */}
          {dataPenilaian.sudahDinilai ? (
            <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-3 rounded-2xl flex items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-3">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                <div>
                  <span className="font-bold">Nilai PKL Telah Diterbitkan</span>{" "}
                  — Kamu sudah dapat mencetak atau mengunduh dokumen Rapor PKL
                  dalam format PDF.
                </div>
              </div>
              {dataPenilaian.terkunciPermanen && (
                <span className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white text-slate-700 border border-emerald-200 text-[11px] font-bold shrink-0">
                  <Lock className="w-3 h-3" /> Final
                </span>
              )}
            </div>
          ) : (
            <div className="bg-amber-50 border border-amber-200 text-amber-800 px-4 py-3 rounded-2xl flex items-center gap-3 text-xs">
              <Clock className="w-5 h-5 text-amber-600 shrink-0" />
              <div>
                <span className="font-bold">Status: Menunggu Penilaian</span> —
                Tombol cetak rapor PDF akan aktif otomatis setelah Pembimbing
                Industri menyimpan nilai.
              </div>
            </div>
          )}

          {/* HERO KARTU IDENTITAS & SKOR AKHIR */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <div className="lg:col-span-2 bg-gradient-to-br from-emerald-800 to-emerald-950 text-white p-6 rounded-3xl shadow-sm flex flex-col justify-between gap-6">
              <div className="flex items-start justify-between gap-4">
                <div className="space-y-1">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-emerald-300">
                    <Sparkles className="w-3.5 h-3.5" /> Laporan Hasil Belajar
                    PKL
                  </span>
                  <h2 className="text-xl font-bold">
                    {user?.name || "Peserta PKL"}
                  </h2>
                  <p className="text-xs text-emerald-200">
                    NIS {dataPenilaian.nis} &bull; {dataPenilaian.kelas}
                  </p>
                </div>
                <div className="p-3 bg-white/10 rounded-2xl">
                  <Award className="w-7 h-7 text-amber-300" />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-4 border-t border-white/15 text-xs">
                <div className="flex items-start gap-2">
                  <Building2 className="w-4 h-4 text-emerald-300 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-[10px] text-emerald-300">Tempat PKL</p>
                    <p className="font-semibold text-white">
                      {dataPenilaian.perusahaan}
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <UserCheck className="w-4 h-4 text-emerald-300 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-[10px] text-emerald-300">Mentor DUDI</p>
                    <p className="font-semibold text-white">
                      {dataPenilaian.mentor}
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <GraduationCap className="w-4 h-4 text-emerald-300 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-[10px] text-emerald-300">
                      Guru Pembimbing
                    </p>
                    <p className="font-semibold text-white">
                      {dataPenilaian.guru}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-white p-6 rounded-3xl shadow-xs border border-slate-100 flex flex-col items-center justify-center text-center space-y-2">
              <span className="text-xs font-semibold text-slate-500">
                Nilai Akhir PKL
              </span>
              <div className="text-5xl font-extrabold text-slate-900 tracking-tight">
                {dataPenilaian.nilaiAkhir}
              </div>
              <span
                className={`px-3.5 py-1 rounded-full text-xs font-bold border ${predikat.warna}`}
              >
                Predikat {predikat.huruf} &bull; {predikat.label}
              </span>
              <p className="text-[11px] text-slate-400 pt-1">
                Gabungan Nilai DUDI & Sekolah
              </p>
            </div>
          </div>

          {/* TABEL / KARTU PENILAIAN RAPOR */}
          <div className="bg-white p-4 sm:p-6 rounded-3xl shadow-xs border border-slate-100 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5 text-emerald-800 font-bold text-sm">
                <BarChart3 className="w-5 h-5" />
                <h2>Rincian Penilaian PKL</h2>
              </div>
              <span className="text-[11px] text-slate-400 font-medium">
                Format Transkrip Rapor
              </span>
            </div>

            {/* TAMPILAN MOBILE: KARTU PER ASPEK (md:hidden) */}
            <div className="md:hidden space-y-4">
              {/* Bagian A: IDUKA */}
              <div className="space-y-2.5">
                <p className="font-bold text-[11px] uppercase tracking-wider text-emerald-800 bg-emerald-50/70 p-2.5 rounded-xl border border-emerald-100">
                  A. Penilaian Pembimbing Lapangan (IDUKA)
                </p>

                {dataPenilaian.detailIndustri.map((item, idx) => {
                  const p = getPredikat(item.skor);
                  return (
                    <div
                      key={item.key}
                      className="p-3.5 bg-slate-50 rounded-2xl border border-slate-100 space-y-2 shadow-2xs"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <span className="text-[10px] font-bold text-slate-400">
                            Aspek #{idx + 1}
                          </span>
                          <h4 className="font-bold text-xs text-slate-800 leading-snug">
                            {item.label}
                          </h4>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <span className="text-base font-extrabold text-slate-900">
                            {item.skor}
                          </span>
                          <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold border ${p.warna}`}>
                            {p.huruf}
                          </span>
                        </div>
                      </div>
                      <p className="text-[11px] text-slate-500 leading-relaxed">
                        {item.deskripsi}
                      </p>
                    </div>
                  );
                })}

                {/* Ringkasan Nilai IDUKA */}
                <div className="flex items-center justify-between p-3 bg-emerald-50 border border-emerald-200/80 rounded-2xl text-xs font-bold text-emerald-900">
                  <span>Rata-Rata Industri (IDUKA)</span>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-extrabold">{dataPenilaian.nilaiMentor}</span>
                    <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold border ${getPredikat(dataPenilaian.nilaiMentor).warna}`}>
                      {getPredikat(dataPenilaian.nilaiMentor).label}
                    </span>
                  </div>
                </div>
              </div>

              {/* Bagian B: Sekolah */}
              <div className="space-y-2.5 pt-2">
                <p className="font-bold text-[11px] uppercase tracking-wider text-sky-800 bg-sky-50/70 p-2.5 rounded-xl border border-sky-100">
                  B. Penilaian Pembimbing Sekolah
                </p>
                <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-100 space-y-2 shadow-2xs">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <span className="text-[10px] font-bold text-slate-400">
                        Evaluasi Guru
                      </span>
                      <h4 className="font-bold text-xs text-slate-800 leading-snug">
                        Monitoring Jurnal, Kedisiplinan & Laporan Akhir
                      </h4>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="text-base font-extrabold text-slate-900">
                        {dataPenilaian.nilaiGuru}
                      </span>
                      <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold border ${getPredikat(dataPenilaian.nilaiGuru).warna}`}>
                        {getPredikat(dataPenilaian.nilaiGuru).huruf}
                      </span>
                    </div>
                  </div>
                  <p className="text-[11px] text-slate-500 leading-relaxed">
                    Evaluasi bimbingan berkala oleh {dataPenilaian.guru}
                  </p>
                </div>
              </div>

              {/* Banner Nilai Akhir Mobile */}
              <div className="p-4 bg-emerald-900 text-white rounded-2xl flex items-center justify-between gap-3 shadow-sm">
                <div>
                  <p className="text-[10px] uppercase tracking-wider text-emerald-300 font-bold">
                    Nilai Akhir PKL
                  </p>
                  <p className="text-xs text-emerald-100 font-medium">Gabungan DUDI & Sekolah</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xl font-extrabold">{dataPenilaian.nilaiAkhir}</span>
                  <span className="px-2.5 py-0.5 rounded-full bg-white/20 text-white text-[10px] font-bold">
                    {predikat.huruf} &bull; {predikat.label}
                  </span>
                </div>
              </div>
            </div>

            {/* TAMPILAN DESKTOP: TABEL RAPI (hidden md:block) */}
            <div className="hidden md:block overflow-x-auto rounded-2xl border border-slate-200">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase text-[11px] tracking-wider">
                    <th className="py-3 px-4 w-12 text-center font-bold">No</th>
                    <th className="py-3 px-4 font-bold">
                      Komponen / Aspek Penilaian
                    </th>
                    <th className="py-3 px-4 w-28 text-center font-bold">
                      Nilai Angka
                    </th>
                    <th className="py-3 px-4 w-20 text-center font-bold">
                      Huruf
                    </th>
                    <th className="py-3 px-4 w-36 text-center font-bold">
                      Predikat
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  <tr className="bg-slate-50/60">
                    <td
                      colSpan={5}
                      className="py-2 px-4 font-bold text-[11px] uppercase tracking-wider text-emerald-800"
                    >
                      A. Penilaian Pembimbing Lapangan (Dunia Kerja / IDUKA)
                    </td>
                  </tr>
                  {dataPenilaian.detailIndustri.map((item, idx) => {
                    const p = getPredikat(item.skor);
                    return (
                      <tr key={item.key} className="hover:bg-slate-50/70">
                        <td className="py-3 px-4 text-center font-semibold text-slate-500">
                          {idx + 1}
                        </td>
                        <td className="py-3 px-4">
                          <p className="font-bold text-slate-800">
                            {item.label}
                          </p>
                          <p className="text-[11px] text-slate-500 mt-0.5">
                            {item.deskripsi}
                          </p>
                        </td>
                        <td className="py-3 px-4 text-center font-extrabold text-sm text-slate-900">
                          {item.skor}
                        </td>
                        <td className="py-3 px-4 text-center font-extrabold text-slate-800">
                          {p.huruf}
                        </td>
                        <td className="py-3 px-4 text-center">
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${p.warna}`}
                          >
                            {p.label}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                  <tr className="bg-emerald-50/40 font-bold">
                    <td
                      colSpan={2}
                      className="py-2.5 px-4 text-right text-slate-700"
                    >
                      Rata-Rata Nilai Industri (IDUKA)
                    </td>
                    <td className="py-2.5 px-4 text-center text-sm font-extrabold text-emerald-800">
                      {dataPenilaian.nilaiMentor}
                    </td>
                    <td className="py-2.5 px-4 text-center font-extrabold text-emerald-800">
                      {getPredikat(dataPenilaian.nilaiMentor).huruf}
                    </td>
                    <td className="py-2.5 px-4 text-center">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${getPredikat(dataPenilaian.nilaiMentor).warna}`}
                      >
                        {getPredikat(dataPenilaian.nilaiMentor).label}
                      </span>
                    </td>
                  </tr>

                  <tr className="bg-slate-50/60">
                    <td
                      colSpan={5}
                      className="py-2 px-4 font-bold text-[11px] uppercase tracking-wider text-sky-800"
                    >
                      B. Penilaian Pembimbing Sekolah
                    </td>
                  </tr>
                  <tr className="hover:bg-slate-50/70">
                    <td className="py-3 px-4 text-center font-semibold text-slate-500">
                      1
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-bold text-slate-800">
                        Monitoring Jurnal, Kedisiplinan & Laporan Akhir
                      </p>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        Evaluasi bimbingan berkala oleh {dataPenilaian.guru}
                      </p>
                    </td>
                    <td className="py-3 px-4 text-center font-extrabold text-sm text-slate-900">
                      {dataPenilaian.nilaiGuru}
                    </td>
                    <td className="py-3 px-4 text-center font-extrabold text-slate-800">
                      {getPredikat(dataPenilaian.nilaiGuru).huruf}
                    </td>
                    <td className="py-3 px-4 text-center">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${getPredikat(dataPenilaian.nilaiGuru).warna}`}
                      >
                        {getPredikat(dataPenilaian.nilaiGuru).label}
                      </span>
                    </td>
                  </tr>
                </tbody>
                <tfoot>
                  <tr className="bg-emerald-900 text-white font-bold">
                    <td
                      colSpan={2}
                      className="py-3.5 px-4 text-right uppercase text-[11px] tracking-wider"
                    >
                      Nilai Akhir Praktik Kerja Lapangan
                    </td>
                    <td className="py-3.5 px-4 text-center text-base font-extrabold">
                      {dataPenilaian.nilaiAkhir}
                    </td>
                    <td className="py-3.5 px-4 text-center text-sm font-extrabold">
                      {predikat.huruf}
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <span className="px-2.5 py-0.5 rounded-full bg-white/15 text-white text-[11px] font-bold">
                        {predikat.label}
                      </span>
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>

          {/* CATATAN PEMBIMBING */}
          <div className="bg-white p-6 rounded-3xl shadow-xs border border-slate-100 space-y-3">
            <div className="flex items-center gap-2.5 text-slate-800 font-bold text-sm">
              <FileText className="w-5 h-5 text-emerald-600" />
              <h2>Catatan Pembimbing Lapangan</h2>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed bg-slate-50 p-4 rounded-2xl border border-slate-100 italic">
              "{dataPenilaian.catatan}"
            </p>
          </div>
        </main>
      </div>
    </div>

      {/* FORMAT CETAK RAPOR RESMI A4 (SAAT KLIK CETAK / SAVE PDF) */}
      <div className="hidden print:block bg-white text-black p-8 font-serif max-w-3xl mx-auto">
        <div className="border-b-4 border-double border-black pb-3 text-center space-y-1">
          <p className="text-xs font-bold uppercase tracking-widest">
            Pemerintah Provinsi Riau &bull; Dinas Pendidikan
          </p>
          <h1 className="text-lg font-bold uppercase">
            SMK Negeri 2 Pekanbaru
          </h1>
          <p className="text-[11px]">
            Jl. Pattimura No. 14, Cinta Raja, Kec. Sail, Kota Pekanbaru, Riau
            28127
          </p>
        </div>

        <div className="text-center my-5">
          <h2 className="text-base font-bold uppercase underline">
            Laporan Hasil Penilaian Praktik Kerja Lapangan (PKL)
          </h2>
          <p className="text-xs mt-0.5">
            Tahun Pelajaran {dataPenilaian.tahunAjaran}
          </p>
        </div>

        <table className="w-full text-xs mb-5">
          <tbody>
            <tr>
              <td className="py-1 w-44 font-semibold">Nama Peserta Didik</td>
              <td className="py-1 w-4">:</td>
              <td className="py-1 font-bold">{user?.name || "Peserta PKL"}</td>
            </tr>
            <tr>
              <td className="py-1 font-semibold">NIS / Kelas</td>
              <td className="py-1">:</td>
              <td className="py-1">
                {dataPenilaian.nis} / {dataPenilaian.kelas}
              </td>
            </tr>
            <tr>
              <td className="py-1 font-semibold">Nama Dunia Kerja (IDUKA)</td>
              <td className="py-1">:</td>
              <td className="py-1">{dataPenilaian.perusahaan}</td>
            </tr>
            <tr>
              <td className="py-1 font-semibold">Pembimbing Lapangan</td>
              <td className="py-1">:</td>
              <td className="py-1">{dataPenilaian.mentor}</td>
            </tr>
          </tbody>
        </table>

        <table className="w-full border-collapse border border-black text-xs mb-5">
          <thead>
            <tr className="bg-gray-100">
              <th className="border border-black py-2 px-3 w-10 text-center">
                No
              </th>
              <th className="border border-black py-2 px-3 text-left">
                Komponen / Aspek Penilaian
              </th>
              <th className="border border-black py-2 px-3 w-24 text-center">
                Nilai Angka
              </th>
              <th className="border border-black py-2 px-3 w-20 text-center">
                Huruf
              </th>
              <th className="border border-black py-2 px-3 w-32 text-center">
                Predikat
              </th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td
                colSpan={5}
                className="border border-black py-1.5 px-3 font-bold bg-gray-50"
              >
                A. Penilaian Pembimbing Lapangan (IDUKA)
              </td>
            </tr>
            {dataPenilaian.detailIndustri.map((item, idx) => {
              const p = getPredikat(item.skor);
              return (
                <tr key={item.key}>
                  <td className="border border-black py-2 px-3 text-center">
                    {idx + 1}
                  </td>
                  <td className="border border-black py-2 px-3">{item.label}</td>
                  <td className="border border-black py-2 px-3 text-center font-bold">
                    {item.skor}
                  </td>
                  <td className="border border-black py-2 px-3 text-center font-bold">
                    {p.huruf}
                  </td>
                  <td className="border border-black py-2 px-3 text-center">
                    {p.label}
                  </td>
                </tr>
              );
            })}
            <tr className="font-bold">
              <td
                colSpan={2}
                className="border border-black py-2 px-3 text-right"
              >
                Rata-Rata Nilai Industri
              </td>
              <td className="border border-black py-2 px-3 text-center">
                {dataPenilaian.nilaiMentor}
              </td>
              <td className="border border-black py-2 px-3 text-center">
                {getPredikat(dataPenilaian.nilaiMentor).huruf}
              </td>
              <td className="border border-black py-2 px-3 text-center">
                {getPredikat(dataPenilaian.nilaiMentor).label}
              </td>
            </tr>
            <tr>
              <td
                colSpan={5}
                className="border border-black py-1.5 px-3 font-bold bg-gray-50"
              >
                B. Penilaian Pembimbing Sekolah
              </td>
            </tr>
            <tr>
              <td className="border border-black py-2 px-3 text-center">1</td>
              <td className="border border-black py-2 px-3">
                Monitoring Jurnal, Kehadiran & Laporan Akhir
              </td>
              <td className="border border-black py-2 px-3 text-center font-bold">
                {dataPenilaian.nilaiGuru}
              </td>
              <td className="border border-black py-2 px-3 text-center font-bold">
                {getPredikat(dataPenilaian.nilaiGuru).huruf}
              </td>
              <td className="border border-black py-2 px-3 text-center">
                {getPredikat(dataPenilaian.nilaiGuru).label}
              </td>
            </tr>
            <tr className="font-bold bg-gray-100">
              <td
                colSpan={2}
                className="border border-black py-2 px-3 text-right uppercase"
              >
                Nilai Akhir Gabungan PKL
              </td>
              <td className="border border-black py-2 px-3 text-center text-sm">
                {dataPenilaian.nilaiAkhir}
              </td>
              <td className="border border-black py-2 px-3 text-center">
                {predikat.huruf}
              </td>
              <td className="border border-black py-2 px-3 text-center">
                {predikat.label}
              </td>
            </tr>
          </tbody>
        </table>

        <div className="border border-black p-3 text-xs mb-8">
          <p className="font-bold mb-1">Catatan Pembimbing:</p>
          <p className="italic">{dataPenilaian.catatan}</p>
        </div>

        <div className="grid grid-cols-2 gap-8 text-xs mt-8">
          <div className="text-center">
            <p>Mengetahui,</p>
            <p className="font-semibold">Guru Pembimbing Sekolah</p>
            <div className="h-16" />
            <p className="font-bold underline">{dataPenilaian.guru}</p>
            <p>NIP. 19850412 201001 1 009</p>
          </div>
          <div className="text-center">
            <p>Pekanbaru, 24 November 2026</p>
            <p className="font-semibold">Pembimbing Lapangan (IDUKA)</p>
            <div className="h-16" />
            <p className="font-bold underline">{dataPenilaian.mentor}</p>
            <p>Pembimbing Industri</p>
          </div>
        </div>
      </div>
    </>
  );
}
