import GuruLayout from "../../layout/GuruLayout";
import { useEffect, useState } from "react";
import { Link } from "../../../utils/router";
import { getGuruSession } from "../../../utils/guruAuth";
import { fmtTanggal, ringkasanGuru } from "../../../utils/guruData";
import {
    Badge,
    Card,
    EmptyState,
    PageHeader,
    StatusBadge,
    Tile,
} from "../../guru/ui";

export default function GuruDashboard() {
    const akun = getGuruSession();
    const [data, setData] = useState(() => ringkasanGuru(akun.id));

    useEffect(() => {
        const muat = () => setData(ringkasanGuru(akun.id));
        window.addEventListener("guru-data-changed", muat);
        return () => window.removeEventListener("guru-data-changed", muat);
    }, [akun.id]);

    return (
        <GuruLayout
            title="Dashboard"
            subtitle={`Halo, ${akun.nama}. Ringkasan siswa bimbingan dan laporan dari mentor.`}
        >
            <Card className="p-6">
                <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                    <Tile
                        value={data.siswaAktif}
                        label={`Siswa aktif (${data.siswaTotal} total)`}
                        tone="green"
                    />
                    <Tile
                        value={data.laporanBaru}
                        label="Laporan baru"
                        tone="green"
                    />
                    <Tile
                        value={data.perluData}
                        label="Menunggu data mentor"
                        tone="amber"
                    />
                    <Tile
                        value={data.menungguAdmin}
                        label="Menunggu admin"
                        tone="emerald"
                    />
                </div>
            </Card>

            <div className="grid gap-6 lg:grid-cols-2">
                <Card className="p-6">
                    <div className="mb-3 flex items-center justify-between">
                        <h2 className="text-sm font-bold text-slate-900">
                            Laporan baru dari mentor
                        </h2>
                        <Link
                            to="/guru/laporan"
                            className="text-xs font-semibold text-emerald-700 hover:underline"
                        >
                            Lihat semua
                        </Link>
                    </div>
                    {data.laporanTerbaru.length === 0 ? (
                        <EmptyState
                            title="Tidak ada laporan baru"
                            desc="Laporan dari mentor akan muncul di sini."
                        />
                    ) : (
                        <ul className="space-y-2">
                            {data.laporanTerbaru.map((l) => (
                                <li key={l.id}>
                                    <Link
                                        to={`/guru/laporan?id=${l.id}`}
                                        className="block rounded-2xl bg-slate-50 p-4 transition hover:bg-slate-100"
                                    >
                                        <div className="flex items-center justify-between gap-2">
                                            <p className="text-sm font-bold text-slate-800">
                                                {l.siswa.nama}
                                            </p>
                                            <StatusBadge status={l.jenis} />
                                        </div>
                                        <p className="mt-1 line-clamp-2 text-xs font-semibold text-slate-500">
                                            {l.uraian}
                                        </p>
                                        <p className="mt-1.5 text-[11px] font-semibold text-slate-400">
                                            {fmtTanggal(l.tanggal)} · Mentor:{" "}
                                            {l.mentorNama}
                                        </p>
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    )}
                </Card>

                <Card className="p-6">
                    <div className="mb-3 flex items-center justify-between">
                        <h2 className="text-sm font-bold text-slate-900">
                            Siswa perlu perhatian
                        </h2>
                        <Link
                            to="/guru/siswa"
                            className="text-xs font-semibold text-emerald-700 hover:underline"
                        >
                            Semua siswa
                        </Link>
                    </div>
                    {data.perhatian.length === 0 ? (
                        <EmptyState
                            title="Semua siswa aman"
                            desc="Tidak ada alpa, keterlambatan berulang, atau jurnal menumpuk."
                        />
                    ) : (
                        <ul className="space-y-2">
                            {data.perhatian.map((s) => (
                                <li key={s.id}>
                                    <Link
                                        to={`/guru/siswa/${s.id}`}
                                        className="flex items-center justify-between gap-3 rounded-2xl bg-slate-50 p-4 transition hover:bg-slate-100"
                                    >
                                        <div className="min-w-0">
                                            <p className="truncate text-sm font-bold text-slate-800">
                                                {s.nama}
                                            </p>
                                            <p className="truncate text-xs font-semibold text-slate-500">
                                                {s.perusahaan.nama}
                                            </p>
                                        </div>
                                        <div className="flex flex-wrap justify-end gap-1">
                                            {s.perhatian.map((p) => (
                                                <Badge key={p} tone="amber">
                                                    {p}
                                                </Badge>
                                            ))}
                                        </div>
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    )}
                </Card>
            </div>
        </GuruLayout>
    );
}
