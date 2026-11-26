import { useMemo, useState } from "react";
import { Link } from '../../../utils/router';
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
    <Card className="p-6">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="truncate text-lg font-bold text-slate-900">
            {s.nama}
          </h3>
          <p className="text-xs font-medium text-slate-500">
            {s.kelas} • NISN {s.nisn}
          </p>
        </div>
        <StatusBadge status={s.status} />
      </div>

      <div className="mt-4 space-y-0.5 text-xs font-semibold text-slate-500">
        <p>
          Periode: {fmtTanggal(s.periode.mulai)} -{" "}
          {fmtTanggal(s.periode.selesai)}
        </p>
        <p>Perusahaan: {s.perusahaan.nama}</p>
        <p>Mentor: {s.mentor.nama}</p>
      </div>

      <div className="mt-4 grid grid-cols-4 gap-2">
        <Tile value={r.hadir} label="Hadir" tone="green" />
        <Tile value={r.sakit} label="Sakit" tone="amber" />
        <Tile value={r.izin} label="Izin" tone="blue" />
        <Tile value={r.alpa} label="Alpa" tone="red" />
      </div>

      {s.perhatian.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {s.perhatian.map((p) => (
            <Badge key={p} tone="amber">
              {p}
            </Badge>
          ))}
        </div>
      )}

      <div className="mt-4 flex flex-wrap gap-2">
        <Link to={`/guru/siswa/${s.id}`} className={btnCls("primary")}>
          Lihat detail
        </Link>
        {jumlahLaporan > 0 && (
          <Link
            to={`/guru/laporan?siswa=${s.id}`}
            className={btnCls("secondary")}
          >
            Laporan <Badge tone="amber">{jumlahLaporan}</Badge>
          </Link>
        )}
      </div>
    </Card>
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
      <input
        className={`${inputCls} mb-6 sm:max-w-sm`}
        placeholder="Cari nama, NISN, kelas, perusahaan…"
        value={cari}
        onChange={(e) => setCari(e.target.value)}
        aria-label="Cari siswa"
      />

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
          <h2 className="mb-3 text-sm sm:text-base font-bold text-slate-900">
            Siswa aktif ({aktif.length})
          </h2>
          {aktif.length === 0 ? (
            <p className="mb-6 text-xs font-semibold text-slate-500">
              Tidak ada siswa aktif.
            </p>
          ) : (
            <div className="mb-8 grid gap-5 lg:grid-cols-2">
              {aktif.map((s) => (
                <KartuSiswa
                  key={s.id}
                  s={s}
                  jumlahLaporan={jumlahLaporan(s.id)}
                />
              ))}
            </div>
          )}

          <h2 className="mb-3 text-sm sm:text-base font-bold text-slate-900">
            Riwayat ({riwayat.length})
          </h2>
          {riwayat.length === 0 ? (
            <p className="text-xs font-semibold text-slate-500">
              Belum ada riwayat.
            </p>
          ) : (
            <div className="grid gap-5 lg:grid-cols-2">
              {riwayat.map((s) => (
                <KartuSiswa
                  key={s.id}
                  s={s}
                  jumlahLaporan={jumlahLaporan(s.id)}
                />
              ))}
            </div>
          )}
        </>
      )}
    </GuruLayout>
  );
}
