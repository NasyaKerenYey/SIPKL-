import { useMemo, useState } from "react";
import { Link } from "../../../utils/router";
import { Search } from "lucide-react";
import { getGuruSession } from "../../../utils/guruAuth";
import {
  fmtTanggal,
  getLaporanGuru,
  getSiswaGuru,
} from "../../../utils/guruData";
import {
  Badge,
  btnCls,
  Card,
  EmptyState,
  inputCls,
  StatusBadge,
  Tile,
} from "../../guru/ui";
import GuruLayout from "../../layout/GuruLayout";

function KartuSiswa({ s, jumlahLaporan }) {
  const r = s.absensi.ringkasan;
  return (
    <article className="bg-white p-4 sm:p-6 rounded-2xl sm:rounded-3xl shadow-xs border border-slate-100 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-2 sm:gap-3">
        <div className="min-w-0">
          <h3 className="text-sm font-bold text-slate-800 break-words">
            {s.nama}
          </h3>
          <p className="text-xs font-medium text-slate-500">
            {s.kelas} &bull; NISN {s.nisn}
          </p>
        </div>
        <StatusBadge status={s.status} />
      </div>

      <div className="text-xs font-medium text-slate-500 space-y-0.5">
        <p>
          Periode: {fmtTanggal(s.periode.mulai)} -{" "}
          {fmtTanggal(s.periode.selesai)}
        </p>
        <p className="break-words">Perusahaan: {s.perusahaan.nama}</p>
        <p className="break-words">Mentor: {s.mentor.nama}</p>
      </div>

      <div className="grid grid-cols-4 gap-2 text-center">
        <Tile value={r.hadir} label="Hadir" tone="green" />
        <Tile value={r.sakit} label="Sakit" tone="amber" />
        <Tile value={r.izin} label="Izin" tone="blue" />
        <Tile value={r.alpa} label="Alpa" tone="red" />
      </div>

      {s.perhatian.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {s.perhatian.map((p) => (
            <Badge key={p} tone="amber">
              {p}
            </Badge>
          ))}
        </div>
      )}

      <div className="flex flex-col sm:flex-row sm:flex-wrap gap-2 pt-1">
        <Link
          to={`/guru/siswa/${s.id}`}
          className={btnCls("primary", "h-9 w-full sm:w-auto")}
        >
          Lihat detail
        </Link>
        {jumlahLaporan > 0 && (
          <Link
            to={`/guru/laporan?siswa=${s.id}`}
            className={btnCls("secondary", "h-9 w-full sm:w-auto")}
          >
            Laporan <Badge tone="amber">{jumlahLaporan}</Badge>
          </Link>
        )}
      </div>
    </article>
  );
}

export default function GuruSiswa() {
  const akun = getGuruSession();
  const semua = useMemo(() => getSiswaGuru(akun.id), [akun.id]);
  const laporan = useMemo(() => getLaporanGuru(akun.id), [akun.id]);
  const [cari, setCari] = useState("");

  const q = cari.trim().toLowerCase();
  const tampil = semua.filter(
    (s) =>
      !q ||
      [s.nama, s.nisn, s.kelas, s.perusahaan.nama, s.mentor.nama].some((v) =>
        v.toLowerCase().includes(q),
      ),
  );
  const aktif = tampil.filter((s) => s.status === "Aktif");
  const riwayat = tampil.filter((s) => s.status !== "Aktif");
  const jumlahLaporan = (id) => laporan.filter((l) => l.siswaId === id).length;

  return (
    <GuruLayout
      title="Siswa Bimbingan"
      subtitle="Hanya siswa yang ditetapkan admin sebagai bimbinganmu yang tampil di sini."
    >
      <div className="relative w-full md:max-w-md">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input
          className={`${inputCls} pl-10`}
          placeholder="Cari nama, NISN, kelas, perusahaan..."
          value={cari}
          onChange={(e) => setCari(e.target.value)}
          aria-label="Cari siswa"
        />
      </div>

      {semua.length === 0 ? (
        <Card className="p-4">
          <EmptyState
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
        <>
          <section className="space-y-4">
            <h2 className="text-sm sm:text-base font-bold text-slate-900">
              Siswa aktif ({aktif.length})
            </h2>
            {aktif.length === 0 ? (
              <p className="text-xs font-medium text-slate-500">
                Tidak ada siswa aktif.
              </p>
            ) : (
              <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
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

          <section className="space-y-4">
            <h2 className="text-sm sm:text-base font-bold text-slate-900">
              Riwayat ({riwayat.length})
            </h2>
            {riwayat.length === 0 ? (
              <p className="text-xs font-medium text-slate-500">
                Belum ada riwayat.
              </p>
            ) : (
              <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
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
        </>
      )}
    </GuruLayout>
  );
}
