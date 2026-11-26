import GuruLayout from "../../layout/GuruLayout";
import { useEffect, useState } from "react";
import { Link } from "../../../utils/router";
import { Clock, Flag, Send, Users } from "lucide-react";
import { getGuruSession } from "../../../utils/guruAuth";
import { fmtTanggal, ringkasanGuru } from "../../../utils/guruData";
import { Badge, EmptyState, StatusBadge } from "../../guru/ui";

function KotakStat({ value, label, icon: Icon }) {
  return (
    <div className="rounded-2xl border border-slate-100 bg-white p-4 shadow-xs">
      <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
        <Icon className="h-5 w-5" />
      </div>
      <p className="mt-3 text-2xl font-bold text-slate-800">{value}</p>
      <p className="text-xs font-semibold text-slate-500">{label}</p>
    </div>
  );
}

export default function GuruDashboard() {
    const akun = getGuruSession();
    const [data, setData] = useState(() => ringkasanGuru(akun.id));

    useEffect(() => {
        const muat = () => setData(ringkasanGuru(akun.id));
        window.addEventListener("guru-data-changed", muat);
        return () => window.removeEventListener("guru-data-changed", muat);
    }, [akun.id]);

    const namaBersih = String(akun.nama || "").replace(/\.+$/, "");

    return (
        <GuruLayout
            title="Dashboard"
            subtitle={`Halo, ${namaBersih}. Ringkasan siswa bimbingan dan laporan dari mentor.`}
        >
            <section className="rounded-2xl border border-slate-100 bg-white p-4 shadow-xs sm:rounded-3xl sm:p-6">
                <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                    {[
                        [data.siswaAktif, "Siswa aktif (" + data.siswaTotal + " total)", "bg-emerald-100 text-emerald-800"],
                        [data.laporanBaru, "Laporan baru", "bg-sky-100 text-sky-800"],
                        [data.perluData, "Menunggu data mentor", "bg-amber-100 text-amber-800"],
                        [data.menungguAdmin, "Menunggu admin", "bg-violet-100 text-violet-800"],
                    ].map(([angka, label, warna]) => (
                        <div key={label} className={"rounded-xl px-2 py-4 text-center " + warna}>
                            <p className="text-2xl font-bold">{angka}</p>
                            <p className="mt-0.5 text-[11px] font-bold uppercase tracking-wide">{label}</p>
                        </div>
                    ))}
                </div>
            </section>

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-start">
                <section className="bg-white p-4 sm:p-6 rounded-2xl sm:rounded-3xl border border-slate-100 shadow-xs">
                    <div className="mb-3 flex items-center justify-between gap-2">
                        <h2 className="text-sm sm:text-base font-bold text-slate-900">
                            Perlu tindakan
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
                                <li
                                    key={l.id}
                                    className="rounded-2xl bg-slate-50 p-4"
                                >
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                        <p className="text-sm font-bold text-slate-800 break-words min-w-0">
                                            {l.siswa.nama}
                                        </p>
                                        <StatusBadge status={l.jenis} />
                                    </div>
                                    <p className="mt-1 line-clamp-2 text-xs font-medium text-slate-500 leading-relaxed">
                                        {l.uraian}
                                    </p>
                                    <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                                        <p className="text-[11px] font-medium text-slate-400 min-w-0 break-words">
                                            {fmtTanggal(l.tanggal)} &bull; Mentor:{" "}
                                            {l.mentorNama}
                                        </p>
                                        <Link
                                            to={`/guru/laporan?id=${l.id}`}
                                            className="px-3.5 py-1.5 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-bold"
                                        >
                                            Tinjau
                                        </Link>
                                    </div>
                                </li>
                            ))}
                        </ul>
                    )}
                </section>

                <section className="bg-white p-4 sm:p-6 rounded-2xl sm:rounded-3xl border border-slate-100 shadow-xs">
                    <div className="mb-3 flex items-center justify-between gap-2">
                        <h2 className="text-sm sm:text-base font-bold text-slate-900">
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
                                            <p className="truncate text-xs font-medium text-slate-500">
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
                </section>
            </div>
        </GuruLayout>
    );
}
