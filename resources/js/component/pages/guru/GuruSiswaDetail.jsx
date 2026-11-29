import GuruLayout from "../../layout/GuruLayout";
import AvatarSiswa from "../../ui/AvatarSiswa";
import { useEffect, useState } from "react";
import { Link, useParams } from "../../../utils/router";
import {
    ArrowLeft,
    BarChart3,
    Check,
    Eye,
    Info,
    Lock,
    X,
} from "lucide-react";
import AuthImage from "../../attendance/AuthImage";
import { getGuruSession } from "../../../utils/guruAuth";
import {
    fmtTanggal,
    getLaporanGuru,
    getSiswaById,
    saveNilaiGuru,
} from "../../../utils/guruData";
import {
    SKALA_SKOR,
    TUJUAN_PEMBELAJARAN,
    getPredikatPkl,
    hitungRataTp,
    hitungRekapKeseluruhan,
} from "../../../utils/assessmentConfig";
import { Card, EmptyState, StatusBadge, Tabs, Tile, btnCls } from "../../guru/ui";

const TABS = [
    { key: "absensi", label: "Absensi" },
    { key: "jurnal", label: "Jurnal" },
    { key: "nilai", label: "Nilai (4 TP)" },
    { key: "laporan", label: "Laporan" },
];

const inisial = (nama) =>
    nama
        .split(" ")
        .filter((k) => !/\.$|^(Ibu|Bpk)$/.test(k))
        .slice(0, 2)
        .map((k) => k[0])
        .join("")
        .toUpperCase();

const fmtDurasiMenit = (menit) => {
    const total = Math.max(0, Math.round(Number(menit) || 0));
    if (!total) return "";
    const jam = Math.floor(total / 60);
    const sisa = total % 60;
    if (jam > 0 && sisa > 0) return `${jam} jam ${sisa} menit`;
    if (jam > 0) return `${jam} jam`;
    return `${sisa} menit`;
};

function buildGuruTpForm(nilai) {
    const f = {};
    TUJUAN_PEMBELAJARAN.forEach(({ key }) => {
        const val = nilai?.tp?.[key];
        f[key] = val !== null && val !== undefined && val !== "" ? String(val) : "";
        f[`desc_${key}`] = nilai?.desc?.[key] ?? "";
    });
    return f;
}

export default function GuruSiswaDetail() {
    const { id } = useParams();
    const akun = getGuruSession();
    const siswa = getSiswaById(akun.id, id);
    const [tab, setTab] = useState("absensi");
    const [buktiModal, setBuktiModal] = useState(null);
    const [tpForm, setTpForm] = useState(() => buildGuruTpForm(siswa?.nilai));
    const [savingNilai, setSavingNilai] = useState(false);
    const [nilaiAlert, setNilaiAlert] = useState(null);

    useEffect(() => {
        if (!siswa?.nilai) return;
        setTpForm((prev) => {
            const next = { ...prev };
            TUJUAN_PEMBELAJARAN.forEach(({ key }) => {
                const srvVal = siswa.nilai.tp?.[key];
                if ((next[key] === "" || next[key] === undefined) && srvVal !== "" && srvVal !== null && srvVal !== undefined) {
                    next[key] = String(srvVal);
                }
                if (!next[`desc_${key}`] && siswa.nilai.desc?.[key]) {
                    next[`desc_${key}`] = siswa.nilai.desc[key];
                }
            });
            return next;
        });
    }, [siswa?.id, siswa?.nilai?.assessmentId, siswa?.nilai?.status]);

    if (!siswa) {
        return (
            <GuruLayout title="Siswa tidak ditemukan">
                <Card className="p-4 sm:p-6">
                    <EmptyState title="Siswa ini tidak ada di daftar bimbingan Anda." />
                    <p className="pb-4 text-center">
                        <Link
                            to="/guru/siswa"
                            className="text-xs font-semibold text-emerald-700 hover:underline"
                        >
                            Kembali ke daftar siswa
                        </Link>
                    </p>
                </Card>
            </GuruLayout>
        );
    }

    const { absensi, jurnal, nilai } = siswa;
    const r = absensi.ringkasan;
    const laporan = getLaporanGuru(akun.id).filter(
        (l) => l.siswaId === siswa.id,
    );

    const isNilaiLocked = Boolean(nilai.terkunci);
    const tpRows = TUJUAN_PEMBELAJARAN.map((tp) => {
        const rawGuru = isNilaiLocked ? nilai.tp?.[tp.key] : tpForm[tp.key];
        const guruVal =
            rawGuru !== "" && rawGuru !== null && rawGuru !== undefined
                ? Number(rawGuru)
                : null;
        const idukaVal =
            nilai.iduka?.[tp.key] !== null && nilai.iduka?.[tp.key] !== undefined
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

    async function handleSimpanNilaiGuru(e) {
        e.preventDefault();
        setNilaiAlert(null);
        setSavingNilai(true);
        try {
            const res = await saveNilaiGuru(akun.id, siswa.placementId || siswa.id, tpForm);
            if (!res.ok) {
                setNilaiAlert({ type: "error", text: res.error || "Gagal menyimpan nilai Guru." });
            } else {
                setNilaiAlert({
                    type: "success",
                    text: "Nilai Guru Pembimbing (4 Tujuan Pembelajaran) berhasil disimpan dan disinkronkan.",
                });
            }
        } finally {
            setSavingNilai(false);
        }
    }

    return (
        <GuruLayout
            title="Detail Siswa"
            subtitle="Pantau kehadiran, jurnal, serta input nilai Guru Pembimbing untuk 4 Tujuan Pembelajaran."
        >
            <Link
                to="/guru/siswa"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-800"
            >
                <ArrowLeft className="h-3.5 w-3.5" /> Kembali ke Siswa
                Bimbingan
            </Link>

            <div className="grid items-start gap-4 sm:gap-6 lg:grid-cols-[320px_1fr]">
                <div className="space-y-4 sm:space-y-6">
                    <Card className="p-4 sm:p-6 text-center">
                        <AvatarSiswa
                            nama={siswa.nama}
                            foto={siswa.foto}
                            inisial={inisial(siswa.nama)}
                            className="mx-auto h-14 w-14 rounded-2xl bg-emerald-50 text-base font-extrabold text-emerald-700"
                        />
                        <h2 className="mt-3 text-base font-bold text-slate-900">
                            {siswa.nama}
                        </h2>
                        <p className="mt-0.5 text-xs font-medium text-slate-500">
                            NISN {siswa.nisn} &middot; {siswa.kelas}
                        </p>
                        <div className="mt-3 flex justify-center">
                            <StatusBadge status={siswa.status} />
                        </div>

                        <dl className="mt-5 space-y-3 border-t border-slate-100 pt-4 text-left text-xs">
                            <div>
                                <dt className="text-[11px] font-semibold text-slate-400">
                                    Perusahaan (IDUKA)
                                </dt>
                                <dd className="mt-0.5 font-semibold text-slate-800">
                                    {siswa.perusahaan.nama}
                                </dd>
                                <dd className="font-medium text-slate-500">
                                    {siswa.perusahaan.alamat}
                                </dd>
                            </div>
                            <div>
                                <dt className="text-[11px] font-semibold text-slate-400">
                                    Instruktur Dunia Kerja
                                </dt>
                                <dd className="mt-0.5 font-semibold text-slate-800">
                                    {siswa.mentor.nama}
                                </dd>
                            </div>
                            <div>
                                <dt className="text-[11px] font-semibold text-slate-400">
                                    Periode PKL
                                </dt>
                                <dd className="mt-0.5 font-semibold text-slate-800">
                                    {fmtTanggal(siswa.periode.mulai)} &ndash;{" "}
                                    {fmtTanggal(siswa.periode.selesai)}
                                </dd>
                            </div>
                        </dl>
                    </Card>
                </div>

                <Card>
                    <Tabs tabs={TABS} active={tab} onChange={setTab} />
                    <div className="p-4 sm:p-6">
                        {tab === "absensi" && (
                            <div className="space-y-4">
                                <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
                                    <Tile value={r.hadir} label="Hadir" tone="green" />
                                    <Tile value={r.terlambat} label="Terlambat" tone="amber" />
                                    <Tile value={r.sakit} label="Sakit" tone="slate" />
                                    <Tile value={r.izin} label="Izin" tone="slate" />
                                    <Tile value={r.alpa} label="Alpa" tone="rose" />
                                </div>
                                {absensi.riwayat.length === 0 ? (
                                    <EmptyState title="Belum ada riwayat absensi" />
                                ) : (
                                    <ul className="divide-y divide-slate-100">
                                        {absensi.riwayat.map((a) => (
                                            <li
                                                key={a.id || a.tanggal}
                                                className="flex flex-wrap items-center justify-between gap-2 py-3 text-xs"
                                            >
                                                <div>
                                                    <p className="font-semibold text-slate-800">
                                                        {fmtTanggal(a.tanggal)}
                                                    </p>
                                                    <p className="font-medium text-slate-500">
                                                        Masuk {a.masuk} &middot; Pulang {a.pulang}
                                                    </p>
                                                </div>
                                                <div className="flex flex-wrap items-center gap-2">
                                                    {(a.photo || a.checkOutPhoto) && (
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                setBuktiModal({
                                                                    tanggal: fmtTanggal(a.tanggal),
                                                                    status: a.status,
                                                                    photo: a.photo,
                                                                    checkOutPhoto: a.checkOutPhoto,
                                                                    checkInGps: a.checkInGps,
                                                                    checkOutGps: a.checkOutGps,
                                                                })
                                                            }
                                                            className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1 text-[11px] font-bold text-emerald-700 hover:bg-emerald-100 cursor-pointer"
                                                        >
                                                            <Eye className="h-3.5 w-3.5 text-emerald-700" />
                                                            Lihat Bukti
                                                        </button>
                                                    )}
                                                    <StatusBadge status={a.status} />
                                                </div>
                                            </li>
                                        ))}
                                    </ul>
                                )}
                            </div>
                        )}

                        {tab === "jurnal" && (
                            <div className="space-y-4">
                                <div className="grid grid-cols-2 gap-2">
                                    <Tile
                                        value={jurnal.disetujui}
                                        label="Disetujui mentor"
                                        tone="green"
                                    />
                                    <Tile
                                        value={jurnal.menunggu}
                                        label="Menunggu verifikasi"
                                        tone="amber"
                                    />
                                </div>
                                {jurnal.terbaru.length === 0 ? (
                                    <EmptyState title="Belum ada jurnal" />
                                ) : (
                                    <ul className="space-y-2">
                                        {jurnal.terbaru.map((j) => (
                                            <li
                                                key={j.tanggal + j.kegiatan}
                                                className="rounded-2xl bg-slate-50 p-4"
                                            >
                                                <div className="flex flex-wrap items-center justify-between gap-2">
                                                    <p className="text-xs font-bold text-slate-800">
                                                        {fmtTanggal(j.tanggal)}
                                                    </p>
                                                    <StatusBadge status={j.status} />
                                                </div>
                                                <p className="mt-1 text-xs font-medium text-slate-500 leading-relaxed break-words">
                                                    {j.kegiatan}
                                                </p>
                                            </li>
                                        ))}
                                    </ul>
                                )}
                            </div>
                        )}

                        {tab === "nilai" && (
                            <form onSubmit={handleSimpanNilaiGuru} className="space-y-4">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <div className="flex items-center gap-2">
                                        <StatusBadge status={nilai.status} />
                                        {predikatAkhir && (
                                            <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${predikatAkhir.warna}`}>
                                                Predikat {predikatAkhir.huruf} &bull; {predikatAkhir.label}
                                            </span>
                                        )}
                                    </div>
                                    {isNilaiLocked && (
                                        <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-600">
                                            <Lock className="h-3 w-3" /> Difinalisasi
                                        </span>
                                    )}
                                </div>

                                <div className="flex items-start gap-2.5 rounded-2xl border border-sky-200/80 bg-sky-50/70 px-3.5 py-3 text-xs text-sky-950">
                                    <Info className="mt-0.5 h-4 w-4 shrink-0 text-sky-600" />
                                    <p className="leading-relaxed">
                                        Isi skor penilaian <strong>Guru Pembimbing (0–100)</strong> dan catatan deskripsi pada kolom <strong>Guru</strong> untuk setiap Tujuan Pembelajaran. Kolom <strong>Rata-Rata</strong> digabung otomatis dengan skor <strong>IDUKA</strong>.
                                    </p>
                                </div>

                                {nilaiAlert && (
                                    <div
                                        className={`rounded-2xl border px-3.5 py-2.5 text-xs font-semibold ${
                                            nilaiAlert.type === "error"
                                                ? "border-rose-200 bg-rose-50 text-rose-700"
                                                : "border-emerald-200 bg-emerald-50 text-emerald-800"
                                        }`}
                                    >
                                        {nilaiAlert.text}
                                    </div>
                                )}

                                <div className="overflow-x-auto rounded-2xl border border-slate-200">
                                    <table className="w-full min-w-[700px] border-collapse text-left text-xs">
                                        <thead>
                                            <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-600">
                                                <th className="w-10 px-3 py-3 text-center">No</th>
                                                <th className="w-[34%] px-3 py-3">Tujuan Pembelajaran</th>
                                                <th className="w-20 px-3 py-3 text-center">Iduka</th>
                                                <th className="w-24 px-3 py-3 text-center">Guru</th>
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
                                                            <span className="text-[11px] text-slate-400">Belum</span>
                                                        )}
                                                    </td>
                                                    <td className="px-3 py-3 text-center">
                                                        {isNilaiLocked ? (
                                                            <span className="inline-block rounded-xl bg-sky-50 px-2.5 py-1.5 text-sm font-extrabold text-sky-900">
                                                                {row.guru ?? "-"}
                                                            </span>
                                                        ) : (
                                                            <input
                                                                type="number"
                                                                min={0}
                                                                max={100}
                                                                inputMode="numeric"
                                                                placeholder="0-100"
                                                                value={tpForm[row.key] ?? ""}
                                                                onChange={(e) =>
                                                                    setTpForm((prev) => ({
                                                                        ...prev,
                                                                        [row.key]: e.target.value,
                                                                    }))
                                                                }
                                                                className="w-20 rounded-xl border border-slate-300 bg-white px-2.5 py-1.5 text-center text-sm font-bold text-slate-900 focus:border-emerald-600 focus:outline-none"
                                                            />
                                                        )}
                                                    </td>
                                                    <td className="px-3 py-3 text-center">
                                                        <span className="inline-block rounded-xl bg-emerald-50/80 px-2.5 py-1.5 text-xs font-extrabold text-emerald-800">
                                                            {row.rata !== null ? row.rata : "-"}
                                                        </span>
                                                    </td>
                                                    <td className="px-3 py-3 space-y-1.5">
                                                        {isNilaiLocked ? (
                                                            <p className="text-slate-700 leading-relaxed">
                                                                {tpForm[`desc_${row.key}`] || "-"}
                                                            </p>
                                                        ) : (
                                                            <textarea
                                                                rows={2}
                                                                value={tpForm[`desc_${row.key}`] ?? ""}
                                                                onChange={(e) =>
                                                                    setTpForm((prev) => ({
                                                                        ...prev,
                                                                        [`desc_${row.key}`]: e.target.value,
                                                                    }))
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
                                            <tr className="border-t-2 border-slate-200 bg-emerald-50 font-bold text-emerald-950">
                                                <td colSpan={2} className="px-3 py-3 text-right uppercase text-[11px]">
                                                    Nilai Rata-Rata Keseluruhan
                                                </td>
                                                <td className="px-3 py-3 text-center text-sm font-extrabold">
                                                    {rekap.rataIduka ?? "-"}
                                                </td>
                                                <td className="px-3 py-3 text-center text-sm font-extrabold text-sky-900">
                                                    {rekap.rataGuru ?? "-"}
                                                </td>
                                                <td className="px-3 py-3 text-center text-sm font-extrabold text-emerald-900">
                                                    {rekap.rataAkhir ?? "-"}
                                                </td>
                                                <td className="px-3 py-3 text-xs">
                                                    {predikatAkhir
                                                        ? `${predikatAkhir.label} (${predikatAkhir.huruf})`
                                                        : "Belum lengkap"}
                                                </td>
                                            </tr>
                                        </tfoot>
                                    </table>
                                </div>

                                {!isNilaiLocked && (
                                    <div className="flex justify-end">
                                        <button
                                            type="submit"
                                            disabled={savingNilai}
                                            className={btnCls(
                                                "primary",
                                                "h-9 px-4 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                                            )}
                                        >
                                            <Check className="h-4 w-4" />
                                            <span>
                                                {savingNilai
                                                    ? "Menyimpan..."
                                                    : "Simpan Nilai Guru Pembimbing"}
                                            </span>
                                        </button>
                                    </div>
                                )}

                                <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-3.5">
                                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
                                        Skala Skor &amp; Keterangan
                                    </p>
                                    <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
                                        {SKALA_SKOR.map((s) => (
                                            <div
                                                key={s.rentang}
                                                className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-[11px]"
                                            >
                                                <span className="font-bold text-slate-800">{s.rentang}</span>
                                                <span className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${s.warna}`}>
                                                    {s.keterangan}
                                                </span>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </form>
                        )}

                        {tab === "laporan" &&
                            (laporan.length === 0 ? (
                                <EmptyState
                                    title="Tidak ada laporan"
                                    desc="Mentor belum membuat laporan untuk siswa ini."
                                />
                            ) : (
                                <ul className="space-y-2">
                                    {laporan.map((l) => (
                                        <li key={l.id}>
                                            <Link
                                                to={`/guru/laporan?id=${l.id}`}
                                                className="block rounded-2xl bg-slate-50 p-4 transition hover:bg-slate-100"
                                            >
                                                <div className="flex flex-wrap items-center gap-2">
                                                    <StatusBadge status={l.jenis} />
                                                    <StatusBadge status={l.status} />
                                                    <span className="text-[11px] font-medium text-slate-400">
                                                        {fmtTanggal(l.tanggal)}
                                                    </span>
                                                </div>
                                                <p className="mt-2 line-clamp-2 text-xs font-medium text-slate-500 leading-relaxed">
                                                    {l.uraian}
                                                </p>
                                            </Link>
                                        </li>
                                    ))}
                                </ul>
                            ))}
                    </div>
                </Card>
            </div>

            {buktiModal && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4"
                    onClick={() => setBuktiModal(null)}
                >
                    <div
                        className="w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-3xl bg-white p-5 shadow-2xl border border-slate-100 space-y-4"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="flex items-start justify-between gap-2 border-b border-slate-100 pb-3">
                            <div>
                                <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">
                                    Bukti Kehadiran PKL
                                </p>
                                <h3 className="text-base font-bold text-slate-900 mt-0.5">
                                    {buktiModal.tanggal}
                                </h3>
                            </div>
                            <button
                                type="button"
                                onClick={() => setBuktiModal(null)}
                                className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
                            >
                                <X className="h-4 w-4" />
                            </button>
                        </div>

                        <div className={buktiModal.checkOutPhoto ? "grid grid-cols-1 sm:grid-cols-2 gap-3" : ""}>
                            {buktiModal.photo && (
                                <div className="space-y-2">
                                    <p className="text-[11px] font-bold text-slate-600">Foto Masuk</p>
                                    <AuthImage
                                        src={buktiModal.photo}
                                        alt="Bukti masuk"
                                        className="w-full rounded-2xl border border-slate-200 object-cover max-h-64"
                                    />
                                </div>
                            )}
                            {buktiModal.checkOutPhoto && (
                                <div className="space-y-2">
                                    <p className="text-[11px] font-bold text-slate-600">Foto Pulang</p>
                                    <AuthImage
                                        src={buktiModal.checkOutPhoto}
                                        alt="Bukti pulang"
                                        className="w-full rounded-2xl border border-slate-200 object-cover max-h-64"
                                    />
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </GuruLayout>
    );
}
