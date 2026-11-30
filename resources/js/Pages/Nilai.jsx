import React, { useEffect, useMemo, useState } from "react";
import { Head, usePage } from "@inertiajs/react";
import { getUser } from "../utils/auth";
import { api } from "../utils/api";
import useProfile from "../hooks/useProfile";
import {
  SKALA_SKOR,
  TUJUAN_PEMBELAJARAN,
  getPredikatPkl,
  hitungRataTp,
  hitungRekapKeseluruhan,
} from "../utils/assessmentConfig";
import {
  Award,
  BarChart3,
  Building2,
  CheckCircle2,
  Clock,
  GraduationCap,
  Lock,
  Printer,
  Sparkles,
  UserCheck,
} from "lucide-react";

function buildFourTpRows(latest) {
  const rekapApi = Array.isArray(latest?.rekap_tp) ? latest.rekap_tp : [];
  const scores = Array.isArray(latest?.scores) ? latest.scores : [];

  if (rekapApi.length === 4) {
    return TUJUAN_PEMBELAJARAN.map((tp, idx) => {
      const apiRow = rekapApi.find((r) => r.key === tp.key) || rekapApi[idx] || {};
      const iduka =
        apiRow.iduka !== null && apiRow.iduka !== undefined ? Number(apiRow.iduka) : null;
      const guru =
        apiRow.guru !== null && apiRow.guru !== undefined ? Number(apiRow.guru) : null;
      return {
        ...tp,
        iduka,
        guru,
        rata: hitungRataTp(iduka, guru),
        deskripsiIduka: apiRow.deskripsi_iduka || "",
        deskripsiGuru: apiRow.deskripsi_guru || "",
        deskripsi:
          apiRow.deskripsi ||
          [apiRow.deskripsi_iduka, apiRow.deskripsi_guru].filter(Boolean).join(" • ") ||
          "-",
      };
    });
  }

  return TUJUAN_PEMBELAJARAN.map((tp) => {
    const idukaRow = scores.find(
      (s) =>
        s.category === tp.key &&
        ["mentor", "admin"].includes(s.evaluator_role || s.evaluator?.role || "mentor")
    );
    const guruRow = scores.find(
      (s) =>
        s.category === tp.key &&
        (s.evaluator_role || s.evaluator?.role) === "guru"
    );
    const iduka = idukaRow ? Number(idukaRow.score) : null;
    const guru = guruRow ? Number(guruRow.score) : null;
    return {
      ...tp,
      iduka,
      guru,
      rata: hitungRataTp(iduka, guru),
      deskripsiIduka: idukaRow?.comment || "",
      deskripsiGuru: guruRow?.comment || "",
      deskripsi:
        [idukaRow?.comment, guruRow?.comment].filter(Boolean).join(" • ") || "-",
    };
  });
}

export default function Nilai() {
  const { props } = usePage();
  const user = props?.auth?.user || getUser();
  const { profile } = useProfile();
  const [apiAssessments, setApiAssessments] = useState([]);

  useEffect(() => {
    if (props?.penilaian) return;
    let active = true;
    (async () => {
      const res = await api("/api/student/assessments");
      if (!active) return;
      if (res.ok) {
        const list = Array.isArray(res.data?.data)
          ? res.data.data
          : Array.isArray(res.data)
            ? res.data
            : [];
        setApiAssessments(list);
      }
    })();
    return () => {
      active = false;
    };
  }, [props?.penilaian]);

  const dataPenilaian = useMemo(() => {
    const penempatan = profile?.penempatan || null;
    const namaSiswa = profile?.name || user?.name || "Peserta PKL";
    const nis = profile?.nisn || "-";
    const konsentrasi = profile?.jurusan || "-";
    const kelas = [profile?.kelas, profile?.jurusan].filter(Boolean).join(" • ") || "-";
    const perusahaan = penempatan?.perusahaan || "Belum ditempatkan";
    const mentor = penempatan?.mentor || "-";
    const guru = penempatan?.guru || "-";

    const latest = apiAssessments[0] || null;
    if (!props?.penilaian && latest) {
      const tpRows = buildFourTpRows(latest);
      const rekap = hitungRekapKeseluruhan(tpRows);
      const hasAnyScore =
        rekap.rataAkhir !== null ||
        (Array.isArray(latest.scores) && latest.scores.length > 0);

      const nilaiAkhir =
        rekap.rataAkhir !== null
          ? rekap.rataAkhir
          : latest.calculated_total != null
            ? Number(latest.calculated_total)
            : null;

      const isReleased = latest.status === "released";

      return {
        sudahDinilai: isReleased && hasAnyScore && nilaiAkhir !== null,
        sudahDirilis: isReleased,
        terkunciPermanen: Boolean(latest.finalized_at),
        tahunAjaran: latest.placement?.pkl_period?.name || "2026 / 2027",
        namaSiswa,
        konsentrasi,
        kelas,
        nis,
        perusahaan: latest.placement?.perusahaan?.nama || perusahaan,
        mentor:
          latest.placement?.mentor?.nama ||
          latest.scores?.find((s) => (s.evaluator_role || s.evaluator?.role) === "mentor")
            ?.evaluator?.name ||
          mentor,
        guru:
          latest.placement?.teacher?.nama ||
          latest.scores?.find((s) => (s.evaluator_role || s.evaluator?.role) === "guru")
            ?.evaluator?.name ||
          guru,
        tpRows,
        rataIduka: rekap.rataIduka,
        rataGuru: rekap.rataGuru,
        nilaiAkhir,
      };
    }

    if (props?.penilaian) {
      const p = props.penilaian;
      const tpRows = buildFourTpRows(p);
      const rekap = hitungRekapKeseluruhan(tpRows);
      const nilaiAkhir =
        p.nilai_akhir != null ? Number(p.nilai_akhir) : rekap.rataAkhir;

      return {
        sudahDinilai: nilaiAkhir !== null,
        sudahDirilis: true,
        terkunciPermanen: Boolean(p.terkunci ?? true),
        tahunAjaran: p.tahun_ajaran?.nama || "2026 / 2027",
        namaSiswa,
        konsentrasi,
        kelas,
        nis,
        perusahaan: p.perusahaan?.nama || perusahaan,
        mentor: p.mentor?.name || mentor,
        guru: p.guru?.name || guru,
        tpRows,
        rataIduka: rekap.rataIduka,
        rataGuru: rekap.rataGuru,
        nilaiAkhir,
      };
    }

    return {
      sudahDinilai: false,
      sudahDirilis: false,
      terkunciPermanen: false,
      tahunAjaran: "2026 / 2027",
      namaSiswa,
      konsentrasi,
      kelas,
      nis,
      perusahaan,
      mentor,
      guru,
      tpRows: [],
      rataIduka: null,
      rataGuru: null,
      nilaiAkhir: null,
    };
  }, [props?.penilaian, apiAssessments, profile, user]);

  const predikat = dataPenilaian.sudahDinilai
    ? getPredikatPkl(dataPenilaian.nilaiAkhir)
    : null;

  return (
    <>
      <Head title="Penilaian & Rapor PKL" />

      <div className="space-y-5 sm:space-y-6 print:hidden">
        {/* HEADER */}
        <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-bold text-slate-900">
                Rekap Daftar Nilai PKL
              </h1>
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-[10px] sm:text-[11px] font-bold">
                TA {dataPenilaian.tahunAjaran}
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Daftar nilai resmi mata pelajaran Praktik Kerja Lapangan (IDUKA &amp; Guru Pembimbing).
            </p>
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
                <span className="font-bold">Rekap Nilai PKL Tersedia</span> — Kamu sudah dapat melihat rincian 4 Tujuan Pembelajaran dan mencetak Rapor PKL PDF.
              </div>
            </div>
            {dataPenilaian.terkunciPermanen && (
              <span className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white text-slate-700 border border-emerald-200 text-[11px] font-bold shrink-0">
                <Lock className="w-3 h-3" /> Final
              </span>
            )}
          </div>
        ) : (
          <div className="bg-amber-50 border border-amber-200 text-amber-800 px-4 py-3.5 rounded-2xl flex items-start sm:items-center gap-3 text-xs">
            <Clock className="w-5 h-5 text-amber-600 shrink-0 mt-0.5 sm:mt-0" />
            <div>
              <span className="font-bold">Nilai belum tersedia</span> — Nilai resmi akan tampil setelah diinput oleh Pembimbing Lapangan (IDUKA) & Guru Pembimbing serta dirilis oleh Admin Sekolah.
            </div>
          </div>
        )}

        {/* HERO KARTU IDENTITAS & SKOR AKHIR */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="lg:col-span-2 bg-gradient-to-br from-emerald-800 to-emerald-950 text-white p-6 rounded-3xl shadow-sm flex flex-col justify-between gap-6">
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-1">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-emerald-300">
                  <Sparkles className="w-3.5 h-3.5" /> Rekap Daftar Nilai Murid &bull; Mapel PKL
                </span>
                <h2 className="text-xl font-bold">{dataPenilaian.namaSiswa}</h2>
                <p className="text-xs text-emerald-200">
                  NISN {dataPenilaian.nis} &bull; {dataPenilaian.kelas}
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
                  <p className="text-[10px] text-emerald-300">Tempat PKL (IDUKA)</p>
                  <p className="font-semibold text-white">{dataPenilaian.perusahaan}</p>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <UserCheck className="w-4 h-4 text-emerald-300 shrink-0 mt-0.5" />
                <div>
                  <p className="text-[10px] text-emerald-300">Instruktur Dunia Kerja</p>
                  <p className="font-semibold text-white">{dataPenilaian.mentor}</p>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <GraduationCap className="w-4 h-4 text-emerald-300 shrink-0 mt-0.5" />
                <div>
                  <p className="text-[10px] text-emerald-300">Guru Pembimbing</p>
                  <p className="font-semibold text-white">{dataPenilaian.guru}</p>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white p-6 rounded-3xl shadow-xs border border-slate-100 flex flex-col items-center justify-center text-center space-y-2">
            <span className="text-xs font-semibold text-slate-500">Nilai Rata-Rata Akhir</span>
            {dataPenilaian.sudahDinilai && predikat ? (
              <>
                <div className="text-5xl font-extrabold text-slate-900 tracking-tight">
                  {dataPenilaian.nilaiAkhir}
                </div>
                <span className={`px-3.5 py-1 rounded-full text-xs font-bold border ${predikat.warna}`}>
                  Predikat {predikat.huruf} &bull; {predikat.label}
                </span>
                <p className="text-[11px] text-slate-400 pt-1">
                  Rata-rata IDUKA ({dataPenilaian.rataIduka ?? "-"}) &amp; Guru ({dataPenilaian.rataGuru ?? "-"})
                </p>
              </>
            ) : (
              <>
                <div className="text-3xl font-extrabold text-slate-300 tracking-tight py-2">
                  &mdash;
                </div>
                <span className="px-3.5 py-1 rounded-full text-xs font-bold bg-slate-100 text-slate-600 border border-slate-200">
                  Nilai belum tersedia
                </span>
                <p className="text-[11px] text-slate-400 pt-1">Menunggu input pembimbing</p>
              </>
            )}
          </div>
        </div>

        {dataPenilaian.sudahDinilai ? (
          <>
            {/* TABEL REKAP 4 TUJUAN PEMBELAJARAN */}
            <div className="bg-white p-4 sm:p-6 rounded-3xl shadow-xs border border-slate-100 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5 text-emerald-800 font-bold text-sm">
                  <BarChart3 className="w-5 h-5" />
                  <h2>Rekap Nilai 4 Tujuan Pembelajaran</h2>
                </div>
                <span className="text-[11px] text-slate-400 font-medium">Format SMK Negeri 2 Pekanbaru</span>
              </div>

              {/* MOBILE CARDS */}
              <div className="md:hidden space-y-3">
                {dataPenilaian.tpRows.map((item) => {
                  const p = getPredikatPkl(item.rata);
                  return (
                    <div
                      key={item.key}
                      className="p-4 bg-slate-50 rounded-2xl border border-slate-200/70 space-y-2.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span className="inline-block rounded bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                            {item.kode}
                          </span>
                          <h4 className="font-bold text-xs text-slate-800 mt-1 leading-snug">
                            {item.label}
                          </h4>
                        </div>
                        {p && (
                          <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold border shrink-0 ${p.warna}`}>
                            {p.huruf}
                          </span>
                        )}
                      </div>

                      <div className="grid grid-cols-3 gap-2 rounded-xl bg-white p-2.5 border border-slate-100 text-center text-xs">
                        <div>
                          <p className="text-[10px] text-slate-400">Iduka</p>
                          <p className="font-extrabold text-slate-900">{item.iduka ?? "-"}</p>
                        </div>
                        <div>
                          <p className="text-[10px] text-slate-400">Guru</p>
                          <p className="font-extrabold text-sky-800">{item.guru ?? "-"}</p>
                        </div>
                        <div>
                          <p className="text-[10px] text-slate-400">Rata-Rata</p>
                          <p className="font-extrabold text-emerald-700">{item.rata ?? "-"}</p>
                        </div>
                      </div>

                      <p className="text-[11px] text-slate-600 leading-relaxed">
                        <span className="font-bold text-slate-700">Deskripsi:</span> {item.deskripsi}
                      </p>
                    </div>
                  );
                })}

                <div className="p-3.5 bg-emerald-900 text-white rounded-2xl flex items-center justify-between text-xs font-bold">
                  <span>Nilai Rata-rata</span>
                  <div className="flex items-center gap-2">
                    <span className="text-base font-extrabold">{dataPenilaian.nilaiAkhir}</span>
                    {predikat && (
                      <span className="px-2 py-0.5 rounded-full bg-white/15 text-[11px]">
                        {predikat.label}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* DESKTOP TABLE */}
              <div className="hidden md:block overflow-x-auto rounded-2xl border border-slate-200">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-700 uppercase text-[11px] tracking-wider">
                      <th className="py-3 px-3 w-12 text-center font-bold">No</th>
                      <th className="py-3 px-4 w-[35%] font-bold">Tujuan Pembelajaran</th>
                      <th className="py-3 px-3 w-20 text-center font-bold">Iduka</th>
                      <th className="py-3 px-3 w-20 text-center font-bold">Guru</th>
                      <th className="py-3 px-3 w-24 text-center font-bold">Rata-Rata</th>
                      <th className="py-3 px-4 font-bold">Deskripsi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {dataPenilaian.tpRows.map((item) => (
                      <tr key={item.key} className="hover:bg-slate-50/70 align-top">
                        <td className="py-3.5 px-3 text-center font-bold text-slate-600">
                          {item.no}
                        </td>
                        <td className="py-3.5 px-4 font-semibold text-slate-800 leading-relaxed">
                          {item.label}
                        </td>
                        <td className="py-3.5 px-3 text-center font-extrabold text-sm text-slate-900">
                          {item.iduka ?? "-"}
                        </td>
                        <td className="py-3.5 px-3 text-center font-extrabold text-sm text-sky-800">
                          {item.guru ?? "-"}
                        </td>
                        <td className="py-3.5 px-3 text-center font-extrabold text-sm text-emerald-800">
                          {item.rata ?? "-"}
                        </td>
                        <td className="py-3.5 px-4 text-slate-600 leading-relaxed">
                          {item.deskripsi}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="bg-emerald-900 text-white font-bold">
                      <td colSpan={2} className="py-3.5 px-4 text-right uppercase text-[11px] tracking-wider">
                        Nilai Rata-rata
                      </td>
                      <td className="py-3.5 px-3 text-center text-sm font-extrabold">
                        {dataPenilaian.rataIduka ?? "-"}
                      </td>
                      <td className="py-3.5 px-3 text-center text-sm font-extrabold">
                        {dataPenilaian.rataGuru ?? "-"}
                      </td>
                      <td className="py-3.5 px-3 text-center text-base font-extrabold">
                        {dataPenilaian.nilaiAkhir}
                      </td>
                      <td className="py-3.5 px-4">
                        {predikat && (
                          <span className="px-2.5 py-0.5 rounded-full bg-white/15 text-white text-[11px] font-bold">
                            {predikat.label} ({predikat.huruf})
                          </span>
                        )}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>

            {/* SKALA SKOR & KETERANGAN */}
            <div className="bg-white p-5 rounded-3xl shadow-xs border border-slate-100 space-y-3">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                Skala Skor &amp; Keterangan Predikat
              </h2>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {SKALA_SKOR.map((s) => (
                  <div
                    key={s.rentang}
                    className="flex items-center justify-between rounded-2xl border border-slate-200/80 bg-slate-50/70 px-3.5 py-2.5 text-xs"
                  >
                    <span className="font-extrabold text-slate-900">{s.rentang}</span>
                    <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${s.warna}`}>
                      {s.keterangan}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </>
        ) : (
          <div className="bg-white p-8 sm:p-12 rounded-3xl shadow-xs border border-slate-100 text-center space-y-3">
            <div className="mx-auto w-12 h-12 rounded-2xl bg-slate-100 text-slate-500 flex items-center justify-center">
              <BarChart3 className="w-6 h-6" />
            </div>
            <h2 className="text-base font-bold text-slate-900">Nilai belum tersedia</h2>
            <p className="text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
              Belum ada data penilaian resmi yang tersimpan untuk akun ini. Nilai akan tampil secara otomatis setelah Pembimbing Lapangan dan Guru Pembimbing menyelesaikan penilaian PKL.
            </p>
          </div>
        )}
      </div>

      {/* FORMAT CETAK RAPOR RESMI A4 (REKAP DAFTAR NILAI MURID MAPEL PKL) */}
      {dataPenilaian.sudahDinilai && (
        <div className="hidden print:block bg-white text-black p-6 font-serif max-w-4xl mx-auto">
          <div className="border-b-4 border-double border-black pb-3 text-center space-y-0.5">
            <p className="text-xs font-bold uppercase tracking-widest">
              Pemerintah Provinsi Riau &bull; Dinas Pendidikan
            </p>
            <h1 className="text-lg font-bold uppercase">SMK Negeri 2 Pekanbaru</h1>
            <p className="text-[11px]">
              Jl. Pattimura No. 14, Cinta Raja, Kec. Sail, Kota Pekanbaru, Riau 28127
            </p>
          </div>

          <div className="text-center my-4">
            <h2 className="text-sm font-bold uppercase">
              Rekap Daftar Nilai Murid Mata Pelajaran PKL
            </h2>
            <p className="text-xs font-bold uppercase">SMK Negeri 2 Pekanbaru</p>
            <p className="text-[11px] mt-0.5">Tahun Pelajaran {dataPenilaian.tahunAjaran}</p>
          </div>

          <table className="w-full text-xs mb-4">
            <tbody>
              <tr>
                <td className="py-0.5 w-44 font-semibold">Nama Peserta Didik</td>
                <td className="py-0.5 w-4">:</td>
                <td className="py-0.5 font-bold">{dataPenilaian.namaSiswa}</td>
              </tr>
              <tr>
                <td className="py-0.5 font-semibold">NISN</td>
                <td className="py-0.5">:</td>
                <td className="py-0.5">{dataPenilaian.nis}</td>
              </tr>
              <tr>
                <td className="py-0.5 font-semibold">Kelas / Konsentrasi Keahlian</td>
                <td className="py-0.5">:</td>
                <td className="py-0.5">{dataPenilaian.kelas}</td>
              </tr>
              <tr>
                <td className="py-0.5 font-semibold">Tempat PKL (IDUKA)</td>
                <td className="py-0.5">:</td>
                <td className="py-0.5">{dataPenilaian.perusahaan}</td>
              </tr>
              <tr>
                <td className="py-0.5 font-semibold">Nama Instruktur Dunia Kerja</td>
                <td className="py-0.5">:</td>
                <td className="py-0.5">{dataPenilaian.mentor}</td>
              </tr>
              <tr>
                <td className="py-0.5 font-semibold">Nama Guru Pembimbing</td>
                <td className="py-0.5">:</td>
                <td className="py-0.5">{dataPenilaian.guru}</td>
              </tr>
            </tbody>
          </table>

          <table className="w-full border-collapse border border-black text-xs mb-4">
            <thead>
              <tr className="bg-gray-100">
                <th className="border border-black py-2 px-2 w-10 text-center">No</th>
                <th className="border border-black py-2 px-3 text-center w-[35%]">Tujuan Pembelajaran</th>
                <th className="border border-black py-2 px-2 w-16 text-center">Iduka</th>
                <th className="border border-black py-2 px-2 w-16 text-center">Guru</th>
                <th className="border border-black py-2 px-2 w-20 text-center">Rata-Rata</th>
                <th className="border border-black py-2 px-3 text-center">Deskripsi</th>
              </tr>
            </thead>
            <tbody>
              {dataPenilaian.tpRows.map((item) => (
                <tr key={item.key}>
                  <td className="border border-black py-2 px-2 text-center align-top">{item.no}</td>
                  <td className="border border-black py-2 px-3 align-top">{item.label}</td>
                  <td className="border border-black py-2 px-2 text-center font-bold align-top">
                    {item.iduka ?? "-"}
                  </td>
                  <td className="border border-black py-2 px-2 text-center font-bold align-top">
                    {item.guru ?? "-"}
                  </td>
                  <td className="border border-black py-2 px-2 text-center font-bold align-top">
                    {item.rata ?? "-"}
                  </td>
                  <td className="border border-black py-2 px-3 align-top">{item.deskripsi}</td>
                </tr>
              ))}
              <tr className="font-bold bg-gray-50">
                <td colSpan={2} className="border border-black py-2 px-3 text-center">
                  Nilai Rata-rata
                </td>
                <td className="border border-black py-2 px-2 text-center">
                  {dataPenilaian.rataIduka ?? "-"}
                </td>
                <td className="border border-black py-2 px-2 text-center">
                  {dataPenilaian.rataGuru ?? "-"}
                </td>
                <td className="border border-black py-2 px-2 text-center">
                  {dataPenilaian.nilaiAkhir}
                </td>
                <td className="border border-black py-2 px-3 text-center">
                  {predikat ? `${predikat.label} (${predikat.huruf})` : "-"}
                </td>
              </tr>
            </tbody>
          </table>

          <div className="mb-6">
            <table className="border-collapse border border-black text-xs w-64">
              <thead>
                <tr className="bg-gray-100">
                  <th className="border border-black py-1.5 px-3 text-center">Skala Skor</th>
                  <th className="border border-black py-1.5 px-3 text-center">Keterangan</th>
                </tr>
              </thead>
              <tbody>
                {SKALA_SKOR.map((s) => (
                  <tr key={s.rentang}>
                    <td className="border border-black py-1 px-3 text-center font-semibold">
                      {s.rentang}
                    </td>
                    <td className="border border-black py-1 px-3">{s.keterangan}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="grid grid-cols-2 gap-8 text-xs pt-2">
            <div className="text-center">
              <p>Mengetahui,</p>
              <p>Instruktur Dunia Kerja (IDUKA)</p>
              <div className="h-16" />
              <p className="font-bold underline">{dataPenilaian.mentor}</p>
            </div>
            <div className="text-center">
              <p>Pekanbaru, ........................................</p>
              <p>Guru Pembimbing PKL</p>
              <div className="h-16" />
              <p className="font-bold underline">{dataPenilaian.guru}</p>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
