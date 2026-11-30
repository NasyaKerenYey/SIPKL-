import { useEffect, useReducer, useState } from "react";
import { BarChart3, Check, Info, Lock, Pencil, Search } from "lucide-react";
import GuruLayout from "../../layout/GuruLayout";
import AvatarSiswa from "../../ui/AvatarSiswa";
import { Card, EmptyState, StatusBadge, btnCls } from "../../guru/ui";
import { Modal } from "../../mentor/ui";
import useToast from "../../../hooks/useToast";
import { getGuruSession } from "../../../utils/guruAuth";
import {
  fmtTanggal,
  getSiswaGuru,
  saveNilaiGuru,
} from "../../../utils/guruData";
import {
  SKALA_SKOR,
  TUJUAN_PEMBELAJARAN,
  getPredikatPkl,
  hitungRataTp,
  hitungRekapKeseluruhan,
} from "../../../utils/assessmentConfig";

function buildInitialFormRow(nilai) {
  const row = {};
  TUJUAN_PEMBELAJARAN.forEach(({ key }) => {
const val = nilai?.tp?.[key];
row[key] =
  val !== null && val !== undefined && val !== "" ? String(val) : "";
row[`desc_${key}`] = nilai?.desc?.[key] ?? "";
  });
  return row;
}

export default function GuruNilai() {
  const akun = getGuruSession();
  const [, refresh] = useReducer((x) => x + 1, 0);
  const { toastEl, showToast } = useToast();
  const [savingId, setSavingId] = useState(null);
  const [confirmTarget, setConfirmTarget] = useState(null);
  const [cari, setCari] = useState("");
  const [filterStatus, setFilterStatus] = useState("semua");

  const semua = akun?.id ? getSiswaGuru(akun.id) : [];

  const [form, setForm] = useState(() => {
const awal = {};
semua.forEach((s) => {
  awal[s.id] = buildInitialFormRow(s.nilai);
});
return awal;
  });

  useEffect(() => {
const syncForm = () => {
  const latest = akun?.id ? getSiswaGuru(akun.id) : [];
  setForm((prev) => {
    const next = { ...prev };
    latest.forEach((s) => {
      const existing = next[s.id];
      const hasLocalInput =
        existing &&
        TUJUAN_PEMBELAJARAN.some(
          ({ key }) => String(existing[key] ?? "").trim() !== ""
        );
      if (!existing || !hasLocalInput) {
        next[s.id] = buildInitialFormRow(s.nilai);
      }
    });
    return next;
  });
  refresh();
};

syncForm();
window.addEventListener("guru-data-changed", syncForm);
return () => window.removeEventListener("guru-data-changed", syncForm);
  }, [akun?.id]);

  const setField = (siswaId, field, value) =>
setForm((prev) => ({
  ...prev,
  [siswaId]: { ...(prev[siswaId] || {}), [field]: value },
}));

  const q = cari.trim().toLowerCase();
  const daftar = semua.filter((s) => {
const cocokCari =
  !q ||
  [s.nama, s.kelas, s.nisn, s.perusahaan?.nama]
    .filter(Boolean)
    .some((v) => String(v).toLowerCase().includes(q));
if (!cocokCari) return false;

const sudahDinilaiGuru = TUJUAN_PEMBELAJARAN.every(
  ({ key }) =>
    s.nilai?.tp?.[key] !== null &&
    s.nilai?.tp?.[key] !== undefined &&
    s.nilai?.tp?.[key] !== ""
);
if (filterStatus === "belum") return !sudahDinilaiGuru;
if (filterStatus === "sudah") return sudahDinilaiGuru;
return true;
  });

  const simpanDataGuru = async (s) => {
    const values = form[s.id] || {};
    setSavingId(s.id);
    try {
      const res = await saveNilaiGuru(
        akun.id,
        s.placementId || s.id,
        values
      );
      if (!res.ok) {
        showToast(res.error || "Gagal menyimpan nilai Guru.", "error");
      } else {
        showToast(
          `Nilai Guru Pembimbing (4 Tujuan Pembelajaran) untuk ${s.nama} berhasil disimpan.`
        );
        setConfirmTarget(null);
        refresh();
      }
    } finally {
      setSavingId(null);
    }
  };

  const handleSimpan = (s) => {
    const values = form[s.id] || {};
    for (const { key } of TUJUAN_PEMBELAJARAN) {
      const raw = String(values[key] ?? "").trim();
      const num = Number(raw);
      if (raw === "" || !Number.isInteger(num) || num < 0 || num > 100) {
        return showToast(
          "Semua skor Tujuan Pembelajaran (TP 1 - TP 4) wajib diisi angka bulat 0 sampai 100.",
          "error"
        );
      }
    }

    const sudahPernahIsi = TUJUAN_PEMBELAJARAN.every(
      ({ key }) =>
        s.nilai?.tp?.[key] !== null &&
        s.nilai?.tp?.[key] !== undefined &&
        s.nilai?.tp?.[key] !== ""
    );

    if (sudahPernahIsi) {
      setConfirmTarget(s);
    } else {
      simpanDataGuru(s);
    }
  };

  return (
<GuruLayout
  title="Penilaian Siswa (4 Tujuan Pembelajaran)"
  subtitle="Input skor Guru Pembimbing dan deskripsi capaian untuk 4 Tujuan Pembelajaran PKL."
  toastEl={toastEl}
>
  <div className="space-y-5">
    <div
      role="status"
      className="flex items-start gap-3 rounded-2xl border border-sky-200/80 bg-sky-50/70 px-4 py-3 text-xs text-sky-950 shadow-2xs"
    >
      <Info className="mt-0.5 h-4 w-4 shrink-0 text-sky-600" />
      <p className="font-medium leading-relaxed">
        <span className="font-bold">Rekap Daftar Nilai PKL (IDUKA &amp; Guru):</span>{" "}
        Guru Pembimbing mengisi skor <span className="font-bold">Guru (0–100)</span> dan{" "}
        <span className="font-bold">Deskripsi</span> untuk 4 Tujuan Pembelajaran. Kolom{" "}
        <span className="font-bold">Rata-Rata</span> dihitung otomatis dari gabungan skor IDUKA dan Guru Pembimbing. Revisi nilai hanya dapat dilakukan <span className="font-bold">satu kali</span>.
      </p>
    </div>

    {/* FILTER & PENCARIAN */}
    <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
      <div className="relative w-full sm:max-w-xs">
        <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input
          type="text"
          value={cari}
          onChange={(e) => setCari(e.target.value)}
          placeholder="Cari nama, NISN, atau IDUKA..."
          className="w-full rounded-xl border border-slate-200 bg-white py-2 pr-3 pl-9 text-xs text-slate-800 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none"
        />
      </div>

      <div className="flex flex-wrap items-center gap-1.5 text-xs">
        {[
          { key: "semua", label: `Semua (${semua.length})` },
          { key: "belum", label: "Belum Dinilai Guru" },
          { key: "sudah", label: "Sudah Dinilai Guru" },
        ].map((opt) => (
          <button
            key={opt.key}
            type="button"
            onClick={() => setFilterStatus(opt.key)}
            className={`cursor-pointer rounded-xl border px-3 py-1.5 font-semibold transition ${
              filterStatus === opt.key
                ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
            }`}
          >
            {opt.label}
          </button>
        ))}
      </div>
    </div>

    {semua.length === 0 ? (
      <Card className="p-6 sm:p-8">
        <EmptyState
          icon={BarChart3}
          title="Belum ada siswa bimbingan"
          desc="Daftar siswa akan muncul setelah admin menetapkan pembimbing."
        />
      </Card>
    ) : daftar.length === 0 ? (
      <Card className="p-6 sm:p-8">
        <EmptyState
          title="Siswa tidak ditemukan"
          desc="Ubah kata kunci pencarian atau filter status penilaian."
        />
      </Card>
    ) : (
      <div className="space-y-5">
        {daftar.map((s) => {
          const nilai = s.nilai || {};
          const fRow = form[s.id] || buildInitialFormRow(nilai);
          const isLocked = Boolean(nilai.terkunci);

          const tpRows = TUJUAN_PEMBELAJARAN.map((tp) => {
            const rawGuru = isLocked ? nilai.tp?.[tp.key] : fRow[tp.key];
            const guruVal =
              rawGuru !== "" && rawGuru !== null && rawGuru !== undefined
                ? Number(rawGuru)
                : null;
            const idukaVal =
              nilai.iduka?.[tp.key] !== null &&
              nilai.iduka?.[tp.key] !== undefined
                ? Number(nilai.iduka[tp.key])
                : null;
            return {
              ...tp,
              iduka: idukaVal,
              guru: guruVal,
              rata: hitungRataTp(idukaVal, guruVal),
              deskripsiIduka: nilai.idukaDesc?.[tp.key] || "",
            };
          });

          const rekap = hitungRekapKeseluruhan(tpRows);
          const predikatAkhir = getPredikatPkl(rekap.rataAkhir);

          return (
            <article
              key={s.id}
              className="space-y-4 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs transition hover:border-slate-300/90 sm:p-5"
            >
              {/* HEADER SISWA */}
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  <AvatarSiswa
                    nama={s.nama}
                    foto={s.foto}
                    className="h-10 w-10 rounded-full bg-emerald-50 text-xs font-extrabold text-emerald-700"
                  />
                  <div className="min-w-0">
                    <h3 className="truncate text-sm font-bold text-slate-900">
                      {s.nama}
                    </h3>
                    <p className="mt-0.5 truncate text-xs font-medium text-slate-500">
                      {s.kelas} &bull; NISN {s.nisn || "-"} &bull;{" "}
                      {s.perusahaan?.nama || "-"} ({fmtTanggal(s.periode?.mulai)} &ndash;{" "}
                      {fmtTanggal(s.periode?.selesai)})
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  {predikatAkhir && (
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${predikatAkhir.warna}`}
                    >
                      Predikat {predikatAkhir.huruf} &bull; {predikatAkhir.label}
                    </span>
                  )}
                  <StatusBadge status={nilai.status || "Belum Diisi"} />
                  {isLocked ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-600">
                      <Lock className="h-3 w-3" /> {nilai.status === "Dirilis ke Siswa" || nilai.status === "Final" ? "Difinalisasi" : "Terkunci (1x Revisi)"}
                    </span>
                  ) : nilai.sudahDinilaiGuru ? (
                    <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700">
                      Sudah dinilai (1x revisi tersisa)
                    </span>
                  ) : null}
                </div>
              </div>

              {/* TABEL REKAP 4 TUJUAN PEMBELAJARAN */}
              <div className="overflow-x-auto rounded-2xl border border-slate-200">
                <table className="w-full min-w-[760px] border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold tracking-wider text-slate-600 uppercase">
                      <th className="w-12 px-3 py-3 text-center">No</th>
                      <th className="w-[34%] px-3 py-3">Tujuan Pembelajaran</th>
                      <th className="w-24 px-3 py-3 text-center">Iduka</th>
                      <th className="w-28 px-3 py-3 text-center">Guru</th>
                      <th className="w-24 px-3 py-3 text-center">Rata-Rata</th>
                      <th className="px-3 py-3">Deskripsi Guru &amp; IDUKA</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {tpRows.map((row) => (
                      <tr key={row.key} className="align-top hover:bg-slate-50/60">
                        <td className="px-3 py-3 text-center font-bold text-slate-600">
                          {row.no}
                        </td>
                        <td className="px-3 py-3">
                          <span className="inline-block rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700">
                            {row.kode}
                          </span>
                          <p className="mt-1 font-semibold leading-relaxed text-slate-800">
                            {row.label}
                          </p>
                        </td>
                        <td className="px-3 py-3 text-center">
                          {row.iduka !== null ? (
                            <span className="inline-block rounded-xl bg-slate-100 px-2.5 py-1.5 text-xs font-extrabold text-slate-800">
                              {row.iduka}
                            </span>
                          ) : (
                            <span className="text-[11px] font-medium text-slate-400">
                              Belum
                            </span>
                          )}
                        </td>
                        <td className="px-3 py-3 text-center">
                          {isLocked ? (
                            <span className="inline-block rounded-xl bg-sky-50 px-3 py-1.5 text-sm font-extrabold text-sky-900">
                              {row.guru ?? "-"}
                            </span>
                          ) : (
                            <input
                              type="number"
                              min={0}
                              max={100}
                              inputMode="numeric"
                              placeholder="0-100"
                              value={fRow[row.key] ?? ""}
                              onChange={(e) =>
                                setField(s.id, row.key, e.target.value)
                              }
                              className="w-20 rounded-xl border border-slate-300 bg-white px-2.5 py-1.5 text-center text-sm font-bold text-slate-900 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/15 focus:outline-none"
                            />
                          )}
                        </td>
                        <td className="px-3 py-3 text-center">
                          <span className="inline-block rounded-xl bg-emerald-50/80 px-2.5 py-1.5 text-xs font-extrabold text-emerald-800">
                            {row.rata !== null ? row.rata : "-"}
                          </span>
                        </td>
                        <td className="px-3 py-3 space-y-1.5">
                          {isLocked ? (
                            <p className="leading-relaxed text-slate-700">
                              {fRow[`desc_${row.key}`] || (
                                <span className="italic text-slate-400">
                                  Tidak ada catatan deskripsi.
                                </span>
                              )}
                            </p>
                          ) : (
                            <textarea
                              rows={2}
                              value={fRow[`desc_${row.key}`] ?? ""}
                              onChange={(e) =>
                                setField(s.id, `desc_${row.key}`, e.target.value)
                              }
                              placeholder="Catatan evaluasi guru untuk TP ini..."
                              className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-2.5 py-1.5 text-xs text-slate-800 placeholder:text-slate-400 focus:border-emerald-600 focus:bg-white focus:outline-none"
                            />
                          )}
                          {row.deskripsiIduka && (
                            <p className="rounded-lg bg-emerald-50/70 px-2 py-1 text-[11px] text-emerald-900">
                              <span className="font-bold">Deskripsi IDUKA:</span>{" "}
                              {row.deskripsiIduka}
                            </p>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="border-t-2 border-slate-200 bg-emerald-50/70 font-bold text-slate-900">
                      <td
                        colSpan={2}
                        className="px-3 py-3 text-right uppercase tracking-wide text-[11px] text-emerald-950"
                      >
                        Nilai Rata-Rata Keseluruhan
                      </td>
                      <td className="px-3 py-3 text-center text-sm font-extrabold text-emerald-800">
                        {rekap.rataIduka !== null ? rekap.rataIduka : "-"}
                      </td>
                      <td className="px-3 py-3 text-center text-sm font-extrabold text-sky-800">
                        {rekap.rataGuru !== null ? rekap.rataGuru : "-"}
                      </td>
                      <td className="px-3 py-3 text-center text-sm font-extrabold text-emerald-900">
                        {rekap.rataAkhir !== null ? rekap.rataAkhir : "-"}
                      </td>
                      <td className="px-3 py-3 text-xs font-semibold text-emerald-900">
                        {predikatAkhir
                          ? `${predikatAkhir.label} (${predikatAkhir.huruf})`
                          : "Lengkapi 4 skor TP"}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>

              {/* FOOTER AKSI */}
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <p className="text-[11px] font-medium text-slate-500">
                  Isi keempat skor Tujuan Pembelajaran (0–100) lalu klik Simpan.
                </p>

                {!isLocked && (
                  <button
                    type="button"
                    disabled={savingId === s.id}
                    onClick={() => handleSimpan(s)}
                    className={btnCls(
                      "primary",
                      "h-9 w-full sm:w-auto px-4 inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                    )}
                  >
                    {nilai.sudahDinilaiGuru ? (
                      <>
                        <Pencil className="h-3.5 w-3.5" />
                        <span>
                          {savingId === s.id ? "Menyimpan..." : "Revisi Nilai Guru (1x)"}
                        </span>
                      </>
                    ) : (
                      <>
                        <Check className="h-4 w-4" />
                        <span>
                          {savingId === s.id ? "Menyimpan..." : "Simpan Nilai Guru Pembimbing"}
                        </span>
                      </>
                    )}
                  </button>
                )}
              </div>
            </article>
          );
        })}
      </div>
    )}

    {/* SKALA SKOR */}
    <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs">
      <p className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
        Skala Skor &amp; Keterangan
      </p>
      <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {SKALA_SKOR.map((s) => (
          <div
            key={s.rentang}
            className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50/70 px-2.5 py-1.5 text-[11px]"
          >
            <span className="font-bold text-slate-800">{s.rentang}</span>
            <span
              className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${s.warna}`}
            >
              {s.keterangan}
            </span>
          </div>
        ))}
      </div>
    </div>
  </div>
      {confirmTarget && (
        <Modal
          title="Konfirmasi revisi nilai Guru Pembimbing"
          onClose={() => setConfirmTarget(null)}
        >
          <div className="space-y-4">
            <div className="flex items-start gap-2.5 rounded-2xl border border-amber-200/80 bg-amber-50/70 p-3.5 text-xs text-amber-900">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
              <p className="font-medium leading-relaxed">
                Nilai Guru Pembimbing hanya bisa direvisi{" "}
                <span className="font-bold">satu kali</span>. Setelah disimpan,
                nilai Guru akan <span className="font-bold">terkunci</span> dan tidak
                bisa diubah lagi.
              </p>
            </div>

            <div className="flex gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setConfirmTarget(null)}
                className={btnCls("secondary", "h-10 flex-1 cursor-pointer")}
              >
                Batal
              </button>
              <button
                type="button"
                disabled={savingId === confirmTarget.id}
                onClick={() => simpanDataGuru(confirmTarget)}
                className={btnCls(
                  "primary",
                  "h-10 flex-1 inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                )}
              >
                <Check className="h-4 w-4" />
                <span>{savingId === confirmTarget.id ? "Menyimpan..." : "Ya, simpan revisi"}</span>
              </button>
            </div>
          </div>
        </Modal>
      )}
</GuruLayout>
  );
}
