import { useReducer, useState } from "react";
import {
  Award,
  BarChart3,
  CheckCircle2,
  Edit3,
  Info,
  Lock,
  Printer,
  Save,
} from "lucide-react";
import MentorLayout from "../../layout/MentorLayout";
import {
  Badge,
  EmptyState,
  formatTanggalPendek,
  formatWaktu,
} from "../../mentor/ui";
import useToast from "../../../hooks/useToast";
import { getCurrentMentor } from "../../../utils/mentorAuth";
import {
  ASPEK_NILAI,
  NILAI_ERRORS,
  getNilai,
  listPenempatan,
  saveNilai,
} from "../../../utils/mentorData";

const getPredikat = (skor) => {
  if (skor === null || skor === undefined || skor === "" || Number.isNaN(Number(skor))) {
    return { huruf: "-", label: "Belum diisi", tone: "slate" };
  }
  const n = Number(skor);
  if (n >= 90) return { huruf: "A", label: "Sangat Baik", tone: "emerald" };
  if (n >= 80) return { huruf: "B", label: "Baik", tone: "sky" };
  if (n >= 70) return { huruf: "C", label: "Cukup", tone: "amber" };
  return { huruf: "D", label: "Kurang", tone: "rose" };
};

const rataRata = (nilai) => {
  const angka = ASPEK_NILAI.map(({ key }) => nilai[key]);
  if (angka.some((n) => n === "" || n == null || Number.isNaN(Number(n)))) return null;
  return (
    Math.round(
      (angka.reduce((a, b) => a + Number(b), 0) / angka.length) * 10,
    ) / 10
  );
};

export default function MentorNilai() {
  const mentor = getCurrentMentor();
  const [, refresh] = useReducer((x) => x + 1, 0);
  const { toastEl, showToast } = useToast();
  const daftar = listPenempatan(mentor.id);

  const [form, setForm] = useState(() => {
    const awal = {};
    daftar.forEach((p) => {
      const n = getNilai(mentor.id, p.id);
      awal[p.id] = Object.fromEntries(
        ASPEK_NILAI.map(({ key }) => [key, String(n[key] ?? "")]),
      );
    });
    return awal;
  });

  // Mode edit aktif untuk siswa tertentu (saat klik "Ubah Nilai (1x)")
  const [editingId, setEditingId] = useState(null);
  // Data siswa yang sedang dicetak rapornya
  const [printTarget, setPrintTarget] = useState(null);

  const setNilai = (pid, key, value) =>
    setForm((f) => ({ ...f, [pid]: { ...f[pid], [key]: value } }));

  const simpan = (p) => {
    const res = saveNilai(mentor.id, p.id, form[p.id]);
    if (res.ok) {
      const nSetelah = getNilai(mentor.id, p.id);
      const jumlahSimpan = nSetelah.log?.length ?? 1;
      setEditingId(null);
      if (jumlahSimpan >= 2) {
        showToast(
          `Revisi nilai ${p.siswa.nama} disimpan. Nilai kini terkunci permanen.`,
        );
      } else {
        showToast(
          `Nilai ${p.siswa.nama} tersimpan. Tersisa 1x kesempatan perubahan.`,
        );
      }
    } else {
      showToast(NILAI_ERRORS[res.reason] ?? "Gagal menyimpan nilai.", "error");
    }
    refresh();
  };

  const cetakRapor = (p) => {
    const tersimpan = getNilai(mentor.id, p.id);
    setPrintTarget({
      penempatan: p,
      nilai: tersimpan,
      rata: rataRata(tersimpan),
    });
    setTimeout(() => {
      window.print();
    }, 150);
  };

  return (
    <>
      <div className="print:hidden">
        <MentorLayout
          title="Penilaian Siswa"
          subtitle="Isi tabel penilaian siswa PKL. Nilai yang sudah disimpan hanya dapat diubah maksimal 1 kali."
          toastEl={toastEl}
        >
          <div className="flex gap-2.5 bg-amber-50 border border-amber-200/80 rounded-2xl p-3.5 text-xs text-amber-900">
            <Info className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
            <p>
              <strong>Aturan Penguncian Nilai:</strong> Isi nilai angka{" "}
              <strong>0–100</strong> pada tabel penilaian. Setelah disimpan
              pertama kali, nilai hanya dapat diubah{" "}
              <strong>1 kali (1x revisi)</strong>. Setelah perubahan kedua
              disimpan, nilai terkunci permanen dan siap dicetak sebagai Rapor
              PKL.
            </p>
          </div>

          {daftar.length === 0 && (
            <EmptyState
              icon={BarChart3}
              title="Belum ada siswa"
              text="Siswa muncul setelah admin menempatkannya."
            />
          )}

          {daftar.map((p) => {
            const tersimpan = getNilai(mentor.id, p.id);
            const jumlahSimpan = tersimpan.log?.length ?? 0;
            const sudahPernahSimpan = jumlahSimpan >= 1;
            const terkunciPermanen = p.terkunci || jumlahSimpan >= 2;
            const sedangEdit = editingId === p.id;

            // Input bisa diketik jika belum pernah disimpan, ATAU sedang memakai jatah 1x revisi
            const bisaKetik =
              !terkunciPermanen && (!sudahPernahSimpan || sedangEdit);

            const nilaiAktif = bisaKetik ? form[p.id] ?? {} : tersimpan;
            const rata = rataRata(nilaiAktif);
            const predikatRata = getPredikat(rata);

            return (
              <article
                key={p.id}
                className="bg-white p-5 sm:p-6 rounded-3xl shadow-xs border border-slate-100 space-y-5"
              >
                {/* HEADER SISWA */}
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
                  <div>
                    <h3 className="text-base font-bold text-slate-900">
                      {p.siswa.nama}
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {p.siswa.kelas} &bull; Periode{" "}
                      {formatTanggalPendek(p.mulai)} –{" "}
                      {formatTanggalPendek(p.selesai)}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {terkunciPermanen ? (
                      <Badge tone="slate">
                        <Lock className="w-3 h-3 inline -mt-0.5 mr-1" />
                        Terkunci Permanen
                      </Badge>
                    ) : sudahPernahSimpan ? (
                      <Badge tone="amber">
                        <CheckCircle2 className="w-3 h-3 inline -mt-0.5 mr-1" />
                        Tersimpan (Sisa 1x Ubah)
                      </Badge>
                    ) : (
                      <Badge tone="emerald">Belum Dinilai</Badge>
                    )}

                    {sudahPernahSimpan && !sedangEdit && (
                      <button
                        type="button"
                        onClick={() => cetakRapor(p)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition-all cursor-pointer"
                      >
                        <Printer className="w-3.5 h-3.5" />
                        Cetak Rapor PKL
                      </button>
                    )}
                  </div>
                </div>

                {/* TABEL PENILAIAN RAPOR */}
                <div className="overflow-x-auto rounded-2xl border border-slate-200">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase text-[11px] tracking-wider">
                        <th className="py-3 px-4 w-12 text-center font-bold">
                          No
                        </th>
                        <th className="py-3 px-4 font-bold">
                          Komponen / Aspek Penilaian Industri
                        </th>
                        <th className="py-3 px-4 w-36 text-center font-bold">
                          Nilai Angka (0–100)
                        </th>
                        <th className="py-3 px-4 w-24 text-center font-bold">
                          Huruf
                        </th>
                        <th className="py-3 px-4 w-36 text-center font-bold">
                          Predikat
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {ASPEK_NILAI.map(({ key, label }, idx) => {
                        const val = bisaKetik
                          ? form[p.id]?.[key] ?? ""
                          : tersimpan[key] ?? "";
                        const pred = getPredikat(val);

                        return (
                          <tr
                            key={key}
                            className="hover:bg-slate-50/70 transition-colors"
                          >
                            <td className="py-3 px-4 text-center font-semibold text-slate-500">
                              {idx + 1}
                            </td>
                            <td className="py-3 px-4 font-semibold text-slate-800">
                              {label}
                            </td>
                            <td className="py-2.5 px-4 text-center">
                              {bisaKetik ? (
                                <input
                                  id={`${p.id}-${key}`}
                                  type="number"
                                  min="0"
                                  max="100"
                                  inputMode="numeric"
                                  placeholder="0-100"
                                  value={form[p.id]?.[key] ?? ""}
                                  onChange={(e) =>
                                    setNilai(p.id, key, e.target.value)
                                  }
                                  className="w-24 text-center font-bold text-slate-900 bg-white border border-emerald-300 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100 rounded-xl py-1.5 px-2 outline-none"
                                />
                              ) : (
                                <span className="inline-block font-extrabold text-sm text-slate-900">
                                  {val !== "" ? val : "-"}
                                </span>
                              )}
                            </td>
                            <td className="py-3 px-4 text-center font-extrabold text-slate-800">
                              {pred.huruf}
                            </td>
                            <td className="py-3 px-4 text-center">
                              <Badge tone={pred.tone}>{pred.label}</Badge>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                    <tfoot>
                      <tr className="bg-emerald-50/70 border-t-2 border-emerald-200 font-bold text-slate-900">
                        <td
                          colSpan={2}
                          className="py-3 px-4 text-right uppercase text-[11px] tracking-wider text-emerald-900"
                        >
                          Nilai Rata-Rata Pembimbing Industri
                        </td>
                        <td className="py-3 px-4 text-center text-base font-extrabold text-emerald-800">
                          {rata !== null ? rata : "-"}
                        </td>
                        <td className="py-3 px-4 text-center text-sm font-extrabold text-emerald-800">
                          {predikatRata.huruf}
                        </td>
                        <td className="py-3 px-4 text-center">
                          <Badge tone={predikatRata.tone}>
                            {predikatRata.label}
                          </Badge>
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>

                {/* TOMBOL AKSI SIMPAN / REVISI 1X */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <p className="text-[11px] text-slate-500">
                    {terkunciPermanen
                      ? "Nilai sudah difinalisasi dan tidak dapat diubah kembali."
                      : sedangEdit
                        ? "Perhatian: Ini adalah kesempatan perubahan terakhir sebelum nilai terkunci permanen."
                        : sudahPernahSimpan
                          ? "Nilai telah tersimpan. Klik Ubah Nilai jika terdapat kekeliruan (maks. 1x)."
                          : "Pastikan seluruh aspek penilaian sudah terisi sebelum menyimpan."}
                  </p>

                  <div className="flex items-center gap-2 ml-auto">
                    {!terkunciPermanen && sudahPernahSimpan && !sedangEdit && (
                      <button
                        type="button"
                        onClick={() => setEditingId(p.id)}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-900 text-xs font-bold transition-colors cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        Ubah Nilai (1x)
                      </button>
                    )}

                    {sedangEdit && (
                      <button
                        type="button"
                        onClick={() => {
                          setForm((f) => ({
                            ...f,
                            [p.id]: Object.fromEntries(
                              ASPEK_NILAI.map(({ key }) => [
                                key,
                                String(tersimpan[key] ?? ""),
                              ]),
                            ),
                          }));
                          setEditingId(null);
                        }}
                        className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-colors cursor-pointer"
                      >
                        Batal
                      </button>
                    )}

                    {bisaKetik && (
                      <button
                        type="button"
                        onClick={() => simpan(p)}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-bold active:scale-95 transition-all cursor-pointer"
                      >
                        <Save className="w-3.5 h-3.5" />
                        {sedangEdit
                          ? "Simpan & Kunci Permanen"
                          : "Simpan Nilai"}
                      </button>
                    )}
                  </div>
                </div>

                {/* RIWAYAT PERUBAHAN */}
                {tersimpan.log.length > 0 && (
                  <details className="text-[11px] text-slate-600 pt-1">
                    <summary className="cursor-pointer font-bold text-slate-500">
                      Riwayat penyimpanan nilai ({tersimpan.log.length}/2 kali)
                    </summary>
                    <ul className="mt-2 space-y-2">
                      {tersimpan.log.map((l) => (
                        <li key={l.id} className="bg-slate-50 rounded-xl p-3">
                          <p className="font-bold text-slate-700">
                            {l.oleh} &bull; {formatWaktu(l.waktu)}
                          </p>
                          {l.perubahan.map((c) => (
                            <p key={c}>{c}</p>
                          ))}
                        </li>
                      ))}
                    </ul>
                  </details>
                )}
              </article>
            );
          })}
        </MentorLayout>
      </div>

      {/* LEMBAR FORMAT RAPOR PKL KHUSUS CETAK / SAVE PDF */}
      {printTarget && (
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
              Daftar Nilai Praktik Kerja Lapangan (PKL)
            </h2>
            <p className="text-xs mt-0.5">Tahun Pelajaran 2026 / 2027</p>
          </div>

          <table className="w-full text-xs mb-5">
            <tbody>
              <tr>
                <td className="py-1 w-44 font-semibold">Nama Peserta Didik</td>
                <td className="py-1 w-4">:</td>
                <td className="py-1 font-bold">
                  {printTarget.penempatan.siswa.nama}
                </td>
              </tr>
              <tr>
                <td className="py-1 font-semibold">Kelas / Kompetensi</td>
                <td className="py-1">:</td>
                <td className="py-1">{printTarget.penempatan.siswa.kelas}</td>
              </tr>
              <tr>
                <td className="py-1 font-semibold">Nama Dunia Kerja (DUDI)</td>
                <td className="py-1">:</td>
                <td className="py-1">
                  {printTarget.penempatan.perusahaan?.nama ||
                    mentor.perusahaan ||
                    "PT Netviro Indonesia"}
                </td>
              </tr>
              <tr>
                <td className="py-1 font-semibold">Periode Pelaksanaan</td>
                <td className="py-1">:</td>
                <td className="py-1">
                  {formatTanggalPendek(printTarget.penempatan.mulai)} s.d.{" "}
                  {formatTanggalPendek(printTarget.penempatan.selesai)}
                </td>
              </tr>
            </tbody>
          </table>

          <table className="w-full border-collapse border border-black text-xs mb-6">
            <thead>
              <tr className="bg-gray-100">
                <th className="border border-black py-2 px-3 w-10 text-center">
                  No
                </th>
                <th className="border border-black py-2 px-3 text-left">
                  Komponen / Aspek yang Dinilai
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
              {ASPEK_NILAI.map(({ key, label }, i) => {
                const skor = printTarget.nilai[key] ?? "-";
                const pred = getPredikat(skor);
                return (
                  <tr key={key}>
                    <td className="border border-black py-2 px-3 text-center">
                      {i + 1}
                    </td>
                    <td className="border border-black py-2 px-3">{label}</td>
                    <td className="border border-black py-2 px-3 text-center font-bold">
                      {skor}
                    </td>
                    <td className="border border-black py-2 px-3 text-center font-bold">
                      {pred.huruf}
                    </td>
                    <td className="border border-black py-2 px-3 text-center">
                      {pred.label}
                    </td>
                  </tr>
                );
              })}
              <tr className="font-bold bg-gray-50">
                <td
                  colSpan={2}
                  className="border border-black py-2 px-3 text-right uppercase"
                >
                  Nilai Rata-Rata Industri
                </td>
                <td className="border border-black py-2 px-3 text-center">
                  {printTarget.rata ?? "-"}
                </td>
                <td className="border border-black py-2 px-3 text-center">
                  {getPredikat(printTarget.rata).huruf}
                </td>
                <td className="border border-black py-2 px-3 text-center">
                  {getPredikat(printTarget.rata).label}
                </td>
              </tr>
            </tbody>
          </table>

          <div className="grid grid-cols-2 gap-8 text-xs mt-10">
            <div className="text-center">
              <p>Mengetahui,</p>
              <p className="font-semibold">Guru Pembimbing Sekolah</p>
              <div className="h-16" />
              <p className="font-bold underline">Budi Santoso, S.Kom</p>
              <p>NIP. 19850412 201001 1 009</p>
            </div>
            <div className="text-center">
              <p>Pekanbaru, 24 November 2026</p>
              <p className="font-semibold">Pembimbing Lapangan (IDUKA)</p>
              <div className="h-16" />
              <p className="font-bold underline">
                {mentor.nama || "Andi Pratama"}
              </p>
              <p>Pembimbing Industri</p>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
