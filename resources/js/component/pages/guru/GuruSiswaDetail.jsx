import GuruLayout from "../../layout/GuruLayout";
import { useState } from "react";
import { Link, useParams } from "../../../utils/router";
import { ArrowLeft, BarChart3, ExternalLink, Eye, History, Info, Lock, MapPin, X } from "lucide-react";
import AuthImage from "../../attendance/AuthImage";
import { getGuruSession } from "../../../utils/guruAuth";
import {
    fmtTanggal,
    fmtWaktu,
    getLaporanGuru,
    getSiswaById,
    hitungNilai,
} from "../../../utils/guruData";
import Icon from "../../guru/icons";
import { Card, EmptyState, StatusBadge, Tabs, Tile } from "../../guru/ui";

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
    const siswa = getSiswaById(akun.id, id); // null jika bukan siswa bimbingan guru ini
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

    const { absensi, jurnal, nilai, progress } = siswa;
    const r = absensi.ringkasan;
    const hasilNilai = hitungNilai(nilai.aspek);
    const laporan = getLaporanGuru(akun.id).filter(
        (l) => l.siswaId === siswa.id,
    );

    const revisiDipakai = Number(nilai.revisi || 0) >= 1;
    const tglIsi = nilai.dinilaiPada || nilai.diisiPada;
    const tglRevisi = nilai.direvisiPada;

    return (
        <GuruLayout
            title="Detail Siswa"
            subtitle="Hanya untuk dilihat. Absensi, jurnal, dan nilai dikelola oleh siswa dan mentor."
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
                        <div className="mx-auto flex h-28 w-28 items-center justify-center rounded-full bg-emerald-50 text-3xl font-bold text-emerald-700 ring-4 ring-emerald-500">
                            {inisial(siswa.nama)}
                        </div>
                        <h2 className="mt-4 text-sm font-bold text-slate-900 break-words">
                            {siswa.nama}
                        </h2>
                        <p className="mt-2 inline-block rounded-full bg-emerald-50 px-3.5 py-1 text-xs font-semibold text-emerald-700">
                            {siswa.kelas}
                        </p>
                        <p className="mt-2 text-xs font-medium text-slate-500">
                            NISN: {siswa.nisn}
                        </p>
                        <div className="mt-3">
                            <StatusBadge status={siswa.status} />
                        </div>
                    </Card>

                    <Card className="p-4 sm:p-6">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                            Status lokasi PKL
                        </p>
                        <div className="mt-3 flex items-center gap-3">
                            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                                <Icon name="building" />
                            </div>
                            <div className="min-w-0">
                                <p className="text-sm font-bold text-slate-800 break-words">
                                    {siswa.perusahaan.nama}
                                </p>
                                <p className="text-xs font-medium text-slate-500">
                                    {siswa.perusahaan.kota}
                                </p>
                            </div>
                        </div>
                        <div className="mt-4 space-y-1.5 text-xs font-medium text-slate-500">
                            <p className="flex items-start gap-2 break-words">
                                <Icon
                                    name="pin"
                                    className="h-4 w-4 shrink-0"
                                />{" "}
                                {siswa.perusahaan.alamat}
                            </p>
                            <p className="break-words">
                                Mentor: {siswa.mentor.nama} &bull;{" "}
                                {siswa.mentor.telp}
                            </p>
                            <p>
                                Periode: {fmtTanggal(siswa.periode.mulai)} -{" "}
                                {fmtTanggal(siswa.periode.selesai)}
                            </p>
                        </div>
                        <div className="mt-4 flex items-center justify-between text-xs font-bold">
                            <span className="text-slate-600">
                                {progress.label}
                            </span>
                            <span
                                className={
                                    siswa.status === "Dihentikan"
                                        ? "text-rose-600"
                                        : "text-emerald-700"
                                }
                            >
                                {progress.persen}%
                            </span>
                        </div>
                        <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-slate-100">
                            <div
                                className={`h-full rounded-full ${siswa.status === "Dihentikan" ? "bg-rose-500" : "bg-emerald-500"}`}
                                style={{ width: `${progress.persen}%` }}
                            />
                        </div>
                    </Card>
                </div>

                <Card className="p-4 sm:p-6 min-w-0">
                    <Tabs tabs={TABS} active={tab} onChange={setTab} />

                    <div className="pt-5">
                        {tab === "absensi" && (
                            <div className="space-y-4">
                                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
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
                                    <ul className="space-y-2">
                                        {absensi.riwayat.map((a) => (
                                            <li
                                                key={a.tanggal}
                                                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border border-slate-100 rounded-2xl p-3"
                                            >
                                                <div className="min-w-0 flex-1">
                                                    <p className="text-xs font-bold text-slate-800">
                                                        {fmtTanggal(a.tanggal)}
                                                    </p>
                                                    <p className="text-[11px] font-medium text-slate-500">
                                                        Masuk {a.masuk} &bull; Pulang {a.pulang}
                                                    </p>
                                                    {a.note && (
                                                        <p className="mt-0.5 text-[11px] text-slate-400 italic">
                                                            “{a.note}”
                                                        </p>
                                                    )}
                                                </div>
                                                <div className="flex flex-wrap items-center gap-2 shrink-0">
                                                {(a.photo || a.checkOutPhoto) && (
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            setBuktiModal({
                                                                tanggal: fmtTanggal(a.tanggal),
                                                                status: a.status === "Terlambat" && a.lateMinutes > 0 ? `Terlambat ${fmtDurasiMenit(a.lateMinutes)}` : a.status,
                                                                isCheckoutLate: a.isCheckoutLate,
                                                                checkoutLateMinutes: a.checkoutLateMinutes,
                                                                masuk: a.masuk,
                                                                pulang: a.pulang,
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
                                                <StatusBadge
                                                    status={
                                                        a.status === "Terlambat" && a.lateMinutes > 0
                                                            ? `Terlambat ${fmtDurasiMenit(a.lateMinutes)}`
                                                            : a.status
                                                    }
                                                />
                                                {a.isCheckoutLate && (
                                                    <StatusBadge
                                                        status={
                                                            a.checkoutLateMinutes > 0
                                                                ? `Pulang Telat ${fmtDurasiMenit(a.checkoutLateMinutes)}`
                                                                : "Pulang Telat"
                                                        }
                                                    />
                                                )}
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
                                                    <StatusBadge
                                                        status={j.status}
                                                    />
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
                            <div className="space-y-4">
                                <div className="flex flex-wrap items-center gap-2">
                                    <StatusBadge status={nilai.status} />
                                </div>

                                {!hasilNilai ? (
                                    <div className="rounded-2xl border border-dashed border-slate-300 p-6 sm:p-10 text-center space-y-2">
                                        <BarChart3 className="w-8 h-8 mx-auto text-slate-300" />
                                        <p className="text-sm font-bold text-slate-700">
                                            Belum dinilai mentor
                                        </p>
                                        <p className="text-xs font-medium text-slate-500">
                                            Nilai muncul setelah mentor
                                            mengisinya. Guru tidak bisa
                                            mengubah nilai.
                                        </p>
                                    </div>
                                ) : (
                                    <>
                                        <div className="flex items-start gap-2 text-xs font-medium text-slate-500">
                                            {revisiDipakai ? (
                                                <Lock className="w-4 h-4 shrink-0 mt-0.5 text-slate-400" />
                                            ) : (
                                                <Info className="w-4 h-4 shrink-0 mt-0.5 text-slate-400" />
                                            )}
                                            <p>
                                                {revisiDipakai
                                                    ? "Revisi mentor: sudah dipakai, nilai terkunci"
                                                    : "Revisi mentor: belum dipakai (sisa 1x)"}
                                            </p>
                                        </div>
                                        {(tglIsi || tglRevisi) && (
                                            <div className="flex items-start gap-2 text-[11px] font-medium text-slate-400">
                                                <History className="w-4 h-4 shrink-0 -mt-0.5" />
                                                <p>
                                                    {tglIsi &&
                                                        `Diisi pada ${fmtWaktu(tglIsi)}`}
                                                    {tglIsi && tglRevisi && ", "}
                                                    {tglRevisi &&
                                                        `direvisi pada ${fmtWaktu(tglRevisi)}`}
                                                </p>
                                            </div>
                                        )}

                                        <div className="overflow-hidden rounded-2xl bg-slate-50">
                                            <table className="w-full text-xs">
                                                <tbody className="divide-y divide-white">
                                                    {nilai.aspek.map((a) => (
                                                        <tr key={a.nama}>
                                                            <td className="px-4 py-3 font-semibold text-slate-700">
                                                                {a.nama}
                                                            </td>
                                                            <td className="px-4 py-3 text-right font-bold text-slate-800">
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
                                                            {hasilNilai.predikat}
                                                            )
                                                        </td>
                                                    </tr>
                                                </tbody>
                                            </table>
                                        </div>
                                    </>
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
                                                    <span className="text-[11px] font-medium text-slate-400">
                                                        {fmtWaktu(l.tanggal)}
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
                            <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                                <StatusBadge status={buktiModal.status} />
                                {buktiModal.isCheckoutLate && (
                                    <StatusBadge
                                        status={
                                            buktiModal.checkoutLateMinutes > 0
                                                ? `Pulang Telat ${fmtDurasiMenit(buktiModal.checkoutLateMinutes)}`
                                                : "Pulang Telat"
                                        }
                                    />
                                )}
                            </div>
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
                                <div className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-950 aspect-[4/3] relative">
                                    <AuthImage
                                        src={buktiModal.photo}
                                        alt="Selfie Masuk"
                                        className="h-full w-full object-cover"
                                    />
                                    <span className="absolute bottom-2 left-2 rounded-lg bg-slate-900/80 px-2.5 py-1 text-[10px] font-semibold text-white">
                                        Masuk &bull; {buktiModal.masuk} WIB
                                    </span>
                                </div>
                                {buktiModal.checkInGps && Number.isFinite(Number(buktiModal.checkInGps.lat)) && (
                                    <div className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 text-[11px] border border-slate-100">
                                        <span className="inline-flex items-center gap-1 font-medium text-slate-600 truncate">
                                            <MapPin className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                                            {Number(buktiModal.checkInGps.lat).toFixed(5)}, {Number(buktiModal.checkInGps.lng).toFixed(5)}
                                            {buktiModal.checkInGps.distanceMeters != null ? ` (${buktiModal.checkInGps.distanceMeters} m)` : ""}
                                        </span>
                                        <a
                                            href={`https://www.google.com/maps?q=${Number(buktiModal.checkInGps.lat)},${Number(buktiModal.checkInGps.lng)}`}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="inline-flex items-center gap-1 font-bold text-emerald-700 hover:underline shrink-0 ml-2"
                                        >
                                            Peta <ExternalLink className="h-3 w-3" />
                                        </a>
                                    </div>
                                )}
                            </div>
                        )}

                        {buktiModal.checkOutPhoto && (
                            <div className="space-y-2">
                                <div className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-950 aspect-[4/3] relative">
                                    <AuthImage
                                        src={buktiModal.checkOutPhoto}
                                        alt="Selfie Pulang"
                                        className="h-full w-full object-cover"
                                    />
                                    <span className="absolute bottom-2 left-2 rounded-lg bg-emerald-950/85 px-2.5 py-1 text-[10px] font-semibold text-emerald-100">
                                        Pulang &bull; {buktiModal.pulang} WIB
                                    </span>
                                </div>
                                {buktiModal.checkOutGps && Number.isFinite(Number(buktiModal.checkOutGps.lat)) && (
                                    <div className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 text-[11px] border border-slate-100">
                                        <span className="inline-flex items-center gap-1 font-medium text-slate-600 truncate">
                                            <MapPin className="h-3.5 w-3.5 text-sky-600 shrink-0" />
                                            {Number(buktiModal.checkOutGps.lat).toFixed(5)}, {Number(buktiModal.checkOutGps.lng).toFixed(5)}
                                            {buktiModal.checkOutGps.distanceMeters != null ? ` (${buktiModal.checkOutGps.distanceMeters} m)` : ""}
                                        </span>
                                        <a
                                            href={`https://www.google.com/maps?q=${Number(buktiModal.checkOutGps.lat)},${Number(buktiModal.checkOutGps.lng)}`}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="inline-flex items-center gap-1 font-bold text-emerald-700 hover:underline shrink-0 ml-2"
                                        >
                                            Peta <ExternalLink className="h-3 w-3" />
                                        </a>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                </div>
            </div>
        )}
        </GuruLayout>
    );
}
