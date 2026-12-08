import { useState } from "react";
import {
  ArrowLeft,
  BarChart3,
  Building2,
  CalendarRange,
  CheckCircle2,
  ChevronRight,
  Clock,
  Eye,
  FileText,
  Flag,
  MapPin,
  UserCheck,
  X,
} from "lucide-react";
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

const TABS = [
  { key: "absensi", label: "Absensi" },
  { key: "jurnal", label: "Catatan Jurnal" },
  { key: "laporan", label: "Laporan Mentor" },
];

const inisial = (nama) =>
  String(nama || "")
    .split(/\s+/)
    .filter((k) => k && !/\.$|^(Ibu|Bpk|Bapak)$/i.test(k))
    .slice(0, 2)
    .map((k) => k[0])
    .join("")
    .toUpperCase() || "S";

const teksAman = (val, fallback = "-") => {
  if (val == null) return fallback;
  if (typeof val === "string" || typeof val === "number") return String(val) || fallback;
  if (typeof val === "object") {
    return String(val.nama ?? val.name ?? val.label ?? fallback);
  }
  return fallback;
};

export default function GuruSiswaDetail() {
  const { id } = useParams();
  const akun = getGuruSession();
  const siswa = akun?.id ? getSiswaById(akun.id, id) : null;
  const [tab, setTab] = useState("absensi");
  const [buktiModal, setBuktiModal] = useState(null);

  if (!siswa) {
    return (
      <GuruLayout
        title="Detail Siswa"
        subtitle="Informasi kehadiran, jurnal, dan laporan siswa bimbingan"
      >
        <div className="rounded-2xl border border-gray-200/80 bg-white px-6 py-12 text-center border-t-[3px] border-t-[#0D3B22] border-l-[4px] border-l-[#0D3B22]">
          <p className="text-sm font-bold text-[#111827]">
            Siswa ini tidak ditemukan di daftar bimbingan Anda
          </p>
          <p className="mt-1 text-xs text-gray-500">
            Pastikan siswa tersebut telah ditetapkan oleh Admin sekolah.
          </p>
          <Link
            to="/guru/siswa"
            className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[#1B5E3A] px-4 py-2 text-xs font-bold text-white shadow-2xs hover:bg-[#154A2E]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Kembali ke Siswa Bimbingan</span>
          </Link>
        </div>
      </GuruLayout>
    );
  }

  const absensi = siswa.absensi || { ringkasan: {}, riwayat: [] };
  const jurnal = siswa.jurnal || { disetujui: 0, menunggu: 0, terbaru: [] };
  const r = {
    hadir: Number(absensi.ringkasan?.hadir ?? 0),
    terlambat: Number(absensi.ringkasan?.terlambat ?? 0),
    sakit: Number(absensi.ringkasan?.sakit ?? 0),
    izin: Number(absensi.ringkasan?.izin ?? 0),
    alpa: Number(absensi.ringkasan?.alpa ?? 0),
  };

  const laporan = (akun?.id ? getLaporanGuru(akun.id) : []).filter(
    (l) => String(l.siswaId) === String(siswa.id)
  );

  const statusPill = (status) => {
    const s = String(status || "").toLowerCase();
    if (s === "aktif" || s === "hadir" || s === "disetujui" || s === "selesai") {
      return "bg-[#1B5E3A]/10 text-[#1B5E3A]";
    }
    if (s.includes("terlambat") || s.includes("menunggu") || s.includes("revisi") || s.includes("baru")) {
      return "bg-[#F5E000]/35 text-[#111827]";
    }
    if (s === "alpa" || s.includes("penghentian") || s.includes("masalah")) {
      return "bg-rose-50 text-rose-700";
    }
    return "bg-gray-100 text-gray-600";
  };

  return (
    <GuruLayout
      title="Detail Siswa"
      subtitle="Pantau kehadiran, jurnal harian, dan laporan siswa bimbingan"
    >
      <div className="space-y-5">
        <div>
          <Link
            to="/guru/siswa"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-500 transition hover:text-[#111827]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Kembali ke Siswa Bimbingan</span>
          </Link>
        </div>

        <div className="grid items-start gap-5 xl:grid-cols-[320px_1fr]">
          {/* KOLOM KIRI: PROFIL SISWA */}
          <aside className="rounded-2xl border border-gray-200/80 bg-white p-5 sm:p-6 border-t-[3px] border-t-[#0D3B22] border-l-[4px] border-l-[#0D3B22]">
            <div className="flex flex-col items-center text-center">
              <AvatarSiswa
                nama={siswa.nama}
                foto={siswa.foto}
                inisial={inisial(siswa.nama)}
                className="h-14 w-14 rounded-2xl bg-[#0D3B22]/10 text-base font-extrabold text-[#0D3B22]"
              />

              <h2 className="mt-3 text-base font-extrabold tracking-tight text-[#111827]">
                {siswa.nama}
              </h2>
              <p className="mt-0.5 text-xs font-medium text-gray-500">
                NISN {siswa.nisn || "-"} &bull; {siswa.kelas || "-"}
              </p>

              <div className="mt-2.5">
                <span
                  className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-bold ${statusPill(
                    siswa.status || "Aktif"
                  )}`}
                >
                  {siswa.status || "Aktif"}
                </span>
              </div>

              <Link
                to="/guru/nilai"
                className="mt-4 flex h-10 xl:h-9 w-full items-center justify-center gap-1.5 rounded-xl bg-[#1B5E3A] px-4 text-xs font-bold text-white shadow-2xs transition hover:bg-[#154A2E]"
              >
                <BarChart3 className="h-3.5 w-3.5" />
                <span>Kelola Nilai (4 TP)</span>
              </Link>
            </div>

            <dl className="mt-5 space-y-3.5 border-t border-gray-100 pt-4 text-xs">
              <div className="flex items-start gap-2.5">
                <Building2 className="mt-0.5 h-4 w-4 shrink-0 text-gray-400" />
                <div className="min-w-0">
                  <dt className="text-[11px] font-medium text-gray-400">
                    Perusahaan (IDUKA)
                  </dt>
                  <dd className="mt-0.5 font-bold text-[#111827]">
                    {teksAman(siswa.perusahaan)}
                  </dd>
                  {siswa.perusahaan?.alamat && (
                    <dd className="mt-0.5 text-[11px] leading-relaxed text-gray-500">
                      {siswa.perusahaan.alamat}
                    </dd>
                  )}
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <UserCheck className="mt-0.5 h-4 w-4 shrink-0 text-gray-400" />
                <div className="min-w-0">
                  <dt className="text-[11px] font-medium text-gray-400">
                    Pembimbing Industri (Mentor)
                  </dt>
                  <dd className="mt-0.5 font-bold text-[#111827]">
                    {teksAman(siswa.mentor)}
                  </dd>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <CalendarRange className="mt-0.5 h-4 w-4 shrink-0 text-gray-400" />
                <div className="min-w-0">
                  <dt className="text-[11px] font-medium text-gray-400">
                    Periode PKL
                  </dt>
                  <dd className="mt-0.5 font-bold text-[#111827]">
                    {siswa.periode?.mulai
                      ? `${fmtTanggal(siswa.periode.mulai)} – ${fmtTanggal(
                          siswa.periode.selesai
                        )}`
                      : "-"}
                  </dd>
                </div>
              </div>
            </dl>
          </aside>

          {/* KOLOM KANAN: TAB ABSENSI, JURNAL, & LAPORAN */}
          <section className="rounded-2xl border border-gray-200/80 bg-white border-t-[3px] border-t-[#0D3B22] border-l-[4px] border-l-[#0D3B22]">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 p-4 sm:px-6">
              <div className="inline-flex rounded-xl bg-[#F6F7F5] p-1">
                {TABS.map((item) => {
                  const active = tab === item.key;
                  const count =
                    item.key === "laporan" && laporan.length > 0
                      ? laporan.length
                      : null;

                  return (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => setTab(item.key)}
                      className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                        active
                          ? "bg-white text-[#111827] shadow-2xs"
                          : "text-gray-500 hover:text-gray-800"
                      }`}
                    >
                      <span>{item.label}</span>
                      {count !== null && (
                        <span className="rounded-full bg-[#F5E000] px-1.5 py-0.2 text-[10px] font-extrabold text-[#111827]">
                          {count}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="p-4 sm:p-6">
              {/* TAB 1: ABSENSI */}
              {tab === "absensi" && (
                <div className="space-y-5">
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
                    <div className="rounded-xl border border-gray-100 bg-[#F6F7F5]/60 p-3.5">
                      <p className="text-[11px] font-medium text-gray-500">Hadir</p>
                      <p className="mt-1 text-xl font-extrabold text-[#1B5E3A]">
                        {r.hadir}
                      </p>
                    </div>
                    <div className="rounded-xl border border-gray-100 bg-[#F6F7F5]/60 p-3.5">
                      <p className="text-[11px] font-medium text-gray-500">Terlambat</p>
                      <p className="mt-1 text-xl font-extrabold text-amber-600">
                        {r.terlambat}
                      </p>
                    </div>
                    <div className="rounded-xl border border-gray-100 bg-[#F6F7F5]/60 p-3.5">
                      <p className="text-[11px] font-medium text-gray-500">Sakit</p>
                      <p className="mt-1 text-xl font-extrabold text-[#111827]">
                        {r.sakit}
                      </p>
                    </div>
                    <div className="rounded-xl border border-gray-100 bg-[#F6F7F5]/60 p-3.5">
                      <p className="text-[11px] font-medium text-gray-500">Izin</p>
                      <p className="mt-1 text-xl font-extrabold text-[#111827]">
                        {r.izin}
                      </p>
                    </div>
                    <div className="col-span-2 sm:col-span-1 rounded-xl border border-gray-100 bg-[#F6F7F5]/60 p-3.5">
                      <p className="text-[11px] font-medium text-gray-500">Alpa</p>
                      <p className="mt-1 text-xl font-extrabold text-rose-600">
                        {r.alpa}
                      </p>
                    </div>
                  </div>

                  {!Array.isArray(absensi.riwayat) || absensi.riwayat.length === 0 ? (
                    <div className="rounded-xl border border-gray-100 bg-[#F6F7F5]/60 px-4 py-10 text-center">
                      <p className="text-xs font-bold text-[#111827]">
                        Belum ada riwayat absensi
                      </p>
                      <p className="mt-1 text-[11px] text-gray-500">
                        Catatan kehadiran harian siswa akan tampil di sini.
                      </p>
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full border-collapse text-left">
                        <thead>
                          <tr className="border-b border-gray-100 text-[11px] font-bold uppercase tracking-wider text-gray-400">
                            <th className="py-2.5 pr-3">Tanggal</th>
                            <th className="px-3 py-2.5">Jam Masuk &amp; Pulang</th>
                            <th className="px-3 py-2.5">Status</th>
                            <th className="py-2.5 pl-3 text-right">Bukti</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100 text-xs">
                          {absensi.riwayat.map((a) => (
                            <tr
                              key={a.id || a.tanggal}
                              className="transition hover:bg-[#F6F7F5]/60"
                            >
                              <td className="py-3 pr-3 font-bold text-[#111827]">
                                {fmtTanggal(a.tanggal)}
                              </td>
                              <td className="px-3 py-3 text-gray-600">
                                Masuk <span className="font-semibold text-[#111827]">{a.masuk || "-"}</span> &bull; Pulang{" "}
                                <span className="font-semibold text-[#111827]">{a.pulang || "-"}</span>
                              </td>
                              <td className="px-3 py-3">
                                <span
                                  className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-bold ${statusPill(
                                    a.status
                                  )}`}
                                >
                                  {a.status}
                                </span>
                              </td>
                              <td className="py-3 pl-3 text-right">
                                {a.photo || a.checkOutPhoto ? (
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
                                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-2.5 py-1 text-[11px] font-bold text-[#1B5E3A] transition hover:border-[#1B5E3A]"
                                  >
                                    <Eye className="h-3.5 w-3.5" />
                                    <span>Lihat Bukti</span>
                                  </button>
                                ) : (
                                  <span className="text-[11px] text-gray-400">-</span>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}

              {/* TAB 2: JURNAL */}
              {tab === "jurnal" && (
                <div className="space-y-5">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="rounded-xl border border-gray-100 bg-[#F6F7F5]/60 p-3.5">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-medium text-gray-500">
                          Disetujui Mentor
                        </span>
                        <CheckCircle2 className="h-4 w-4 text-[#1B5E3A]" />
                      </div>
                      <p className="mt-1.5 text-2xl font-extrabold text-[#111827]">
                        {jurnal.disetujui ?? 0}
                      </p>
                    </div>
                    <div className="rounded-xl border border-gray-100 bg-[#F6F7F5]/60 p-3.5">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-medium text-gray-500">
                          Menunggu Verifikasi
                        </span>
                        <Clock className="h-4 w-4 text-amber-600" />
                      </div>
                      <p className="mt-1.5 text-2xl font-extrabold text-[#111827]">
                        {jurnal.menunggu ?? 0}
                      </p>
                    </div>
                  </div>

                  {!Array.isArray(jurnal.terbaru) || jurnal.terbaru.length === 0 ? (
                    <div className="rounded-xl border border-gray-100 bg-[#F6F7F5]/60 px-4 py-10 text-center">
                      <p className="text-xs font-bold text-[#111827]">
                        Belum ada catatan jurnal
                      </p>
                      <p className="mt-1 text-[11px] text-gray-500">
                        Jurnal harian yang ditulis siswa akan muncul di sini.
                      </p>
                    </div>
                  ) : (
                    <div className="divide-y divide-gray-100 border-t border-gray-100">
                      {jurnal.terbaru.map((j, idx) => (
                        <div key={`${j.tanggal}-${idx}`} className="py-3.5">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#111827]">
                              <FileText className="h-3.5 w-3.5 text-[#1B5E3A]" />
                              <span>{fmtTanggal(j.tanggal)}</span>
                            </span>
                            <span
                              className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-bold ${statusPill(
                                j.status
                              )}`}
                            >
                              {j.status}
                            </span>
                          </div>
                          <p className="mt-1.5 text-xs leading-relaxed text-gray-600 break-words">
                            {j.kegiatan}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* TAB 3: LAPORAN MENTOR */}
              {tab === "laporan" &&
                (laporan.length === 0 ? (
                  <div className="rounded-xl border border-gray-100 bg-[#F6F7F5]/60 px-4 py-10 text-center">
                    <p className="text-xs font-bold text-[#111827]">
                      Tidak ada laporan kendala
                    </p>
                    <p className="mt-1 text-[11px] text-gray-500">
                      Mentor belum melaporkan kendala apa pun untuk siswa ini.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {laporan.map((l) => (
                      <Link
                        key={l.id}
                        to={`/guru/laporan?id=${l.id}`}
                        className="flex items-center justify-between gap-3 rounded-xl border border-gray-100 bg-[#F6F7F5]/60 p-3.5 transition hover:border-[#1B5E3A]/30 hover:bg-white"
                      >
                        <div className="min-w-0 space-y-1.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${statusPill(
                                l.jenis
                              )}`}
                            >
                              <Flag className="h-3 w-3" />
                              <span>{l.jenis}</span>
                            </span>
                            <span
                              className={`inline-flex rounded-full px-2.5 py-0.5 text-[10px] font-bold ${statusPill(
                                l.status
                              )}`}
                            >
                              {l.status}
                            </span>
                            <span className="text-[11px] text-gray-400">
                              {fmtTanggal(l.tanggal)}
                            </span>
                          </div>
                          <p className="line-clamp-2 text-xs text-gray-600">
                            {l.uraian}
                          </p>
                        </div>
                        <ChevronRight className="h-4 w-4 shrink-0 text-gray-400" />
                      </Link>
                    ))}
                  </div>
                ))}
            </div>
          </section>
        </div>
      </div>

      {/* MODAL BUKTI KEHADIRAN */}
      {buktiModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => setBuktiModal(null)}
        >
          <div
            className="w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-2xl border border-gray-200 bg-white p-5 shadow-xl space-y-4 border-t-[3px] border-t-[#0D3B22] border-l-[4px] border-l-[#0D3B22]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-2 border-b border-gray-100 pb-3">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#1B5E3A]">
                  Bukti Kehadiran PKL
                </p>
                <h3 className="mt-0.5 text-base font-extrabold text-[#111827]">
                  {buktiModal.tanggal}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setBuktiModal(null)}
                className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-700 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div
              className={
                buktiModal.checkOutPhoto
                  ? "grid grid-cols-1 gap-3 sm:grid-cols-2"
                  : ""
              }
            >
              {buktiModal.photo && (
                <div className="space-y-1.5">
                  <p className="text-xs font-bold text-gray-700">Foto Masuk</p>
                  <AuthImage
                    src={buktiModal.photo}
                    alt="Bukti masuk"
                    className="max-h-64 w-full rounded-xl border border-gray-200 object-cover"
                  />
                  {buktiModal.checkInGps && (
                    <p className="inline-flex items-center gap-1 text-[11px] text-gray-500">
                      <MapPin className="h-3 w-3 text-[#1B5E3A]" />
                      <span>{buktiModal.checkInGps}</span>
                    </p>
                  )}
                </div>
              )}
              {buktiModal.checkOutPhoto && (
                <div className="space-y-1.5">
                  <p className="text-xs font-bold text-gray-700">Foto Pulang</p>
                  <AuthImage
                    src={buktiModal.checkOutPhoto}
                    alt="Bukti pulang"
                    className="max-h-64 w-full rounded-xl border border-gray-200 object-cover"
                  />
                  {buktiModal.checkOutGps && (
                    <p className="inline-flex items-center gap-1 text-[11px] text-gray-500">
                      <MapPin className="h-3 w-3 text-[#1B5E3A]" />
                      <span>{buktiModal.checkOutGps}</span>
                    </p>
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
