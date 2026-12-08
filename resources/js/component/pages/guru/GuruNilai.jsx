import { useEffect, useReducer, useState } from "react";
import {
  AlertCircle,
  BarChart3,
  Check,
  CheckCircle2,
  Info,
  Lock,
  Pencil,
  Search,
  X,
} from "lucide-react";
import GuruLayout from "../../layout/GuruLayout";
import AvatarSiswa from "../../ui/AvatarSiswa";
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

function validasiSkorTp(raw) {
  const str = String(raw ?? "").trim();
  if (str === "") return null;
  const num = Number(str);
  if (!Number.isFinite(num)) return "Angka 0–100";
  if (num > 100) return "Maksimal 100";
  if (num < 0) return "Minimal 0";
  if (!Number.isInteger(num)) return "Bilangan bulat";
  return null;
}

const teksAman = (val, fallback = "-") => {
  if (val == null) return fallback;
  if (typeof val === "string" || typeof val === "number") return String(val) || fallback;
  if (typeof val === "object") {
    return String(val.nama ?? val.name ?? val.label ?? fallback);
  }
  return fallback;
};

export default function GuruNilai() {
  const akun = getGuruSession();
  const [, refresh] = useReducer((x) => x + 1, 0);
  const { toastEl, showToast } = useToast();
  const [savingId, setSavingId] = useState(null);
  const [editingIds, setEditingIds] = useState({});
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

  const mulaiRevisi = (s) => {
    setForm((prev) => ({
      ...prev,
      [s.id]: buildInitialFormRow(s.nilai),
    }));
    setEditingIds((prev) => ({ ...prev, [s.id]: true }));
  };

  const batalRevisi = (s) => {
    setForm((prev) => ({
      ...prev,
      [s.id]: buildInitialFormRow(s.nilai),
    }));
    setEditingIds((prev) => ({ ...prev, [s.id]: false }));
  };

  const q = cari.trim().toLowerCase();
  const daftar = semua.filter((s) => {
    const cocokCari =
      !q ||
      [s.nama, s.kelas, s.nisn, teksAman(s.perusahaan, "")]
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

  const handleSimpan = async (s) => {
    const values = form[s.id] || {};
    for (const { key } of TUJUAN_PEMBELAJARAN) {
      const raw = String(values[key] ?? "").trim();
      const err = validasiSkorTp(raw);
      if (raw === "" || err) return;
    }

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
        const latestSiswa = getSiswaGuru(akun.id).find(
          (item) => String(item.id) === String(s.id)
        );
        if (latestSiswa) {
          setForm((prev) => ({
            ...prev,
            [s.id]: buildInitialFormRow(latestSiswa.nilai),
          }));
        }
        setEditingIds((prev) => ({ ...prev, [s.id]: false }));
        showToast(
          `Nilai Guru Pembimbing (4 Tujuan Pembelajaran) untuk ${s.nama} berhasil disimpan.`
        );
        refresh();
      }
    } finally {
      setSavingId(null);
    }
  };

  return (
    <GuruLayout
      title="Penilaian Siswa (4 Tujuan Pembelajaran)"
      subtitle="Input skor Guru Pembimbing dan deskripsi capaian untuk 4 Tujuan Pembelajaran PKL."
      toastEl={toastEl}
    >
      <div className="space-y-5">
        {/* BANNER INFO — Kuning serasi halaman (#F5E000) */}
        <div
          role="status"
          className="flex items-start gap-3 rounded-2xl border border-[#F5E000]/70 bg-[#F5E000]/15 px-4 py-3.5 text-xs text-[#111827]"
        >
          <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#F5E000]/60 text-[#111827]">
            <Info className="h-3.5 w-3.5" />
          </span>
          <p className="font-medium leading-relaxed text-gray-800">
            <span className="font-bold text-[#111827]">
              Rekap Daftar Nilai PKL (IDUKA &amp; Guru):
            </span>{" "}
            Guru Pembimbing mengisi skor{" "}
            <span className="font-bold text-[#111827]">Guru (0–100)</span> dan{" "}
            <span className="font-bold text-[#111827]">Deskripsi</span> untuk 4 Tujuan Pembelajaran. Kolom{" "}
            <span className="font-bold text-[#111827]">Rata-Rata</span> dihitung otomatis dari gabungan skor IDUKA dan Guru Pembimbing. Nilai dapat direvisi{" "}
            <span className="font-bold text-[#111827]">kapan saja selama siswa masih aktif mengikuti PKL</span>.
          </p>
        </div>

        {/* BAR PENCARIAN & FILTER PILL */}
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div className="relative w-full sm:max-w-xs">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-3.5 w-3.5 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              value={cari}
              onChange={(e) => setCari(e.target.value)}
              placeholder="Cari nama, NISN, atau IDUKA..."
              className="h-10 xl:h-9 w-full rounded-xl border border-gray-200/90 bg-white pr-3.5 pl-9 text-xs text-[#111827] placeholder:text-gray-400 focus:border-[#1B5E3A] focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            {[
              { key: "semua", label: `Semua (${semua.length})` },
              { key: "belum", label: "Belum Dinilai Guru" },
              { key: "sudah", label: "Sudah Dinilai Guru" },
            ].map((opt) => (
              <button
                key={opt.key}
                type="button"
                onClick={() => setFilterStatus(opt.key)}
                className={`cursor-pointer rounded-xl border px-3.5 py-1.5 font-semibold transition ${
                  filterStatus === opt.key
                    ? "border-[#1B5E3A]/25 bg-[#1B5E3A]/10 text-[#1B5E3A]"
                    : "border-gray-200/90 bg-white text-gray-600 hover:bg-gray-50"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* DAFTAR KARTU PENILAIAN SISWA */}
        {semua.length === 0 ? (
          <div className="rounded-2xl border border-gray-200/80 bg-white px-6 py-12 text-center border-t-[3px] border-t-[#0D3B22] border-l-[4px] border-l-[#0D3B22]">
            <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl bg-[#0D3B22]/10 text-[#0D3B22]">
              <BarChart3 className="h-5 w-5" />
            </div>
            <p className="mt-3 text-xs font-bold text-[#111827]">
              Belum ada siswa bimbingan
            </p>
            <p className="mt-1 text-[11px] text-gray-500">
              Daftar siswa akan muncul setelah admin menetapkan pembimbing.
            </p>
          </div>
        ) : daftar.length === 0 ? (
          <div className="rounded-2xl border border-gray-200/80 bg-white px-6 py-12 text-center border-t-[3px] border-t-[#0D3B22] border-l-[4px] border-l-[#0D3B22]">
            <p className="text-xs font-bold text-[#111827]">
              Siswa tidak ditemukan
            </p>
            <p className="mt-1 text-[11px] text-gray-500">
              Ubah kata kunci pencarian atau filter status penilaian.
            </p>
          </div>
        ) : (
          <div className="space-y-5">
            {daftar.map((s) => {
              const nilai = s.nilai || {};
              const fRow = form[s.id] || buildInitialFormRow(nilai);

              const isSelesaiPkl = Boolean(
                s.status && String(s.status).toLowerCase() !== "aktif"
              );
              const isFinalized = ["dirilis ke siswa", "final"].includes(
                String(nilai.status || "").toLowerCase()
              );
              const isLocked = isSelesaiPkl || isFinalized;

              const sudahTersimpan = Boolean(nilai.sudahDinilaiGuru);
              const isEditing =
                !isLocked && (!sudahTersimpan || Boolean(editingIds[s.id]));

              const tpRows = TUJUAN_PEMBELAJARAN.map((tp) => {
                const rawGuru = isEditing
                  ? fRow[tp.key]
                  : nilai.tp?.[tp.key] ?? fRow[tp.key];
                const error = isEditing ? validasiSkorTp(rawGuru) : null;
                const isValid =
                  rawGuru !== "" &&
                  rawGuru !== null &&
                  rawGuru !== undefined &&
                  !error;
                const guruVal = isValid ? Number(rawGuru) : null;
                const idukaVal =
                  nilai.iduka?.[tp.key] !== null &&
                  nilai.iduka?.[tp.key] !== undefined
                    ? Number(nilai.iduka[tp.key])
                    : null;
                const descGuru = isEditing
                  ? fRow[`desc_${tp.key}`] ?? ""
                  : nilai.desc?.[tp.key] ?? fRow[`desc_${tp.key}`] ?? "";
                return {
                  ...tp,
                  iduka: idukaVal,
                  guru: guruVal,
                  error,
                  rata: hitungRataTp(idukaVal, guruVal),
                  descGuru,
                  deskripsiIduka: nilai.idukaDesc?.[tp.key] || "",
                };
              });

              const adaError = tpRows.some((r) => Boolean(r.error));
              const semuaTerisi = tpRows.every(
                (r) => r.guru !== null && !r.error
              );
              const rekap = hitungRekapKeseluruhan(tpRows);
              const predikatAkhir = getPredikatPkl(rekap.rataAkhir);

              return (
                <article
                  key={s.id}
                  className="rounded-2xl border border-gray-200/80 bg-white p-5 sm:p-6 border-t-[3px] border-t-[#0D3B22] border-l-[4px] border-l-[#0D3B22]"
                >
                  {/* HEADER SISWA */}
                  <div className="flex flex-wrap items-start justify-between gap-3 pb-4">
                    <div className="flex min-w-0 items-center gap-3">
                      <AvatarSiswa
                        nama={s.nama}
                        foto={s.foto}
                        className="h-10 w-10 shrink-0 rounded-full bg-[#1B5E3A]/10 text-xs font-extrabold text-[#1B5E3A]"
                      />
                      <div className="min-w-0">
                        <h3 className="truncate text-sm font-bold text-[#111827]">
                          {s.nama}
                        </h3>
                        <p className="mt-0.5 truncate text-xs text-gray-500">
                          {s.kelas} &bull; NISN {s.nisn || "-"} &bull;{" "}
                          {teksAman(s.perusahaan)}
                          {s.periode?.mulai
                            ? ` (${fmtTanggal(s.periode.mulai)} – ${fmtTanggal(
                                s.periode.selesai
                              )})`
                            : ""}
                        </p>
                      </div>
                    </div>

                    {/* STATUS PENYIMPANAN */}
                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                      {predikatAkhir && (
                        <span className="rounded-full bg-[#1B5E3A]/10 px-2.5 py-1 text-[11px] font-bold text-[#1B5E3A]">
                          Predikat {predikatAkhir.huruf} &bull;{" "}
                          {predikatAkhir.label}
                        </span>
                      )}

                      {isLocked ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-gray-100 px-3 py-1 text-[11px] font-bold text-gray-700">
                          <Lock className="h-3 w-3" />
                          <span>
                            {isFinalized ? "Difinalisasi" : "PKL Selesai"}
                          </span>
                        </span>
                      ) : sudahTersimpan && isEditing ? (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F5E000]/45 px-3 py-1 text-[11px] font-bold text-[#111827]">
                          <Pencil className="h-3 w-3" />
                          <span>Mode Revisi Nilai</span>
                        </span>
                      ) : sudahTersimpan ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#1B5E3A]/12 px-3 py-1 text-[11px] font-bold text-[#1B5E3A]">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          <span>Nilai Guru Tersimpan</span>
                        </span>
                      ) : (
                        <span className="rounded-full bg-gray-100 px-3 py-1 text-[11px] font-bold text-gray-500">
                          Belum Dinilai Guru
                        </span>
                      )}

                      {nilai.status &&
                        String(nilai.status).toLowerCase() ===
                          "menunggu nilai iduka" && (
                          <span className="rounded-full bg-gray-100 px-2.5 py-1 text-[10px] font-semibold text-gray-600">
                            IDUKA Belum Isi
                          </span>
                        )}
                    </div>
                  </div>

                  {/* TABEL CLEAN LOOK (Desktop & Tablet) */}
                  <div className="hidden md:block overflow-x-auto">
                    <table className="w-full border-collapse text-left text-xs">
                      <thead>
                        <tr className="border-y border-gray-100 text-[11px] font-bold uppercase tracking-wider text-gray-400">
                          <th className="w-12 py-3 text-center">No</th>
                          <th className="w-[34%] px-3 py-3">
                            Tujuan Pembelajaran
                          </th>
                          <th className="w-24 px-3 py-3 text-center">Iduka</th>
                          <th className="w-32 px-3 py-3 text-center">Guru</th>
                          <th className="w-24 px-3 py-3 text-center">
                            Rata-Rata
                          </th>
                          <th className="py-3 pl-3">
                            Deskripsi Guru &amp; IDUKA
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100">
                        {tpRows.map((row) => (
                          <tr key={row.key} className="align-top">
                            <td className="py-4 text-center font-semibold text-gray-500">
                              {row.no}
                            </td>
                            <td className="px-3 py-4">
                              <span className="text-[11px] font-bold text-[#1B5E3A]">
                                {row.kode}
                              </span>
                              <p className="mt-1 font-semibold leading-relaxed text-[#111827]">
                                {row.label}
                              </p>
                            </td>
                            <td className="px-3 py-4 text-center">
                              {row.iduka !== null ? (
                                <span className="inline-block rounded-xl bg-gray-100 px-2.5 py-1.5 text-xs font-bold text-[#111827]">
                                  {row.iduka}
                                </span>
                              ) : (
                                <span className="text-xs text-gray-400">
                                  Belum
                                </span>
                              )}
                            </td>
                            <td className="px-3 py-4 text-center">
                              {!isEditing ? (
                                <span className="inline-block rounded-xl bg-[#1B5E3A]/10 px-3 py-1.5 text-xs font-extrabold text-[#1B5E3A]">
                                  {row.guru ?? "-"}
                                </span>
                              ) : (
                                <div className="inline-flex flex-col items-center">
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
                                    className={`w-20 rounded-xl border px-2.5 py-1.5 text-center text-xs font-bold transition focus:outline-none ${
                                      row.error
                                        ? "border-rose-400 bg-rose-50/50 text-rose-700 focus:border-rose-500"
                                        : "border-gray-200 bg-white text-[#111827] placeholder:text-gray-400 focus:border-[#1B5E3A]"
                                    }`}
                                  />
                                  {row.error && (
                                    <span
                                      role="alert"
                                      className="mt-1 inline-flex items-center gap-0.5 text-[10px] font-semibold text-rose-600"
                                    >
                                      <AlertCircle className="h-3 w-3 shrink-0" />
                                      <span>{row.error}</span>
                                    </span>
                                  )}
                                </div>
                              )}
                            </td>
                            <td className="px-3 py-4 text-center">
                              <span className="text-xs font-bold text-[#1B5E3A]">
                                {row.rata !== null ? row.rata : "-"}
                              </span>
                            </td>
                            <td className="py-4 pl-3 space-y-1.5">
                              {!isEditing ? (
                                <p className="rounded-xl bg-[#F6F7F5] px-3 py-2 leading-relaxed text-gray-700">
                                  {row.descGuru || (
                                    <span className="italic text-gray-400">
                                      Tidak ada catatan deskripsi.
                                    </span>
                                  )}
                                </p>
                              ) : (
                                <textarea
                                  rows={2}
                                  value={fRow[`desc_${row.key}`] ?? ""}
                                  onChange={(e) =>
                                    setField(
                                      s.id,
                                      `desc_${row.key}`,
                                      e.target.value
                                    )
                                  }
                                  placeholder="Catatan evaluasi guru untuk TP ini..."
                                  className="w-full rounded-xl border border-transparent bg-[#F6F7F5] px-3 py-2 text-xs text-[#111827] placeholder:text-gray-400 focus:border-[#1B5E3A] focus:bg-white focus:outline-none"
                                />
                              )}
                              {row.deskripsiIduka && (
                                <p className="rounded-lg bg-[#F5E000]/15 px-2.5 py-1 text-[11px] text-gray-700">
                                  <span className="font-bold text-[#111827]">
                                    Deskripsi IDUKA:
                                  </span>{" "}
                                  {row.deskripsiIduka}
                                </p>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                      <tfoot>
                        <tr className="bg-[#1B5E3A]/[0.05] font-bold text-[#111827]">
                          <td
                            colSpan={2}
                            className="rounded-l-xl px-4 py-3.5 text-right text-[11px] uppercase tracking-wider text-[#0D3B22]"
                          >
                            Nilai Rata-Rata Keseluruhan
                          </td>
                          <td className="px-3 py-3.5 text-center text-xs font-extrabold text-[#111827]">
                            {rekap.rataIduka !== null ? rekap.rataIduka : "-"}
                          </td>
                          <td className="px-3 py-3.5 text-center text-xs font-extrabold text-amber-800">
                            {rekap.rataGuru !== null ? rekap.rataGuru : "-"}
                          </td>
                          <td className="px-3 py-3.5 text-center text-xs font-extrabold text-[#1B5E3A]">
                            {rekap.rataAkhir !== null ? rekap.rataAkhir : "-"}
                          </td>
                          <td className="rounded-r-xl px-3 py-3.5 text-xs font-bold text-[#0D3B22]">
                            {predikatAkhir
                              ? `${predikatAkhir.label} (${predikatAkhir.huruf})`
                              : "Lengkapi 4 skor TP"}
                          </td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>

                  {/* TAMPILAN MOBILE (< md) */}
                  <div className="divide-y divide-gray-100 border-t border-gray-100 md:hidden">
                    {tpRows.map((row) => (
                      <div key={row.key} className="py-4 space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-bold text-[#1B5E3A]">
                            {row.kode}
                          </span>
                          <div className="flex items-center gap-3 text-[11px] text-gray-500">
                            <span>
                              IDUKA:{" "}
                              <strong className="text-[#111827]">
                                {row.iduka ?? "-"}
                              </strong>
                            </span>
                            <span>
                              Rata:{" "}
                              <strong className="text-[#1B5E3A]">
                                {row.rata ?? "-"}
                              </strong>
                            </span>
                          </div>
                        </div>

                        <p className="text-xs font-semibold leading-relaxed text-[#111827]">
                          {row.label}
                        </p>

                        <div className="flex items-start justify-between gap-3 pt-1">
                          <span className="pt-2.5 text-[11px] font-semibold text-gray-500">
                            Skor Guru (0–100)
                          </span>
                          {!isEditing ? (
                            <span className="rounded-xl bg-[#1B5E3A]/10 px-3 py-1 text-xs font-extrabold text-[#1B5E3A]">
                              {row.guru ?? "-"}
                            </span>
                          ) : (
                            <div className="flex flex-col items-end">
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
                                className={`h-10 w-24 rounded-xl border px-3 text-center text-xs font-bold transition focus:outline-none ${
                                  row.error
                                    ? "border-rose-400 bg-rose-50/50 text-rose-700 focus:border-rose-500"
                                    : "border-gray-200 bg-white text-[#111827] focus:border-[#1B5E3A]"
                                }`}
                              />
                              {row.error && (
                                <span
                                  role="alert"
                                  className="mt-1 inline-flex items-center gap-0.5 text-[10px] font-semibold text-rose-600"
                                >
                                  <AlertCircle className="h-3 w-3 shrink-0" />
                                  <span>{row.error}</span>
                                </span>
                              )}
                            </div>
                          )}
                        </div>

                        {!isEditing ? (
                          <p className="rounded-xl bg-[#F6F7F5] px-3 py-2 text-xs text-gray-700">
                            {row.descGuru || (
                              <span className="italic text-gray-400">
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
                            className="w-full rounded-xl border border-transparent bg-[#F6F7F5] px-3 py-2 text-xs text-[#111827] placeholder:text-gray-400 focus:border-[#1B5E3A] focus:bg-white focus:outline-none"
                          />
                        )}
                      </div>
                    ))}

                    <div className="rounded-xl bg-[#1B5E3A]/[0.05] px-3.5 py-2.5 flex items-center justify-between text-xs font-bold">
                      <span className="text-[#0D3B22]">Rata-Rata Akhir</span>
                      <span className="text-[#1B5E3A]">
                        {rekap.rataAkhir !== null ? rekap.rataAkhir : "-"}{" "}
                        {predikatAkhir ? `(${predikatAkhir.huruf})` : ""}
                      </span>
                    </div>
                  </div>

                  {/* FOOTER KARTU DENGAN TOMBOL BERDAMPINGAN */}
                  <div className="mt-4 flex flex-col justify-between gap-3 border-t border-gray-100 pt-4 sm:flex-row sm:items-center">
                    <p className="text-xs text-gray-500">
                      {isLocked
                        ? "Nilai tidak dapat diubah karena siswa telah menyelesaikan PKL atau nilai sudah dirilis."
                        : sudahTersimpan && !isEditing
                        ? "Nilai Guru sudah tersimpan. Klik Revisi Nilai di sebelah jika ingin mengubah."
                        : sudahTersimpan && isEditing
                        ? "Ubah skor atau catatan evaluasi lalu klik Simpan Perubahan."
                        : "Isi keempat skor Tujuan Pembelajaran (0–100) lalu klik Simpan."}
                    </p>

                    {!isLocked && (
                      <div className="flex flex-wrap items-center justify-end gap-2">
                        {sudahTersimpan && !isEditing ? (
                          <>
                            <span className="inline-flex h-10 xl:h-9 items-center justify-center gap-1.5 rounded-xl border border-[#1B5E3A]/20 bg-[#1B5E3A]/8 px-3.5 text-xs font-bold text-[#1B5E3A]">
                              <CheckCircle2 className="h-4 w-4" />
                              <span>Nilai Guru Sudah Tersimpan</span>
                            </span>

                            <button
                              type="button"
                              onClick={() => mulaiRevisi(s)}
                              className="inline-flex h-10 xl:h-9 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#F5E000] px-4 text-xs font-bold text-[#111827] shadow-2xs transition hover:bg-[#e8d400]"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                              <span>Revisi Nilai</span>
                            </button>
                          </>
                        ) : sudahTersimpan && isEditing ? (
                          <>
                            <button
                              type="button"
                              disabled={savingId === s.id}
                              onClick={() => batalRevisi(s)}
                              className="inline-flex h-10 xl:h-9 cursor-pointer items-center justify-center gap-1 rounded-xl border border-gray-200 bg-white px-3.5 text-xs font-semibold text-gray-700 transition hover:bg-gray-50 disabled:opacity-50"
                            >
                              <X className="h-3.5 w-3.5" />
                              <span>Batal</span>
                            </button>

                            <button
                              type="button"
                              disabled={
                                savingId === s.id || adaError || !semuaTerisi
                              }
                              onClick={() => handleSimpan(s)}
                              className="inline-flex h-10 xl:h-9 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#1B5E3A] px-4 text-xs font-bold text-white shadow-2xs transition hover:bg-[#154A2E] disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              <Check className="h-4 w-4" />
                              <span>
                                {savingId === s.id
                                  ? "Menyimpan..."
                                  : "Simpan Perubahan"}
                              </span>
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            disabled={
                              savingId === s.id || adaError || !semuaTerisi
                            }
                            onClick={() => handleSimpan(s)}
                            className="inline-flex h-10 xl:h-9 w-full sm:w-auto cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#1B5E3A] px-4 text-xs font-bold text-white shadow-2xs transition hover:bg-[#154A2E] disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            <Check className="h-4 w-4" />
                            <span>
                              {savingId === s.id
                                ? "Menyimpan..."
                                : "Simpan Nilai Guru"}
                            </span>
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {/* SKALA SKOR & KETERANGAN */}
        <div className="rounded-2xl border border-gray-200/80 bg-white p-4 sm:p-5 border-t-[3px] border-t-[#0D3B22] border-l-[4px] border-l-[#0D3B22]">
          <p className="text-[11px] font-bold uppercase tracking-wider text-gray-400">
            Skala Skor &amp; Keterangan
          </p>
          <div className="mt-2.5 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {SKALA_SKOR.map((s) => (
              <div
                key={s.rentang}
                className="flex items-center justify-between rounded-xl bg-[#F6F7F5] px-3 py-2 text-xs"
              >
                <span className="font-bold text-[#111827]">{s.rentang}</span>
                <span className="rounded-full bg-[#1B5E3A]/10 px-2.5 py-0.5 text-[10px] font-bold text-[#1B5E3A]">
                  {s.keterangan}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </GuruLayout>
  );
}
