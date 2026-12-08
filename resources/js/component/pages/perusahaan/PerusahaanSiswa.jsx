import { useState } from "react";
import { Link } from "../../../utils/router";
import { Award, FileText, Lock, MapPin, Users } from "lucide-react";
import PerusahaanLayout from "../../layout/PerusahaanLayout";
import AvatarSiswa from "../../ui/AvatarSiswa";
import {
  Badge,
  btnCls,
  Card,
  EmptyState,
  StatusBadge,
} from "../../guru/ui";
import { formatTanggalPendek } from "../../mentor/ui";
import { getPerusahaanSession } from "../../../utils/perusahaanAuth";
import {
  countJurnalMenunggu,
  getNilai,
  listJurnal,
  listPenempatan,
  usePerusahaanLiveSync,
} from "../../../utils/perusahaanData";

const statusPenempatan = (p) => {
  if (p.status === "Aktif" && !p.terkunci) return "Aktif";
  if (p.status === "Aktif") return "Periode berakhir";
  if (p.status === "Selesai") return "Selesai";
  return p.status || "Aktif";
};

function SiswaCard({ p, defaultPic }) {
  const jurnalSiswa = listJurnal().filter(
    (j) => String(j.penempatanId) === String(p.id)
  );
  const disetujuiJurnal = jurnalSiswa.filter((j) => j.status === "Disetujui").length;
  const pendingJurnal = countJurnalMenunggu(p.id);
  const nilai = getNilai(p.id);
  const sudahDinilai = Boolean(nilai?.dinilaiPada);
  const statusLabel = statusPenempatan(p);

  return (
    <article className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs transition hover:border-slate-300/90 sm:p-5">
      <div className="space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <AvatarSiswa
              nama={p.siswa.nama}
              foto={p.siswa.foto}
              className="h-10 w-10 rounded-full bg-emerald-50 text-xs font-extrabold text-emerald-700"
            />
            <div className="min-w-0">
              <h3 className="truncate text-sm font-bold text-slate-900">
                {p.siswa.nama}
              </h3>
              <p className="truncate text-xs font-medium text-slate-500">
                {p.siswa.kelas} &bull; NISN {p.siswa.nisn}
              </p>
            </div>
          </div>
          <StatusBadge status={statusLabel} />
        </div>

        <div className="space-y-1 rounded-2xl bg-slate-50/80 p-3 text-xs font-medium text-slate-600">
          <p>
            <span className="text-slate-400">Periode:</span>{" "}
            {formatTanggalPendek(p.mulai)} - {formatTanggalPendek(p.selesai)}
          </p>
          <p className="truncate">
            <span className="text-slate-400">Guru pembimbing:</span>{" "}
            {p.guruNama || "-"}
          </p>
          <p className="truncate">
            <span className="text-slate-400">Pembimbing industri:</span>{" "}
            {p.pembimbingNama || defaultPic || "-"}
          </p>
        </div>

        <div className="grid grid-cols-3 gap-2">
          <div className="rounded-2xl border border-emerald-200/60 bg-emerald-50/90 px-2.5 py-2.5 text-center text-emerald-800">
            <p className="text-base font-extrabold leading-tight sm:text-lg">
              {disetujuiJurnal}
            </p>
            <p className="mt-0.5 text-[11px] font-semibold opacity-90">
              Jurnal Disetujui
            </p>
          </div>
          <div className="rounded-2xl border border-amber-200/60 bg-amber-50/90 px-2.5 py-2.5 text-center text-amber-800">
            <p className="text-base font-extrabold leading-tight sm:text-lg">
              {pendingJurnal}
            </p>
            <p className="mt-0.5 text-[11px] font-semibold opacity-90">
              Menunggu Cek
            </p>
          </div>
          <div
            className={`rounded-2xl border px-2.5 py-2.5 text-center ${
              sudahDinilai
                ? "border-sky-200/60 bg-sky-50/90 text-sky-800"
                : "border-slate-200/70 bg-slate-50 text-slate-600"
            }`}
          >
            <p className="text-sm font-extrabold leading-tight sm:text-base">
              {sudahDinilai ? "Sudah" : "Belum"}
            </p>
            <p className="mt-0.5 text-[11px] font-semibold opacity-90">
              Nilai 4 TP
            </p>
          </div>
        </div>
      </div>

      <div className="mt-4 flex flex-col gap-2 border-t border-slate-100 pt-3.5 sm:flex-row sm:flex-wrap sm:items-center">
        <Link
          to={`/perusahaan/nilai?siswa=${p.id}`}
          className={btnCls(
            "secondary",
            "h-9 w-full sm:w-auto inline-flex items-center justify-center gap-1.5"
          )}
        >
          <Award className="h-3.5 w-3.5 text-emerald-700" />
          <span>Penilaian 4 TP</span>
          {!sudahDinilai && !p.terkunci && (
            <Badge tone="amber">Belum dinilai</Badge>
          )}
        </Link>
        <Link
          to={`/perusahaan/jurnal?siswa=${p.id}`}
          className={btnCls(
            "primary",
            "h-9 w-full sm:w-auto inline-flex items-center justify-center gap-1.5"
          )}
        >
          <FileText className="h-3.5 w-3.5" />
          <span>Jurnal</span>
          {pendingJurnal > 0 && (
            <span className="rounded-full bg-amber-300 px-1.5 py-0.5 text-[10px] font-bold text-slate-900">
              {pendingJurnal} menunggu
            </span>
          )}
        </Link>
        {p.terkunci && (
          <span className="flex items-center justify-center gap-1 pt-1 text-[11px] font-medium text-slate-400 sm:ml-auto sm:justify-start sm:pt-0">
            <Lock className="h-3 w-3" /> Data terkunci
          </span>
        )}
      </div>
    </article>
  );
}

export default function PerusahaanSiswa() {
  const akun = getPerusahaanSession();
  usePerusahaanLiveSync(akun?.id);
  const [cari, setCari] = useState("");

  const semua = listPenempatan();
  const q = cari.trim().toLowerCase();
  const daftar = semua.filter(
    (p) =>
      !q ||
      [p.siswa?.nama, p.siswa?.nisn, p.siswa?.kelas, p.guruNama]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q))
  );
  const aktif = daftar.filter((p) => !p.terkunci);
  const riwayat = daftar.filter((p) => p.terkunci);

  return (
    <PerusahaanLayout
      title="Siswa PKL"
      subtitle="Daftar peserta PKL yang ditempatkan di perusahaan beserta progres jurnal dan penilaian industri."
      searchValue={cari}
      onSearchChange={setCari}
    >
      <div className="space-y-5">
        <div className="flex items-start gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs sm:p-5">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
            <MapPin className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <h2 className="text-sm font-bold text-slate-900 break-words">
              {akun?.nama || "Perusahaan Mitra"}
            </h2>
            <p className="mt-0.5 text-xs font-medium text-slate-500 break-words">
              {akun?.alamat || "-"}
            </p>
          </div>
        </div>

        <section className="space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-sm font-bold text-slate-900 sm:text-base">
              Siswa aktif ({aktif.length})
            </h2>
          </div>

          {semua.length === 0 ? (
            <Card className="p-4">
              <EmptyState
                icon={Users}
                title="Belum ada siswa aktif"
                desc="Siswa muncul otomatis setelah admin sekolah menempatkannya di perusahaan Anda."
              />
            </Card>
          ) : aktif.length === 0 ? (
            <Card className="p-4">
              <EmptyState
                title="Siswa tidak ditemukan"
                desc="Tidak ada siswa aktif yang cocok dengan kata kunci pencarian."
              />
            </Card>
          ) : (
            <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
              {aktif.map((p) => (
                <SiswaCard
                  key={p.id}
                  p={p}
                  defaultPic={akun?.pic_nama || akun?.nama}
                />
              ))}
            </div>
          )}
        </section>

        {riwayat.length > 0 && (
          <section className="space-y-3.5">
            <h2 className="text-sm font-bold text-slate-900 sm:text-base">
              Riwayat ({riwayat.length})
            </h2>
            <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
              {riwayat.map((p) => (
                <SiswaCard
                  key={p.id}
                  p={p}
                  defaultPic={akun?.pic_nama || akun?.nama}
                />
              ))}
            </div>
          </section>
        )}
      </div>
    </PerusahaanLayout>
  );
}
