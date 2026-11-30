import { useState } from "react";
import { ArrowLeft, BarChart3, Eye, X } from "lucide-react";
import GuruLayout from "../../layout/GuruLayout";
import AvatarSiswa from "../../ui/AvatarSiswa";
import AuthImage from "../../attendance/AuthImage";
import { Link, useParams } from "../../../utils/router";
import { getGuruSession } from "../../../utils/guruAuth";
import {
fmtTanggal,
getLaporanGuru,
getSiswaById,
} from "../../../utils/guruData";
import { Card, EmptyState, StatusBadge, Tabs, Tile } from "../../guru/ui";

const TABS = [
    { key: "absensi", label: "Absensi" },
    { key: "jurnal", label: "Jurnal" },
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

export default function GuruSiswaDetail() {
    const { id } = useParams();
    const akun = getGuruSession();
    const siswa = getSiswaById(akun.id, id);
    const [tab, setTab] = useState("absensi");
    const [buktiModal, setBuktiModal] = useState(null);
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

    const { absensi, jurnal } = siswa;
    const r = absensi.ringkasan;
    const laporan = getLaporanGuru(akun.id).filter(
        (l) => l.siswaId === siswa.id,
    );

    return (
        <GuruLayout
            title="Detail Siswa"
            subtitle="Pantau kehadiran, jurnal, dan laporan siswa bimbingan."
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
                    <div className="mt-3">
                        <Link
                            to="/guru/nilai"
                            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50/80 px-3 py-1.5 text-xs font-bold text-emerald-800 transition hover:bg-emerald-100"
                        >
                            <BarChart3 className="h-3.5 w-3.5" />
                            Kelola Nilai (4 TP)
                        </Link>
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
