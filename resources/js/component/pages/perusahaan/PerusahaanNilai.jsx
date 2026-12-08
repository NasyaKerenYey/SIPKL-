import { useEffect, useReducer, useState } from "react";
import { useSearchParams } from "../../../utils/router";
import {
  Award,
  Check,
  CheckCircle2,
  Clock,
  History,
  Info,
  Lock,
  Pencil,
  Users,
} from "lucide-react";
import PerusahaanLayout from "../../layout/PerusahaanLayout";
import AvatarSiswa from "../../ui/AvatarSiswa";
import { Badge, btnCls, Card, EmptyState } from "../../guru/ui";
import {
  formatTanggalPendek,
  formatWaktuIndo,
  Modal,
  SelectField,
} from "../../mentor/ui";
import useToast from "../../../hooks/useToast";
import { getPerusahaanSession } from "../../../utils/perusahaanAuth";
import {
  NILAI_ERRORS,
  getNilai,
  listPenempatan,
  saveNilai,
  usePerusahaanLiveSync,
} from "../../../utils/perusahaanData";
import {
  SKALA_SKOR,
  TUJUAN_PEMBELAJARAN,
  getPredikatPkl,
  hitungRataTp,
  hitungRekapKeseluruhan,
} from "../../../utils/assessmentConfig";

function buildInitialFormRow(n) {
  const row = {};
  TUJUAN_PEMBELAJARAN.forEach(({ key }) => {
    row[key] = n[key] !== null && n[key] !== undefined ? String(n[key]) : "";
    row[`desc_${key}`] = n[`desc_${key}`] ?? "";
  });
  return row;
}

export default function PerusahaanNilai() {
  const akun = getPerusahaanSession();
  const syncRev = usePerusahaanLiveSync(akun?.id);
  const [, refresh] = useReducer((x) => x + 1, 0);
  const { toastEl, showToast } = useToast();
  const [params, setParams] = useSearchParams();
  const [confirmTarget, setConfirmTarget] = useState(null);
  const [savingId, setSavingId] = useState(null);
  const [cari, setCari] = useState("");
  const [filterStatus, setFilterStatus] = useState("semua");

  const semua = listPenempatan();
  const filterSiswaId = params.get("siswa") || "";

  const belumCount = semua.filter((p) => !getNilai(p.id).dinilaiPada).length;
  const sudahCount = semua.filter((p) => Boolean(getNilai(p.id).dinilaiPada)).length;

  const rataIdukaList = semua
    .map((p) => {
      const n = getNilai(p.id);
      if (!n.dinilaiPada) return null;
      const skorList = TUJUAN_PEMBELAJARAN.map((tp) => Number(n[tp.key])).filter(
        (v) => Number.isFinite(v)
      );
      if (skorList.length === 0) return null;
      return skorList.reduce((a, b) => a + b, 0) / skorList.length;
    })
    .filter((v) => v !== null);

  const rataIdukaGlobal =
    rataIdukaList.length > 0
      ? Math.round(
          rataIdukaList.reduce((a, b) => a + b, 0) / rataIdukaList.length
        )
      : "-";

  const q = cari.trim().toLowerCase();
  const daftar = semua.filter((p) => {
    if (filterSiswaId && String(p.id) !== String(filterSiswaId)) return false;
    const n = getNilai(p.id);
    if (filterStatus === "belum" && n.dinilaiPada) return false;
    if (filterStatus === "sudah" && !n.dinilaiPada) return false;
    if (!q) return true;
    return [p.siswa?.nama, p.siswa?.kelas, p.siswa?.nisn]
      .filter(Boolean)
      .some((v) => String(v).toLowerCase().includes(q));
  });

  const [form, setForm] = useState(() => {
    const awal = {};
    semua.forEach((p) => {
      awal[p.id] = buildInitialFormRow(getNilai(p.id));
    });
    return awal;
  });

  useEffect(() => {
    const latest = listPenempatan();
    setForm((prev) => {
      const next = { ...prev };
      latest.forEach((p) => {
        const n = getNilai(p.id);
        const existing = next[p.id];
        const hasLocalInput =
          existing &&
          TUJUAN_PEMBELAJARAN.some(
            ({ key }) => String(existing[key] ?? "").trim() !== ""
          );
        if (!existing || (!hasLocalInput && n.dinilaiPada)) {
          next[p.id] = buildInitialFormRow(n);
        }
      });
      return next;
    });
  }, [syncRev]);

  const setField = (pid, field, value) =>
    setForm((f) => ({
      ...f,
      [pid]: { ...(f[pid] || {}), [field]: value },
    }));

  const handleSelectSiswa = (val) => {
    if (typeof setParams === "function") {
      setParams(val ? { siswa: val } : {});
    } else {
      const url = val
        ? `/perusahaan/nilai?siswa=${encodeURIComponent(val)}`
        : "/perusahaan/nilai";
      window.history.replaceState({}, "", url);
    }
  };

  const handleSimpan = (p) => {
    const values = form[p.id] || {};
    const n = getNilai(p.id);

    for (const { key } of TUJUAN_PEMBELAJARAN) {
      const val = String(values[key] ?? "").trim();
      const num = Number(val);
      if (val === "" || !Number.isInteger(num) || num < 0 || num > 100) {
        return showToast(NILAI_ERRORS.range, "error");
      }
    }

    if (n.dinilaiPada) {
      setConfirmTarget(p);
    } else {
      simpanData(p);
    }
  };

  const simpanData = async (p) => {
    setSavingId(p.id);
    try {
      const res = await saveNilai(p.id, form[p.id] || {});
      if (res.ok) {
        showToast(
          `Nilai IDUKA (4 Tujuan Pembelajaran) untuk ${p.siswa.nama} berhasil disimpan.`
        );
        setConfirmTarget(null);
        refresh();
      } else {
        showToast(
          res.message || NILAI_ERRORS[res.reason] || "Gagal menyimpan nilai.",
          "error"
        );
      }
    } finally {
      setSavingId(null);
    }
  };

  const namaPerusahaan = akun?.nama || "Perusahaan Mitra";

  return (
    <PerusahaanLayout
      title="Penilaian Siswa (4 Tujuan Pembelajaran)"
      subtitle={`Input skor IDUKA dan deskripsi capaian kompetensi PKL · ${namaPerusahaan}`}
      searchValue={cari}
      onSearchChange={setCari}
      toastEl={toastEl}
    >
      <div className="space-y-5">
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4 sm:gap-4">
          <Card className="flex flex-col justify-between p-4 sm:p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500">
                Total Siswa
              </span>
              <Users className="h-4 w-4 text-slate-400" />
            </div>
            <div className="mt-3">
              <p className="text-3xl font-extrabold tracking-tight text-slate-900">
                {semua.length}
              </p>
              <p className="mt-1 text-[11px] font-semibold text-emerald-700">
                siswa bimbingan industri
              </p>
            </div>
          </Card>

          <Card className="flex flex-col justify-between p-4 sm:p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500">
                Sudah Dinilai
              </span>
              <CheckCircle2 className="h-4 w-4 text-slate-400" />
            </div>
            <div className="mt-3">
              <p className="text-3xl font-extrabold tracking-tight text-slate-900">
                {sudahCount}/{semua.length}
              </p>
              <p className="mt-1 text-[11px] font-semibold text-emerald-700">
                evaluasi IDUKA masuk
              </p>
            </div>
          </Card>

          <Card className="flex flex-col justify-between p-4 sm:p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500">
                Belum Dinilai
              </span>
              <Clock className="h-4 w-4 text-slate-400" />
            </div>
            <div className="mt-3">
              <p className="text-3xl font-extrabold tracking-tight text-slate-900">
                {belumCount}
              </p>
              <p className="mt-1 text-[11px] font-semibold text-amber-600">
                menunggu penilaian industri
              </p>
            </div>
          </Card>

          <Card className="flex flex-col justify-between p-4 sm:p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500">
                Rata-rata IDUKA
              </span>
              <Award className="h-4 w-4 text-slate-400" />
            </div>
            <div className="mt-3">
              <p className="text-3xl font-extrabold tracking-tight text-slate-900">
                {rataIdukaGlobal}
              </p>
              <p className="mt-1 text-[11px] font-semibold text-emerald-700">
                akumulasi 4 tujuan pembelajaran
              </p>
            </div>
          </Card>
        </div>

        <div
          role="status"
          className="flex items-start gap-3 rounded-2xl border border-amber-200/80 bg-amber-50/80 px-4 py-3 text-xs text-amber-950 shadow-2xs"
        >
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
          <p className="font-medium leading-relaxed">
            <span className="font-bold">Rekap Daftar Nilai PKL (IDUKA &amp; Guru):</span>{" "}
            Pembimbing Industri mengisi skor <span className="font-bold">IDUKA (0–100)</span> dan{" "}
            <span className="font-bold">Deskripsi</span> untuk 4 Tujuan Pembelajaran. Kolom{" "}
            <span className="font-bold">Rata-Rata</span> dihitung otomatis dari gabungan skor IDUKA dan Guru Pembimbing. Revisi hanya dapat dilakukan{" "}
            <span className="font-bold">satu kali</span>.
          </p>
        </div>

        {semua.length > 0 && (
          <div className="flex flex-col gap-3 rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-2xs sm:flex-row sm:items-center sm:justify-between sm:p-4">
            <div className="w-full sm:w-60">
              <SelectField
                id="filter-siswa-nilai"
                value={filterSiswaId}
                onChange={handleSelectSiswa}
                options={[
                  { value: "", label: `Semua Siswa (${semua.length})` },
                  ...semua.map((p) => ({
                    value: p.id,
                    label: p.siswa.nama,
                  })),
                ]}
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {[
                ["semua", `Semua (${semua.length})`],
                ["belum", `Belum Dinilai (${belumCount})`],
                ["sudah", `Sudah Dinilai (${sudahCount})`],
              ].map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setFilterStatus(key)}
                  className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                    filterStatus === key
                      ? "bg-emerald-800 text-white shadow-2xs"
                      : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        )}

        {semua.length === 0 ? (
          <Card className="p-6 sm:p-8">
            <EmptyState
              icon={Award}
              title="Belum ada siswa"
              desc="Siswa muncul setelah admin sekolah menempatkannya di perusahaan Anda."
            />
          </Card>
        ) : daftar.length === 0 ? (
          <Card className="p-6 sm:p-8">
            <EmptyState
              title="Siswa tidak ditemukan"
              desc="Ubah kata kunci pencarian atau filter status."
            />
          </Card>
        ) : (
          <div className="space-y-5">
            {daftar.map((p) => {
              const n = getNilai(p.id);
              const fRow = form[p.id] || buildInitialFormRow(n);
              const isBelum = !n.dinilaiPada;
              const isRevisi = !!n.direvisiPada;
              const isLocked = p.terkunci || isRevisi;

              const tpRows = TUJUAN_PEMBELAJARAN.map((tp) => {
                const rawIduka = isLocked ? n[tp.key] : fRow[tp.key];
                const idukaVal =
                  rawIduka !== "" && rawIduka !== null && rawIduka !== undefined
                    ? Number(rawIduka)
                    : null;
                const guruVal =
                  n[`guru_${tp.key}`] !== null && n[`guru_${tp.key}`] !== undefined
                    ? Number(n[`guru_${tp.key}`])
                    : null;
                return {
                  ...tp,
                  iduka: idukaVal,
                  guru: guruVal,
                  rata: hitungRataTp(idukaVal, guruVal),
                  deskripsiGuru: n[`guru_desc_${tp.key}`] || "",
                };
              });

              const rekap = hitungRekapKeseluruhan(tpRows);
              const predikatAkhir = getPredikatPkl(rekap.rataAkhir);

              return (
                <article
                  key={p.id}
                  className="space-y-4 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs transition hover:border-slate-300/90 sm:p-5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <AvatarSiswa
                        nama={p.siswa.nama}
                        foto={p.siswa.foto}
                        className="h-10 w-10 rounded-full bg-emerald-50 text-xs font-extrabold text-emerald-700"
                      />
                      <div className="min-w-0">
                        <h3 className="truncate text-sm font-bold text-slate-900">
                          {p.siswa.nama}
                        </h3>
                        <p className="mt-0.5 truncate text-xs font-medium text-slate-500">
                          {p.siswa.kelas} &bull; NISN {p.siswa.nisn || "-"} &bull;{" "}
                          {formatTanggalPendek(p.mulai)} - {formatTanggalPendek(p.selesai)}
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
                      {isLocked ? (
                        <Badge tone="slate" upper>
                          <Lock className="mr-1 h-3 w-3 shrink-0" />
                          Terkunci
                        </Badge>
                      ) : isBelum ? (
                        <Badge tone="amber" upper>
                          Belum dinilai
                        </Badge>
                      ) : (
                        <Badge tone="green" upper>
                          Sudah dinilai (1x revisi tersisa)
                        </Badge>
                      )}
                    </div>
                  </div>

                  <div className="overflow-x-auto rounded-2xl border border-slate-200">
                    <table className="w-full min-w-[760px] border-collapse text-left text-xs">
                      <thead>
                        <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold tracking-wider text-slate-600 uppercase">
                          <th className="w-12 px-3 py-3 text-center">No</th>
                          <th className="w-[34%] px-3 py-3">Tujuan Pembelajaran</th>
                          <th className="w-28 px-3 py-3 text-center">Iduka</th>
                          <th className="w-24 px-3 py-3 text-center">Guru</th>
                          <th className="w-24 px-3 py-3 text-center">Rata-Rata</th>
                          <th className="px-3 py-3">Deskripsi Capaian</th>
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
                              {isLocked ? (
                                <span className="inline-block rounded-xl bg-slate-100 px-3 py-1.5 text-sm font-extrabold text-slate-900">
                                  {row.iduka ?? "-"}
                                </span>
                              ) : (
                                <input
                                  type="number"
                                  min={0}
                                  max={100}
                                  inputMode="numeric"
                                  placeholder="0-100"
                                  value={fRow[row.key] ?? ""}
                                  onChange={(e) => setField(p.id, row.key, e.target.value)}
                                  className="w-20 rounded-xl border border-slate-300 bg-white px-2.5 py-1.5 text-center text-sm font-bold text-slate-900 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/15 focus:outline-none"
                                />
                              )}
                            </td>
                            <td className="px-3 py-3 text-center">
                              {row.guru !== null ? (
                                <span className="inline-block rounded-xl bg-sky-50 px-2.5 py-1.5 text-xs font-bold text-sky-800">
                                  {row.guru}
                                </span>
                              ) : (
                                <span className="text-[11px] font-medium text-slate-400">
                                  Belum
                                </span>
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
                                    setField(p.id, `desc_${row.key}`, e.target.value)
                                  }
                                  placeholder={row.placeholderDeskripsi}
                                  className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-2.5 py-1.5 text-xs text-slate-800 placeholder:text-slate-400 focus:border-emerald-600 focus:bg-white focus:outline-none"
                                />
                              )}
                              {row.deskripsiGuru && (
                                <p className="rounded-lg bg-sky-50/70 px-2 py-1 text-[11px] text-sky-800">
                                  <span className="font-bold">Catatan Guru:</span>{" "}
                                  {row.deskripsiGuru}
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

                  <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                    <div className="text-[11px] font-medium text-slate-500">
                      {n.dinilaiPada ? (
                        <>
                          Diisi pada{" "}
                          <span className="font-semibold text-slate-700">
                            {formatWaktuIndo(n.dinilaiPada)}
                          </span>
                          {n.direvisiPada && (
                            <>
                              {" "}
                              &bull; Direvisi pada{" "}
                              <span className="font-semibold text-slate-700">
                                {formatWaktuIndo(n.direvisiPada)}
                              </span>
                            </>
                          )}
                        </>
                      ) : (
                        "Isi keempat skor Tujuan Pembelajaran (0–100) lalu klik Simpan."
                      )}
                    </div>

                    {!isLocked && (
                      <button
                        type="button"
                        disabled={savingId === p.id}
                        onClick={() => handleSimpan(p)}
                        className={btnCls(
                          "primary",
                          "h-9 w-full sm:w-auto px-4 inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                        )}
                      >
                        {isBelum ? (
                          <span>
                            {savingId === p.id ? "Menyimpan..." : "Simpan nilai IDUKA"}
                          </span>
                        ) : (
                          <>
                            <Pencil className="h-3.5 w-3.5" />
                            <span>
                              {savingId === p.id ? "Menyimpan..." : "Revisi nilai (1x)"}
                            </span>
                          </>
                        )}
                      </button>
                    )}
                  </div>

                  {Array.isArray(n.log) && n.log.length > 0 && (
                    <details className="group border-t border-slate-100 pt-3">
                      <summary className="inline-flex cursor-pointer list-none items-center gap-1.5 text-xs font-semibold text-slate-500 transition hover:text-slate-800">
                        <History className="h-3.5 w-3.5" />
                        <span>Riwayat penilaian ({n.log.length})</span>
                      </summary>
                      <ul className="mt-3 ml-1.5 space-y-2.5 border-l-2 border-slate-200/80 pl-4">
                        {n.log.map((l) => (
                          <li key={l.id} className="relative">
                            <div className="absolute -left-[21px] top-1.5 h-2 w-2 rounded-full bg-emerald-600" />
                            <p className="text-xs font-bold text-slate-800">
                              {l.oleh} &bull;{" "}
                              <span className="font-medium text-slate-500">
                                {formatWaktuIndo(l.waktu)}
                              </span>
                            </p>
                            <div className="mt-0.5 space-y-0.5 text-xs font-medium text-slate-600">
                              {l.perubahan.map((c, i) => (
                                <p key={i}>{c}</p>
                              ))}
                            </div>
                          </li>
                        ))}
                      </ul>
                    </details>
                  )}
                </article>
              );
            })}
          </div>
        )}

        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs sm:p-5">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700">
            Skala Skor &amp; Keterangan Predikat (SMK Negeri 2 Pekanbaru)
          </h2>
          <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {SKALA_SKOR.map((s) => (
              <div
                key={s.rentang}
                className="flex items-center justify-between rounded-xl border border-slate-200/80 bg-slate-50/70 px-3 py-2.5 text-xs"
              >
                <span className="font-extrabold text-slate-900">{s.rentang}</span>
                <span
                  className={`rounded-full border px-2 py-0.5 text-[11px] font-bold ${s.warna}`}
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
          title="Konfirmasi revisi nilai IDUKA"
          onClose={() => setConfirmTarget(null)}
        >
          <div className="space-y-4">
            <div className="flex items-start gap-2.5 rounded-2xl border border-amber-200/80 bg-amber-50/70 p-3.5 text-xs text-amber-900">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
              <p className="font-medium leading-relaxed">
                Nilai IDUKA hanya bisa direvisi{" "}
                <span className="font-bold">satu kali</span>. Setelah disimpan,
                nilai IDUKA akan <span className="font-bold">terkunci</span> dan tidak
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
                onClick={() => simpanData(confirmTarget)}
                className={btnCls(
                  "primary",
                  "h-10 flex-1 inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                )}
              >
                <Check className="h-4 w-4" />
                <span>
                  {savingId === confirmTarget.id ? "Menyimpan..." : "Ya, simpan revisi"}
                </span>
              </button>
            </div>
          </div>
        </Modal>
      )}
    </PerusahaanLayout>
  );
}
