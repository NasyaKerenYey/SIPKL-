import { useEffect, useMemo, useState } from "react";
import { ChevronRight, Search, Users } from "lucide-react";
import { getGuruSession } from "../../../utils/guruAuth";
import {
  fmtTanggal,
  getLaporanGuru,
  getSiswaGuru,
} from "../../../utils/guruData";
import { Link } from "../../../utils/router";
import {
  Badge,
  btnCls,
  Card,
  EmptyState,
  inputCls,
  StatusBadge,
} from "../../guru/ui";
import GuruLayout from "../../layout/GuruLayout";

const ABSEN_STYLE = {
  green: "bg-emerald-50/90 text-emerald-700 border-emerald-200/60",
  amber: "bg-amber-50/90 text-amber-700 border-amber-200/60",
  blue: "bg-sky-50/90 text-sky-700 border-sky-200/60",
  red: "bg-rose-50/90 text-rose-600 border-rose-200/60",
};

function KotakAbsen({ value, label, tone }) {
  return (
    <div
      className={`rounded-2xl border px-2 py-2.5 text-center transition ${
        ABSEN_STYLE[tone] || "bg-slate-50 text-slate-700 border-slate-200/60"
      }`}
    >
      <p className="text-base font-extrabold leading-tight sm:text-lg">
        {value}
      </p>
      <p className="mt-0.5 text-[11px] font-semibold opacity-90">{label}</p>
    </div>
  );
}

const inisial = (nama) =>
  String(nama || "")
    .split(" ")
    .filter((k) => k && !/\.$|^(Ibu|Bpk)$/.test(k))
    .slice(0, 2)
    .map((k) => k[0])
    .join("")
    .toUpperCase();

function KartuSiswa({ s, jumlahLaporan }) {
  const r = s.absensi?.ringkasan || { hadir: 0, sakit: 0, izin: 0, alpa: 0 };

  return (
    <article className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs transition hover:border-slate-300/90 sm:p-5">
      <div className="space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-xs font-extrabold text-emerald-700">
              {inisial(s.nama)}
            </span>
            <div className="min-w-0">
              <h3 className="truncate text-sm font-bold text-slate-900">
                {s.nama}
              </h3>
              <p className="truncate text-xs font-medium text-slate-500">
                {s.kelas} &bull; NISN {s.nisn}
              </p>
            </div>
          </div>
          <StatusBadge status={s.status} />
        </div>

        <div className="space-y-1 rounded-2xl bg-slate-50/80 p-3 text-xs font-medium text-slate-600">
          <p>
            <span className="text-slate-400">Periode:</span>{" "}
            {fmtTanggal(s.periode?.mulai)} - {fmtTanggal(s.periode?.selesai)}
          </p>
          <p className="truncate">
            <span className="text-slate-400">Perusahaan:</span>{" "}
            {s.perusahaan?.nama || "-"}
          </p>
          <p className="truncate">
            <span className="text-slate-400">Mentor:</span>{" "}
            {s.mentor?.nama || "-"}
          </p>
        </div>

        <div className="grid grid-cols-4 gap-2">
          <KotakAbsen value={r.hadir} label="Hadir" tone="green" />
          <KotakAbsen value={r.sakit} label="Sakit" tone="amber" />
          <KotakAbsen value={r.izin} label="Izin" tone="blue" />
          <KotakAbsen value={r.alpa} label="Alpa" tone="red" />
        </div>

        {Array.isArray(s.perhatian) && s.perhatian.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {s.perhatian.map((p) => {
              const isAlpa = String(p).toLowerCase().includes("alpa");
              return (
                <Badge key={String(p)} tone={isAlpa ? "rose" : "amber"}>
                  {p}
                </Badge>
              );
            })}
          </div>
        )}
      </div>

      <div className="mt-4 flex flex-col gap-2 border-t border-slate-100 pt-3.5 sm:flex-row sm:items-center sm:justify-between">
        <Link
          to={`/guru/siswa/${s.id}`}
          className={btnCls(
            "primary",
            "h-9 w-full sm:w-auto inline-flex items-center gap-1.5",
          )}
        >
          <span>Lihat detail</span>
          <ChevronRight className="h-3.5 w-3.5" />
        </Link>

        {jumlahLaporan > 0 && (
          <Link
            to={`/guru/laporan?siswa=${s.id}`}
            className={btnCls(
              "secondary",
              "h-9 w-full sm:w-auto inline-flex items-center justify-center gap-1.5",
            )}
          >
            <span>Laporan</span>
            <Badge tone="amber">{jumlahLaporan}</Badge>
          </Link>
        )}
      </div>
    </article>
  );
}

export default function GuruSiswa() {
  const akun = getGuruSession();
  const [, setDataTick] = useState(0);
  useEffect(() => {
    const bump = () => setDataTick((t) => t + 1);
    window.addEventListener("guru-data-changed", bump);
    return () => window.removeEventListener("guru-data-changed", bump);
  }, []);
  const semua = useMemo(() => getSiswaGuru(akun.id), [akun.id]);
  const laporan = useMemo(() => getLaporanGuru(akun.id), [akun.id]);
  const [cari, setCari] = useState("");
  const [tabStatus, setTabStatus] = useState("semua");

  const q = cari.trim().toLowerCase();
  const tampil = semua.filter(
    (s) =>
      !q ||
      [s.nama, s.nisn, s.kelas, s.perusahaan?.nama, s.mentor?.nama]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q)),
  );
  const aktif = tampil.filter((s) => s.status === "Aktif");
  const riwayat = tampil.filter((s) => s.status !== "Aktif");
  const jumlahLaporan = (id) => laporan.filter((l) => l.siswaId === id).length;

  return (
    <GuruLayout
      title="Siswa Bimbingan"
      subtitle="Hanya siswa yang ditetapkan admin sebagai bimbinganmu yang tampil di sini."
    >
      <div className="space-y-5">
        <div className="flex flex-col gap-3 rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-2xs sm:flex-row sm:items-center sm:justify-between sm:p-4">
          <div className="relative w-full sm:max-w-md">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              className={`${inputCls} pl-10`}
              placeholder="Cari nama, NISN, kelas, perusahaan..."
              value={cari}
              onChange={(e) => setCari(e.target.value)}
              aria-label="Cari siswa"
            />
          </div>

          <div className="flex items-center gap-1.5 self-start rounded-xl bg-slate-100 p-1 sm:self-auto">
            {[
              ["semua", `Semua (${tampil.length})`],
              ["aktif", `Aktif (${aktif.length})`],
              ["riwayat", `Riwayat (${riwayat.length})`],
            ].map(([k, lbl]) => (
              <button
                key={k}
                type="button"
                onClick={() => setTabStatus(k)}
                className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  tabStatus === k
                    ? "bg-white text-slate-900 shadow-2xs"
                    : "text-slate-500 hover:text-slate-700"
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>
        </div>

        {semua.length === 0 ? (
          <Card className="p-4">
            <EmptyState
              icon={Users}
              title="Belum ada siswa bimbingan"
              desc="Admin belum menetapkan siswa untuk Anda."
            />
          </Card>
        ) : tampil.length === 0 ? (
          <Card className="p-4">
            <EmptyState
              title="Siswa tidak ditemukan"
              desc="Ubah kata kunci pencarian."
            />
          </Card>
        ) : (
          <div className="space-y-6">
            {(tabStatus === "semua" || tabStatus === "aktif") && (
              <section className="space-y-3.5">
                <h2 className="text-sm font-bold text-slate-900 sm:text-base">
                  Siswa aktif ({aktif.length})
                </h2>
                {aktif.length === 0 ? (
                  <p className="text-xs font-medium text-slate-500">
                    Tidak ada siswa aktif.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
                    {aktif.map((s) => (
                      <KartuSiswa
                        key={s.id}
                        s={s}
                        jumlahLaporan={jumlahLaporan(s.id)}
                      />
                    ))}
                  </div>
                )}
              </section>
            )}

            {(tabStatus === "semua" || tabStatus === "riwayat") && (
              <section className="space-y-3.5">
                <h2 className="text-sm font-bold text-slate-900 sm:text-base">
                  Riwayat ({riwayat.length})
                </h2>
                {riwayat.length === 0 ? (
                  <p className="text-xs font-medium text-slate-500">
                    Belum ada riwayat.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
                    {riwayat.map((s) => (
                      <KartuSiswa
                        key={s.id}
                        s={s}
                        jumlahLaporan={jumlahLaporan(s.id)}
                      />
                    ))}
                  </div>
                )}
              </section>
            )}
          </div>
        )}
      </div>
    </GuruLayout>
  );
}
