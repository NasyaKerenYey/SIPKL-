import GuruLayout from "../../layout/GuruLayout";
import { useCallback, useEffect, useState } from "react";
import { Link, useSearchParams } from "../../../utils/router";
import { getGuruSession } from "../../../utils/guruAuth";
import {
    catatHubungiSiswa,
    fmtWaktu,
    getLaporanGuru,
    mintaDataTambahan,
    REKOMENDASI,
    simulasiMentorKirimData,
    STATUS_KEPUTUSAN,
    teruskanKeAdmin,
} from "../../../utils/guruData";
import {
    Badge,
    Button,
    Card,
    EmptyState,
    Field,
    inputCls,
    Modal,
    PageHeader,
    StatusBadge,
    useGuruToast,
} from "../../guru/ui";

const FILTER = [
    { key: "Semua", cocok: () => true },
    { key: "Baru", cocok: (l) => l.status === "Baru" },
    {
        key: "Perlu data tambahan",
        cocok: (l) => l.status === "Perlu data tambahan",
    },
    { key: "Menunggu admin", cocok: (l) => l.status === "Menunggu admin" },
    {
        key: "Sudah diputuskan",
        cocok: (l) => STATUS_KEPUTUSAN.includes(l.status),
    },
];

const MODAL = {
    catatan: {
        title: "Catat hasil menghubungi siswa",
        label: "Hasil percakapan dengan siswa",
        hint: "Minimal 10 karakter. Contoh: siswa dihubungi lewat telepon, alasan, dan kesanggupan memperbaiki.",
        submit: "Simpan catatan",
    },
    minta: {
        title: "Minta data tambahan ke mentor",
        label: "Data yang dibutuhkan",
        hint: "Minimal 10 karakter. Laporan akan menunggu sampai mentor mengirim data.",
        submit: "Kirim permintaan",
    },
    teruskan: {
        title: "Teruskan ke admin dengan rekomendasi",
        label: "Catatan rekomendasi",
        hint: "Minimal 10 karakter. Setelah diteruskan, laporan tidak bisa diubah lagi oleh guru.",
        submit: "Teruskan ke admin",
    },
};

const SUMBER = {
    laporan: "Laporan mentor",
    hubungi_siswa: "Hubungi siswa",
    minta_data: "Minta data",
    data_tambahan: "Data tambahan",
    rekomendasi: "Rekomendasi",
};

export default function GuruLapor() {
    const akun = getGuruSession();
    const [params, setParams] = useSearchParams();
    const [daftar, setDaftar] = useState(() => getLaporanGuru(akun.id));
    const [filter, setFilter] = useState("Semua");
    const [mode, setMode] = useState(null);
    const [teks, setTeks] = useState("");
    const [rekom, setRekom] = useState("");
    const [error, setError] = useState("");
    const { show, node } = useGuruToast();

    const muat = useCallback(
        () => setDaftar(getLaporanGuru(akun.id)),
        [akun.id],
    );
    useEffect(() => {
        window.addEventListener("guru-data-changed", muat);
        return () => window.removeEventListener("guru-data-changed", muat);
    }, [muat]);

    const siswaId = params.get("siswa"); // dari tombol "Laporan" di kartu siswa
    const dasar = siswaId
        ? daftar.filter((l) => l.siswaId === siswaId)
        : daftar;
    const terpilih = daftar.find((l) => l.id === params.get("id")) || null;
    const f = FILTER.find((x) => x.key === filter);
    const tampil = dasar.filter(f.cocok);

    const pilih = (id) => {
        const next = new URLSearchParams(params);
        next.set("id", id);
        setParams(next, { replace: true });
    };
    const tutup = () => {
        setMode(null);
        setTeks("");
        setRekom("");
        setError("");
    };

    const kirim = (e) => {
        e.preventDefault();
        let r;
        if (mode === "catatan")
            r = catatHubungiSiswa(akun.id, terpilih.id, teks);
        if (mode === "minta") r = mintaDataTambahan(akun.id, terpilih.id, teks);
        if (mode === "teruskan")
            r = teruskanKeAdmin(akun.id, terpilih.id, {
                rekomendasi: rekom,
                catatan: teks,
            });
        if (!r.ok) return setError(r.error);
        show(
            mode === "catatan"
                ? "Catatan tersimpan."
                : mode === "minta"
                  ? "Permintaan dikirim ke mentor."
                  : "Laporan diteruskan ke admin.",
        );
        tutup();
    };

    const sudahHubungi = terpilih?.timeline.some(
        (t) => t.tipe === "hubungi_siswa",
    );

    return (
        <GuruLayout
            title="Laporan Mentor"
            subtitle="Hubungi siswa, minta data tambahan bila perlu, lalu teruskan ke admin dengan rekomendasi."
        >
            <div className="mb-5 flex flex-wrap items-center gap-2">
                {FILTER.map((x) => (
                    <button
                        key={x.key}
                        onClick={() => setFilter(x.key)}
                        className={`rounded-full px-4 py-1.5 text-xs font-bold transition ${
                            filter === x.key
                                ? "bg-emerald-700 text-white"
                                : "bg-white text-slate-600 hover:bg-slate-50"
                        }`}
                    >
                        {x.key} ({dasar.filter(x.cocok).length})
                    </button>
                ))}
                {siswaId && (
                    <button
                        onClick={() => setParams({}, { replace: true })}
                        className="rounded-full bg-amber-100 px-4 py-1.5 text-xs font-bold text-amber-800"
                    >
                        Filter siswa ✕
                    </button>
                )}
            </div>

            <div className="grid items-start gap-6 lg:grid-cols-5">
                <Card className="p-3 lg:col-span-2">
                    {tampil.length === 0 ? (
                        <EmptyState
                            title="Tidak ada laporan"
                            desc="Tidak ada laporan pada filter ini."
                        />
                    ) : (
                        <ul className="space-y-1.5">
                            {tampil.map((l) => (
                                <li key={l.id}>
                                    <button
                                        onClick={() => pilih(l.id)}
                                        className={`block w-full rounded-2xl p-4 text-left transition ${terpilih?.id === l.id ? "bg-emerald-50 ring-1 ring-emerald-200" : "hover:bg-slate-50"}`}
                                    >
                                        <div className="flex items-center justify-between gap-2">
                                            <p className="text-sm font-bold text-slate-800">
                                                {l.siswa.nama}
                                            </p>
                                            <StatusBadge status={l.status} />
                                        </div>
                                        <div className="mt-1.5 flex items-center gap-2">
                                            <StatusBadge status={l.jenis} />
                                            <span className="text-[11px] font-semibold text-slate-400">
                                                {fmtWaktu(l.tanggal)}
                                            </span>
                                        </div>
                                        <p className="mt-2 line-clamp-2 text-xs font-semibold text-slate-500">
                                            {l.uraian}
                                        </p>
                                    </button>
                                </li>
                            ))}
                        </ul>
                    )}
                </Card>

                <div className="lg:col-span-3">
                    {!terpilih ? (
                        <Card className="p-6">
                            <EmptyState
                                title="Pilih laporan"
                                desc="Pilih satu laporan di daftar untuk melihat detail dan menindaklanjuti."
                            />
                        </Card>
                    ) : (
                        <Card className="p-6">
                            <div className="flex flex-wrap items-start justify-between gap-2">
                                <div>
                                    <h2 className="text-sm font-bold text-slate-900">
                                        {terpilih.siswa.nama}
                                    </h2>
                                    <p className="text-xs font-semibold text-slate-500">
                                        {terpilih.siswa.kelas} ·{" "}
                                        {terpilih.siswa.perusahaan.nama}
                                    </p>
                                    <p className="text-[11px] font-semibold text-slate-400">
                                        Dilaporkan oleh {terpilih.mentorNama} ·{" "}
                                        {fmtWaktu(terpilih.tanggal)}
                                    </p>
                                </div>
                                <div className="flex gap-2">
                                    <StatusBadge status={terpilih.jenis} />
                                    <StatusBadge status={terpilih.status} />
                                </div>
                            </div>
                            <Link
                                to={`/guru/siswa/${terpilih.siswa.id}`}
                                className="mt-2 inline-block text-xs font-semibold text-emerald-700 hover:underline"
                            >
                                Lihat absensi, jurnal, dan nilai siswa →
                            </Link>

                            <h3 className="mt-5 text-xs font-bold text-slate-700">
                                Uraian mentor
                            </h3>
                            <p className="mt-1 whitespace-pre-line rounded-2xl bg-slate-50 p-4 text-xs font-semibold text-slate-700">
                                {terpilih.uraian}
                            </p>

                            {terpilih.status === "Perlu data tambahan" &&
                                terpilih.permintaanData && (
                                    <div className="mt-4 rounded-2xl bg-amber-50 p-4 text-xs font-semibold text-amber-900">
                                        <p className="font-bold">
                                            Menunggu data dari mentor
                                        </p>
                                        <p className="mt-0.5">
                                            {terpilih.permintaanData}
                                        </p>
                                    </div>
                                )}

                            {terpilih.rekomendasi && (
                                <div className="mt-4 rounded-2xl bg-emerald-50 p-4 text-xs font-semibold text-emerald-900">
                                    <p className="font-bold">
                                        Rekomendasi guru:{" "}
                                        {
                                            REKOMENDASI.find(
                                                (r) =>
                                                    r.value ===
                                                    terpilih.rekomendasi.jenis,
                                            )?.label
                                        }
                                    </p>
                                    <p className="mt-0.5">
                                        {terpilih.rekomendasi.catatan}
                                    </p>
                                </div>
                            )}

                            <h3 className="mt-5 text-xs font-bold text-slate-700">
                                Riwayat tindak lanjut
                            </h3>
                            <ol className="mt-3 space-y-4 border-l-2 border-slate-100 pl-5">
                                {terpilih.timeline.map((t, i) => (
                                    <li key={i} className="relative">
                                        <span className="absolute -left-[27px] top-1.5 h-3 w-3 rounded-full border-2 border-white bg-emerald-500" />
                                        <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold text-slate-400">
                                            <Badge
                                                tone={
                                                    t.oleh === "Guru"
                                                        ? "green"
                                                        : "slate"
                                                }
                                            >
                                                {t.oleh}
                                            </Badge>
                                            <span>{SUMBER[t.tipe]}</span>
                                            <span>{fmtWaktu(t.waktu)}</span>
                                        </div>
                                        <p className="mt-1 text-xs font-semibold text-slate-700">
                                            {t.teks}
                                        </p>
                                    </li>
                                ))}
                            </ol>

                            {terpilih.status === "Baru" && (
                                <div className="mt-6 space-y-2 border-t border-slate-100 pt-5">
                                    <div className="flex flex-wrap gap-2">
                                        <Button
                                            variant="secondary"
                                            onClick={() => setMode("catatan")}
                                        >
                                            Catat hasil hubungi siswa
                                        </Button>
                                        <Button
                                            variant="secondary"
                                            onClick={() => setMode("minta")}
                                        >
                                            Minta data tambahan
                                        </Button>
                                        <Button
                                            onClick={() => setMode("teruskan")}
                                            disabled={!sudahHubungi}
                                        >
                                            Teruskan ke admin
                                        </Button>
                                    </div>
                                    {!sudahHubungi && (
                                        <p className="text-[11px] font-semibold text-slate-500">
                                            Tombol “Teruskan ke admin” aktif
                                            setelah Anda mencatat hasil
                                            menghubungi siswa.
                                        </p>
                                    )}
                                </div>
                            )}

                            {terpilih.status === "Perlu data tambahan" && (
                                <div className="mt-6 border-t border-slate-100 pt-5">
                                    <p className="text-xs font-semibold text-slate-500">
                                        Laporan akan kembali berstatus Baru
                                        setelah mentor mengirim data tambahan.
                                    </p>
                                    {import.meta.env.DEV && (
                                        <Button
                                            variant="ghost"
                                            className="mt-2"
                                            onClick={() => {
                                                const r =
                                                    simulasiMentorKirimData(
                                                        akun.id,
                                                        terpilih.id,
                                                    );
                                                show(
                                                    r.ok
                                                        ? "Simulasi: mentor mengirim data."
                                                        : r.error,
                                                    r.ok ? "success" : "error",
                                                );
                                            }}
                                        >
                                            Simulasikan mentor mengirim data
                                            (dev)
                                        </Button>
                                    )}
                                </div>
                            )}

                            {terpilih.status === "Menunggu admin" && (
                                <p className="mt-6 border-t border-slate-100 pt-5 text-xs font-semibold text-slate-500">
                                    Sudah diteruskan. Menunggu keputusan admin.
                                </p>
                            )}
                            {STATUS_KEPUTUSAN.includes(terpilih.status) && (
                                <p className="mt-6 border-t border-slate-100 pt-5 text-xs font-semibold text-slate-500">
                                    Laporan sudah diputuskan oleh admin.
                                </p>
                            )}
                        </Card>
                    )}
                </div>
            </div>

            <Modal
                open={Boolean(mode)}
                title={mode ? MODAL[mode].title : ""}
                onClose={tutup}
                footer={
                    <>
                        <Button variant="secondary" onClick={tutup}>
                            Batal
                        </Button>
                        <Button type="submit" form="form-lapor-guru">
                            {mode ? MODAL[mode].submit : ""}
                        </Button>
                    </>
                }
            >
                {mode && (
                    <form
                        id="form-lapor-guru"
                        onSubmit={kirim}
                        className="space-y-4"
                    >
                        {mode === "teruskan" && (
                            <fieldset>
                                <legend className="mb-1.5 text-xs font-semibold text-slate-700">
                                    Rekomendasi
                                </legend>
                                <div className="space-y-2">
                                    {REKOMENDASI.map((r) => (
                                        <label
                                            key={r.value}
                                            className="flex items-center gap-2 text-xs font-semibold text-slate-700"
                                        >
                                            <input
                                                type="radio"
                                                name="rekom"
                                                value={r.value}
                                                checked={rekom === r.value}
                                                onChange={() =>
                                                    setRekom(r.value)
                                                }
                                                className="accent-emerald-700"
                                            />
                                            {r.label}
                                        </label>
                                    ))}
                                </div>
                            </fieldset>
                        )}
                        <Field
                            label={MODAL[mode].label}
                            hint={MODAL[mode].hint}
                            error={error}
                        >
                            <textarea
                                className={inputCls}
                                rows={4}
                                value={teks}
                                onChange={(e) => setTeks(e.target.value)}
                            />
                        </Field>
                    </form>
                )}
            </Modal>

            {node}
        </GuruLayout>
    );
}
