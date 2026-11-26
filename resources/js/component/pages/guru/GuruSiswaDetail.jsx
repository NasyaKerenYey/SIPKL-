import GuruLayout from "../../layout/GuruLayout";
import { useState } from "react";
import { Link, useParams } from "../../../utils/router";
import { getGuruSession } from "../../../utils/guruAuth";
import {
    fmtTanggal,
    fmtWaktu,
    getLaporanGuru,
    getSiswaById,
    hitungNilai,
} from "../../../utils/guruData";
import Icon from "../../guru/icons";
import {
    Badge,
    Card,
    EmptyState,
    PageHeader,
    StatusBadge,
    Tabs,
    Tile,
} from "../../guru/ui";

const TABS = [
    { key: "absensi", label: "Absensi" },
    { key: "jurnal", label: "Jurnal" },
    { key: "nilai", label: "Nilai" },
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

export default function GuruSiswaDetail() {
    const { id } = useParams();
    const akun = getGuruSession();
    const siswa = getSiswaById(akun.id, id); // null jika bukan siswa bimbingan guru ini
    const [tab, setTab] = useState("absensi");

    if (!siswa) {
        return (
            <GuruLayout title="Siswa tidak ditemukan">
                <Card className="p-6">
                    <EmptyState title="Siswa ini tidak ada di daftar bimbingan Anda." />
                    <p className="pb-6 text-center">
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

    const { absensi, jurnal, nilai, progress } = siswa;
    const r = absensi.ringkasan;
    const hasilNilai = hitungNilai(nilai.aspek);
    const laporan = getLaporanGuru(akun.id).filter(
        (l) => l.siswaId === siswa.id,
    );

    return (
        <GuruLayout
            title="Detail Siswa"
            subtitle="Hanya untuk dilihat. Absensi, jurnal, dan nilai dikelola oleh siswa dan mentor."
        >
            <Link
                to="/guru/siswa"
                className="mb-4 inline-block text-xs font-semibold text-slate-500 hover:text-slate-800"
            >
                ← Kembali ke Siswa Bimbingan
            </Link>

            <div className="grid items-start gap-6 lg:grid-cols-[360px_1fr]">
                <div className="space-y-6">
                    <Card className="p-6 text-center">
                        <div className="mx-auto flex h-32 w-32 items-center justify-center rounded-full bg-emerald-50 text-4xl font-bold text-emerald-700 ring-4 ring-emerald-500">
                            {inisial(siswa.nama)}
                        </div>
                        <h2 className="mt-4 text-sm font-bold text-slate-900">
                            {siswa.nama}
                        </h2>
                        <p className="mt-2 inline-block rounded-full bg-emerald-50 px-4 py-1 text-xs font-semibold text-emerald-700">
                            {siswa.kelas}
                        </p>
                        <p className="mt-2 text-xs font-bold text-slate-400">
                            NISN: {siswa.nisn}
                        </p>
                        <div className="mt-3">
                            <StatusBadge status={siswa.status} />
                        </div>
                    </Card>

                    <Card className="p-6">
                        <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                            Status lokasi PKL
                        </p>
                        <div className="mt-4 flex items-center gap-3">
                            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-sky-50 text-sky-600">
                                <Icon name="building" />
                            </div>
                            <div className="min-w-0">
                                <p className="text-sm font-bold text-slate-900">
                                    {siswa.perusahaan.nama}
                                </p>
                                <p className="text-xs font-semibold text-slate-500">
                                    {siswa.perusahaan.kota}
                                </p>
                            </div>
                        </div>
                        <p className="mt-4 flex items-center gap-2 text-xs font-semibold text-slate-500">
                            <Icon name="pin" className="h-4 w-4 shrink-0" />{" "}
                            {siswa.perusahaan.alamat}
                        </p>
                        <p className="mt-2 text-xs font-semibold text-slate-500">
                            Mentor: {siswa.mentor.nama} · {siswa.mentor.telp}
                        </p>
                        <p className="mt-2 text-xs font-semibold text-slate-500">
                            Periode: {fmtTanggal(siswa.periode.mulai)} -{" "}
                            {fmtTanggal(siswa.periode.selesai)}
                        </p>
                        <div className="mt-4 flex items-center justify-between text-xs font-bold">
                            <span className="text-slate-600">
                                {progress.label}
                            </span>
                            <span
                                className={
                                    siswa.status === "Dihentikan"
                                        ? "text-red-600"
                                        : "text-emerald-700"
                                }
                            >
                                {progress.persen}%
                            </span>
                        </div>
                        <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-slate-100">
                            <div
                                className={`h-full rounded-full ${siswa.status === "Dihentikan" ? "bg-red-500" : "bg-emerald-500"}`}
                                style={{ width: `${progress.persen}%` }}
                            />
                        </div>
                    </Card>
                </div>

                <Card className="p-6">
                    <Tabs tabs={TABS} active={tab} onChange={setTab} />

                    <div className="pt-5">
                        {tab === "absensi" && (
                            <div className="space-y-4">
                                <div className="grid grid-cols-4 gap-2">
                                    <Tile
                                        value={r.hadir}
                                        label="Hadir"
                                        tone="green"
                                    />
                                    <Tile
                                        value={r.sakit}
                                        label="Sakit"
                                        tone="amber"
                                    />
                                    <Tile
                                        value={r.izin}
                                        label="Izin"
                                        tone="blue"
                                    />
                                    <Tile
                                        value={r.alpa}
                                        label="Alpa"
                                        tone="red"
                                    />
                                </div>
                                {absensi.riwayat.length === 0 ? (
                                    <EmptyState title="Belum ada data absensi" />
                                ) : (
                                    <div className="overflow-x-auto rounded-2xl bg-slate-50">
                                        <table className="min-w-full text-xs">
                                            <thead className="text-left text-[10px] uppercase tracking-wide text-slate-400">
                                                <tr>
                                                    <th className="px-4 py-3">
                                                        Tanggal
                                                    </th>
                                                    <th className="px-4 py-3">
                                                        Masuk
                                                    </th>
                                                    <th className="px-4 py-3">
                                                        Pulang
                                                    </th>
                                                    <th className="px-4 py-3">
                                                        Status
                                                    </th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-white">
                                                {absensi.riwayat.map((a) => (
                                                    <tr key={a.tanggal}>
                                                        <td className="px-4 py-3 font-semibold text-slate-700">
                                                            {fmtTanggal(
                                                                a.tanggal,
                                                            )}
                                                        </td>
                                                        <td className="px-4 py-3 text-slate-600">
                                                            {a.masuk}
                                                        </td>
                                                        <td className="px-4 py-3 text-slate-600">
                                                            {a.pulang}
                                                        </td>
                                                        <td className="px-4 py-3">
                                                            <StatusBadge
                                                                status={
                                                                    a.status
                                                                }
                                                            />
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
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
                                                <div className="flex items-center justify-between gap-2">
                                                    <p className="text-xs font-bold text-slate-800">
                                                        {fmtTanggal(j.tanggal)}
                                                    </p>
                                                    <StatusBadge
                                                        status={j.status}
                                                    />
                                                </div>
                                                <p className="mt-1 text-xs text-slate-600">
                                                    {j.kegiatan}
                                                </p>
                                            </li>
                                        ))}
                                    </ul>
                                )}
                            </div>
                        )}

                        {tab === "nilai" && (
                            <div>
                                <div className="mb-4 flex flex-wrap items-center gap-2">
                                    <StatusBadge status={nilai.status} />
                                    {nilai.status === "Disimpan Mentor" && (
                                        <Badge tone="slate">
                                            Revisi mentor {nilai.revisi}/1
                                        </Badge>
                                    )}
                                </div>
                                {!hasilNilai ? (
                                    <EmptyState
                                        title="Nilai belum diisi"
                                        desc="Mentor belum mengisi nilai untuk siswa ini."
                                    />
                                ) : (
                                    <div className="overflow-hidden rounded-2xl bg-slate-50">
                                        <table className="min-w-full text-xs">
                                            <tbody className="divide-y divide-white">
                                                {nilai.aspek.map((a) => (
                                                    <tr key={a.nama}>
                                                        <td className="px-4 py-3 font-semibold text-slate-700">
                                                            {a.nama}
                                                        </td>
                                                        <td className="px-4 py-3 text-right font-bold text-slate-900">
                                                            {a.nilai}
                                                        </td>
                                                    </tr>
                                                ))}
                                                <tr className="bg-emerald-50 font-bold text-emerald-800">
                                                    <td className="px-4 py-3">
                                                        Rata-rata
                                                    </td>
                                                    <td className="px-4 py-3 text-right">
                                                        {hasilNilai.rata} (
                                                        {hasilNilai.predikat})
                                                    </td>
                                                </tr>
                                            </tbody>
                                        </table>
                                    </div>
                                )}
                            </div>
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
                                                    <StatusBadge
                                                        status={l.jenis}
                                                    />
                                                    <StatusBadge
                                                        status={l.status}
                                                    />
                                                    <span className="text-[10px] font-semibold text-slate-400">
                                                        {fmtWaktu(l.tanggal)}
                                                    </span>
                                                </div>
                                                <p className="mt-2 line-clamp-2 text-xs text-slate-600 font-semibold">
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
        </GuruLayout>
    );
}
