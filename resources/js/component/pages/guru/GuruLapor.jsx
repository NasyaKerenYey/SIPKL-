import { useCallback, useEffect, useState } from "react";
import {
  ArrowRight,
  Building2,
  Check,
  CheckCircle2,
  Clock,
  Eye,
  FileCheck2,
  Inbox,
  Info,
  Search,
  Send,
  User,
  UserX,
  X,
} from "lucide-react";
import GuruLayout from "../../layout/GuruLayout";
import AvatarSiswa from "../../ui/AvatarSiswa";
import useToast from "../../../hooks/useToast";
import { Link, useSearchParams } from "../../../utils/router";
import { getGuruSession } from "../../../utils/guruAuth";
import {
  catatHubungiSiswa,
  fmtWaktu,
  getLaporanGuru,
  REKOMENDASI,
  STATUS_KEPUTUSAN,
  syncGuruFromApi,
  teruskanKeAdmin,
} from "../../../utils/guruData";

const TABS = [
  { key: "Semua", label: "Semua", cocok: () => true },
  {
    key: "Baru",
    label: "Perlu Konfirmasi",
    cocok: (l) => l.status === "Baru" || l.status === "Perlu data tambahan",
  },
  {
    key: "Menunggu admin",
    label: "Menunggu Admin",
    cocok: (l) => l.status === "Menunggu admin",
  },
  {
    key: "Sudah diputuskan",
    label: "Selesai",
    cocok: (l) => STATUS_KEPUTUSAN.includes(l.status),
  },
];

const SUMBER = {
  laporan: "Pengajuan pemberhentian mentor",
  hubungi_siswa: "Konfirmasi siswa oleh guru",
  minta_data: "Klarifikasi mentor",
  data_tambahan: "Keterangan tambahan mentor",
  rekomendasi: "Diteruskan ke admin",
};

const statusPillCls = (status) => {
  if (STATUS_KEPUTUSAN.includes(status) || status === "Disetujui admin") {
    return "bg-[#1B5E3A]/12 text-[#1B5E3A]";
  }
  if (status === "Ditolak admin") {
    return "bg-rose-50 text-rose-700";
  }
  if (status === "Menunggu admin") {
    return "bg-[#F5E000]/35 text-[#111827]";
  }
  return "bg-[#F5E000]/45 text-[#111827]";
};

function IsiDetail({ terpilih, onBukaKonfirmasi }) {
  if (!terpilih) return null;

  const butuhTindakLanjut =
    terpilih.status === "Baru" || terpilih.status === "Perlu data tambahan";

  return (
    <div className="space-y-5">
      {/* Kartu Identitas Siswa */}
      <div className="overflow-hidden rounded-2xl border border-gray-200/80 bg-[#F6F7F5]/70">
        <div className="p-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <AvatarSiswa
                nama={terpilih.siswa.nama}
                foto={terpilih.siswa.foto}
                className="h-10 w-10 shrink-0 rounded-full bg-[#1B5E3A]/10 text-xs font-extrabold text-[#1B5E3A]"
              />
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="truncate text-sm font-bold text-[#111827]">
                    {terpilih.siswa.nama}
                  </h2>
                  <span className="rounded-full bg-rose-50 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-rose-700">
                    Pengajuan Pemberhentian
                  </span>
                </div>
                <p className="mt-0.5 truncate text-xs text-gray-500">
                  {terpilih.siswa.kelas} &bull; {terpilih.siswa.perusahaan.nama}
                </p>
              </div>
            </div>

            <span
              className={`shrink-0 rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-wider ${statusPillCls(
                terpilih.status
              )}`}
            >
              {terpilih.status}
            </span>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-gray-500">
            <span className="inline-flex items-center gap-1.5">
              <User className="h-3.5 w-3.5 text-gray-400" />
              Mentor IDUKA:{" "}
              <strong className="font-semibold text-[#111827]">
                {terpilih.mentorNama}
              </strong>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 text-gray-400" />
              {fmtWaktu(terpilih.tanggal)}
            </span>
          </div>
        </div>

        <Link
          to={`/guru/siswa/${terpilih.siswa.id}`}
          className="flex items-center justify-between border-t border-gray-200/80 bg-white px-4 py-2.5 text-xs font-semibold text-[#1B5E3A] transition hover:bg-[#1B5E3A]/[0.04]"
        >
          <span>Lihat rekap absensi, jurnal, &amp; nilai siswa</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      {/* Alasan & Uraian Pemberhentian */}
      <div>
        <h3 className="text-[11px] font-bold uppercase tracking-wider text-gray-400">
          Alasan &amp; Uraian Pemberhentian dari Mentor
        </h3>
        <div className="mt-2 rounded-2xl border border-gray-200/80 bg-[#F6F7F5]/60 p-4">
          <p className="whitespace-pre-line text-xs leading-relaxed text-gray-700">
            {terpilih.uraian}
          </p>
        </div>
      </div>

      {terpilih.rekomendasi && (
        <div className="rounded-2xl border border-[#1B5E3A]/20 bg-[#1B5E3A]/[0.06] p-4 text-xs">
          <p className="flex items-center gap-1.5 font-bold text-[#1B5E3A]">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>
              Rekomendasi Guru:{" "}
              {
                REKOMENDASI.find((r) => r.value === terpilih.rekomendasi.jenis)
                  ?.label
              }
            </span>
          </p>
          <p className="mt-1 leading-relaxed text-gray-700">
            {terpilih.rekomendasi.catatan}
          </p>
        </div>
      )}

      {/* Riwayat Tindak Lanjut */}
      <div>
        <h3 className="text-[11px] font-bold uppercase tracking-wider text-gray-400">
          Riwayat Tindak Lanjut
        </h3>
        <ol className="ml-2 mt-3 space-y-3.5 border-l-2 border-gray-100 pl-5">
          {terpilih.timeline.map((t, i) => (
            <li key={i} className="relative">
              <span
                className={`absolute -left-[25px] top-1.5 h-2.5 w-2.5 rounded-full ring-4 ring-white ${
                  t.oleh === "Guru" ? "bg-[#1B5E3A]" : "bg-amber-500"
                }`}
              />
              <div className="flex flex-wrap items-center gap-2 text-[11px] text-gray-400">
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                    t.oleh === "Guru"
                      ? "bg-[#1B5E3A]/10 text-[#1B5E3A]"
                      : "bg-[#F5E000]/35 text-[#111827]"
                  }`}
                >
                  {t.oleh}
                </span>
                <span className="font-semibold text-[#111827]">
                  {SUMBER[t.tipe] || t.tipe}
                </span>
                <span>&bull; {fmtWaktu(t.waktu)}</span>
              </div>
              <p className="mt-1 text-xs leading-relaxed text-gray-600">
                {t.teks}
              </p>
            </li>
          ))}
        </ol>
      </div>

      {/* Area Aksi Tindak Lanjut */}
      {butuhTindakLanjut && (
        <div className="space-y-3 border-t border-gray-100 pt-4">
          <button
            type="button"
            onClick={onBukaKonfirmasi}
            className="inline-flex h-10 w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#1B5E3A] px-4 text-xs font-bold text-white shadow-2xs transition hover:bg-[#154A2E]"
          >
            <FileCheck2 className="h-4 w-4 shrink-0" />
            <span>Catat Konfirmasi Siswa &amp; Teruskan ke Admin</span>
          </button>

          <div className="flex items-start gap-2.5 rounded-xl bg-[#F5E000]/15 px-3.5 py-2.5 text-[11px] leading-relaxed text-gray-700">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-700" />
            <p>
              Hubungi siswa yang bersangkutan terlebih dahulu, lalu catat hasil
              konfirmasi beserta rekomendasi pemberhentian untuk diputuskan oleh
              Admin Sekolah.
            </p>
          </div>
        </div>
      )}

      {terpilih.status === "Menunggu admin" && (
        <div className="rounded-xl border border-[#F5E000]/70 bg-[#F5E000]/15 p-3.5 text-xs font-medium text-[#111827]">
          Hasil konfirmasi guru sudah diteruskan. Menunggu keputusan akhir Admin
          Sekolah.
        </div>
      )}

      {STATUS_KEPUTUSAN.includes(terpilih.status) && (
        <div className="rounded-xl border border-[#1B5E3A]/20 bg-[#1B5E3A]/[0.06] p-3.5 text-xs font-medium text-[#1B5E3A]">
          Laporan pemberhentian ini sudah selesai ditindaklanjuti dan diputuskan
          oleh Admin Sekolah.
        </div>
      )}
    </div>
  );
}

export default function GuruLapor() {
  const akun = getGuruSession();
  const [params, setParams] = useSearchParams();
  const [daftar, setDaftar] = useState(() => getLaporanGuru(akun.id));
  const [filter, setFilter] = useState("Semua");
  const [cari, setCari] = useState("");
  const [ditutup, setDitutup] = useState(false);
  const [modalTeruskan, setModalTeruskan] = useState(false);
  const [teks, setTeks] = useState("");
  const [rekom, setRekom] = useState(() => REKOMENDASI[0]?.value || "");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window !== "undefined" ? window.innerWidth >= 1024 : false
  );
  const { toastEl, showToast } = useToast();

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const onChange = (e) => setIsDesktop(e.matches);
    setIsDesktop(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  const muat = useCallback(() => setDaftar(getLaporanGuru(akun.id)), [akun.id]);
  useEffect(() => {
    if (akun?.id) syncGuruFromApi(akun.id);
    window.addEventListener("guru-data-changed", muat);
    return () => window.removeEventListener("guru-data-changed", muat);
  }, [akun?.id, muat]);

  const siswaId = params.get("siswa");
  const dasar = siswaId ? daftar.filter((l) => l.siswaId === siswaId) : daftar;

  const f = TABS.find((x) => x.key === filter) || TABS[0];
  const kata = cari.trim().toLowerCase();
  const tampil = dasar.filter((l) => {
    if (!f.cocok(l)) return false;
    if (!kata) return true;
    return [l.siswa.nama, l.siswa.perusahaan.nama, l.mentorNama, l.uraian]
      .join(" ")
      .toLowerCase()
      .includes(kata);
  });

  const paramId = params.get("id");
  const terpilih = ditutup
    ? null
    : tampil.find((l) => l.id === paramId) ||
      daftar.find((l) => l.id === paramId) ||
      (isDesktop ? tampil[0] || null : null);

  const pilih = (id) => {
    setDitutup(false);
    const next = new URLSearchParams(params);
    next.set("id", id);
    setParams(next, { replace: true });
  };

  const bukaKonfirmasi = () => {
    setModalTeruskan(true);
    setTeks("");
    setRekom(REKOMENDASI[0]?.value || "");
    setError("");
  };

  const tutupModal = () => {
    setModalTeruskan(false);
    setTeks("");
    setError("");
  };

  const tutupDetail = () => {
    tutupModal();
    setDitutup(true);
    const next = new URLSearchParams(params);
    next.delete("id");
    setParams(next, { replace: true });
  };

  const kirim = async (e) => {
    e.preventDefault();
    if (!terpilih) return;
    if (!rekom) {
      return setError("Pilih rekomendasi tindak lanjut terlebih dahulu.");
    }
    if (teks.trim().length < 10) {
      return setError(
        "Catatan hasil konfirmasi dengan siswa wajib diisi minimal 10 karakter."
      );
    }

    setSubmitting(true);
    try {
      const sudahHubungi = terpilih.timeline.some(
        (t) => t.tipe === "hubungi_siswa"
      );
      if (!sudahHubungi) {
        const rCatat = await catatHubungiSiswa(akun.id, terpilih.id, teks);
        if (!rCatat.ok) return setError(rCatat.error);
      }
      const rTerus = await teruskanKeAdmin(akun.id, terpilih.id, {
        rekomendasi: rekom,
        catatan: teks,
      });
      if (!rTerus.ok) return setError(rTerus.error);
      showToast("Hasil konfirmasi siswa dicatat & diteruskan ke admin.");
      tutupModal();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <GuruLayout
      title="Laporan Pemberhentian"
      subtitle="Tinjau pengajuan pemberhentian siswa dari mentor IDUKA, konfirmasi ke siswa, lalu teruskan rekomendasi ke admin."
      toastEl={toastEl}
    >
      <div className="space-y-5">
        {/* BANNER INFO — Kuning serasi halaman (#F5E000) */}
        <div
          role="status"
          className="flex items-start gap-3 rounded-2xl border border-[#F5E000]/70 bg-[#F5E000]/15 px-4 py-3.5 text-xs text-[#111827]"
        >
          <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#F5E000]/60 text-[#111827]">
            <Info className="h-3.5 w-3.5" />
          </span>
          <p className="font-medium leading-relaxed text-gray-800">
            <span className="font-bold text-[#111827]">
              Alur Laporan Pemberhentian PKL:
            </span>{" "}
            Pengajuan pemberhentian siswa yang dikirim oleh{" "}
            <span className="font-bold text-[#111827]">Mentor IDUKA</span>{" "}
            ditinjau oleh Guru Pembimbing. Konfirmasi langsung ke siswa, pilih
            rekomendasi tindak lanjut, lalu teruskan ke{" "}
            <span className="font-bold text-[#111827]">Admin Sekolah</span>{" "}
            untuk keputusan akhir.
          </p>
        </div>

        {/* BAR PENCARIAN & FILTER PILL — Clean Look sejajar halaman Nilai */}
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div className="relative w-full sm:max-w-xs">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-3.5 w-3.5 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              value={cari}
              onChange={(e) => setCari(e.target.value)}
              placeholder="Cari siswa, IDUKA, atau mentor..."
              className="h-10 xl:h-9 w-full rounded-xl border border-gray-200/90 bg-white pr-8 pl-9 text-xs text-[#111827] placeholder:text-gray-400 focus:border-[#1B5E3A] focus:outline-none"
            />
            {cari && (
              <button
                type="button"
                onClick={() => setCari("")}
                aria-label="Hapus pencarian"
                className="absolute right-2.5 top-1/2 flex h-5 w-5 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-gray-400 hover:bg-gray-100 hover:text-gray-700"
              >
                <X className="h-3 w-3" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            {TABS.map((item) => {
              const aktifTab = filter === item.key;
              const jumlah = dasar.filter(item.cocok).length;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => {
                    setFilter(item.key);
                    setDitutup(false);
                  }}
                  className={`cursor-pointer rounded-xl border px-3.5 py-1.5 font-semibold transition ${
                    aktifTab
                      ? "border-[#1B5E3A]/25 bg-[#1B5E3A]/10 text-[#1B5E3A]"
                      : "border-gray-200/90 bg-white text-gray-600 hover:bg-gray-50"
                  }`}
                >
                  {item.label} ({jumlah})
                </button>
              );
            })}
          </div>
        </div>

        {/* GRID UTAMA: DAFTAR PENGAJUAN DI KIRI & DETAIL TINDAK LANJUT DI KANAN */}
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] lg:items-start">
          {/* Daftar Laporan Pemberhentian */}
          <div className="min-w-0 overflow-hidden rounded-2xl border border-gray-200/80 bg-white border-t-[3px] border-t-[#0D3B22] border-l-[4px] border-l-[#0D3B22]">
            {siswaId && (
              <div className="border-b border-gray-100 bg-[#1B5E3A]/[0.05] px-5 py-2.5">
                <button
                  type="button"
                  onClick={() => setParams({}, { replace: true })}
                  className="cursor-pointer text-xs font-semibold text-[#1B5E3A] hover:underline"
                >
                  Menampilkan laporan pemberhentian siswa terpilih &bull;
                  Tampilkan semua ✕
                </button>
              </div>
            )}

            {tampil.length === 0 ? (
              <div className="px-6 py-14 text-center">
                <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl bg-[#0D3B22]/10 text-[#0D3B22]">
                  <UserX className="h-5 w-5" />
                </div>
                <p className="mt-3 text-xs font-bold text-[#111827]">
                  Belum ada laporan pemberhentian
                </p>
                <p className="mt-1 text-[11px] text-gray-500">
                  Pengajuan pemberhentian siswa dari mentor IDUKA akan tampil di
                  sini.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-gray-100">
                {tampil.map((l) => {
                  const aktifKartu = terpilih?.id === l.id;
                  return (
                    <article
                      key={l.id}
                      onClick={() => pilih(l.id)}
                      className={`group relative cursor-pointer p-4 transition sm:p-5 ${
                        aktifKartu
                          ? "border-l-4 border-l-[#1B5E3A] bg-[#1B5E3A]/[0.04]"
                          : "border-l-4 border-l-transparent hover:bg-[#F6F7F5]/80"
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <AvatarSiswa
                          nama={l.siswa.nama}
                          foto={l.siswa.foto}
                          className="h-10 w-10 shrink-0 rounded-full bg-[#1B5E3A]/10 text-xs font-extrabold text-[#1B5E3A]"
                        />

                        <div className="min-w-0 flex-1">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <h3 className="truncate text-sm font-bold text-[#111827]">
                                  {l.siswa.nama}
                                </h3>
                                <span className="rounded-full bg-rose-50 px-2 py-0.5 text-[10px] font-bold text-rose-700">
                                  Pemberhentian
                                </span>
                              </div>
                              <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-gray-500">
                                <span className="inline-flex items-center gap-1">
                                  <Building2 className="h-3 w-3 text-gray-400" />
                                  {l.siswa.perusahaan.nama}
                                </span>
                                <span className="text-gray-300">&bull;</span>
                                <span>Mentor: {l.mentorNama}</span>
                              </p>
                            </div>

                            <span
                              className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${statusPillCls(
                                l.status
                              )}`}
                            >
                              {l.status}
                            </span>
                          </div>

                          <p className="mt-2.5 line-clamp-2 rounded-xl bg-[#F6F7F5] px-3 py-2 text-xs leading-relaxed text-gray-700">
                            {l.uraian}
                          </p>

                          <div className="mt-2.5 flex items-center justify-between gap-2 text-[11px]">
                            <span className="inline-flex items-center gap-1 text-gray-400">
                              <Clock className="h-3 w-3" />
                              {fmtWaktu(l.tanggal)}
                            </span>

                            {aktifKartu ? (
                              <span className="inline-flex items-center gap-1 font-bold text-[#1B5E3A]">
                                <Eye className="h-3.5 w-3.5" />
                                <span>Ditampilkan</span>
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 font-semibold text-gray-500 transition group-hover:text-[#1B5E3A]">
                                <span>Tinjau</span>
                                <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>

          {/* Panel Detail Kanan (Desktop) */}
          <div className="hidden lg:block lg:sticky lg:top-24">
            {terpilih ? (
              <div className="rounded-2xl border border-gray-200/80 bg-white p-5 sm:p-6 border-t-[3px] border-t-[#0D3B22] border-l-[4px] border-l-[#0D3B22]">
                <div className="mb-4 flex items-center justify-between border-b border-gray-100 pb-3.5">
                  <div className="flex items-center gap-2">
                    <span className="h-2 w-2 rounded-full bg-[#1B5E3A]" />
                    <h2 className="text-sm font-bold text-[#111827]">
                      Detail Pengajuan Pemberhentian
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={tutupDetail}
                    aria-label="Tutup detail laporan"
                    title="Tutup detail"
                    className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl border border-gray-200 bg-white text-gray-400 transition hover:bg-gray-50 hover:text-gray-700"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
                <IsiDetail
                  terpilih={terpilih}
                  onBukaKonfirmasi={bukaKonfirmasi}
                />
              </div>
            ) : (
              <div className="flex min-h-[340px] flex-col items-center justify-center rounded-2xl border border-gray-200/80 bg-white p-10 text-center border-t-[3px] border-t-[#0D3B22] border-l-[4px] border-l-[#0D3B22]">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#0D3B22]/10 text-[#0D3B22]">
                  <Inbox className="h-5 w-5" />
                </div>
                <p className="mt-3 text-xs font-bold text-[#111827]">
                  Belum Ada Pengajuan Dipilih
                </p>
                <p className="mt-1 max-w-xs text-[11px] leading-relaxed text-gray-500">
                  Pilih salah satu laporan pemberhentian di sebelah kiri untuk
                  meninjau alasan mentor dan melakukan tindak lanjut.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* MODAL DETAIL MOBILE / TABLET (< lg) */}
      {Boolean(paramId) && Boolean(terpilih) && !isDesktop && !modalTeruskan && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={tutupDetail}
        >
          <div
            className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-gray-200 bg-white p-5 shadow-xl space-y-4 border-t-[3px] border-t-[#0D3B22] border-l-[4px] border-l-[#0D3B22]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <h3 className="text-sm font-bold text-[#111827]">
                Detail Pengajuan Pemberhentian
              </h3>
              <button
                type="button"
                onClick={tutupDetail}
                className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-700 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <IsiDetail terpilih={terpilih} onBukaKonfirmasi={bukaKonfirmasi} />
          </div>
        </div>
      )}

      {/* MODAL CATAT KONFIRMASI SISWA & TERUSKAN KE ADMIN */}
      {Boolean(terpilih) && modalTeruskan && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={tutupModal}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-gray-200 bg-white p-6 shadow-xl space-y-4 border-t-[3px] border-t-[#0D3B22] border-l-[4px] border-l-[#0D3B22]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-2 border-b border-gray-100 pb-3">
              <div>
                <h3 className="text-base font-bold text-[#111827]">
                  Konfirmasi Siswa &amp; Teruskan ke Admin
                </h3>
                <p className="mt-0.5 text-xs text-gray-500">
                  {terpilih.siswa.nama} &bull; {terpilih.siswa.perusahaan.nama}
                </p>
              </div>
              <button
                type="button"
                onClick={tutupModal}
                className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-700 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={kirim} className="space-y-4">
              <fieldset className="space-y-2">
                <legend className="text-xs font-bold text-[#111827]">
                  Rekomendasi Tindak Lanjut untuk Admin
                </legend>
                <div className="grid gap-2">
                  {REKOMENDASI.map((r) => {
                    const dipilih = rekom === r.value;
                    return (
                      <label
                        key={r.value}
                        className={`flex cursor-pointer items-center gap-2.5 rounded-xl border p-3 text-xs font-medium transition ${
                          dipilih
                            ? "border-[#1B5E3A] bg-[#1B5E3A]/[0.06] text-[#111827]"
                            : "border-gray-200 bg-white text-gray-700 hover:bg-gray-50"
                        }`}
                      >
                        <input
                          type="radio"
                          name="rekom"
                          value={r.value}
                          checked={dipilih}
                          onChange={() => setRekom(r.value)}
                          className="accent-[#1B5E3A]"
                        />
                        <span>{r.label}</span>
                      </label>
                    );
                  })}
                </div>
              </fieldset>

              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-[#111827]">
                  Hasil Pembicaraan dengan Siswa &amp; Catatan Rekomendasi
                </label>
                <textarea
                  rows={4}
                  value={teks}
                  onChange={(e) => {
                    setTeks(e.target.value);
                    if (error) setError("");
                  }}
                  placeholder="Tuliskan hasil klarifikasi dengan siswa dan pertimbangan untuk keputusan admin (minimal 10 karakter)..."
                  className="w-full rounded-xl border border-gray-200 bg-[#F6F7F5]/60 px-3 py-2.5 text-xs text-[#111827] placeholder:text-gray-400 focus:border-[#1B5E3A] focus:bg-white focus:outline-none"
                />
                {error ? (
                  <p className="text-[11px] font-semibold text-rose-600">
                    {error}
                  </p>
                ) : (
                  <p className="text-[11px] text-gray-500">
                    Minimal 10 karakter. Hasil percakapan otomatis dicatat dan
                    diteruskan ke Admin Sekolah.
                  </p>
                )}
              </div>

              <div className="flex items-center justify-end gap-2 border-t border-gray-100 pt-3">
                <button
                  type="button"
                  onClick={tutupModal}
                  className="h-10 xl:h-9 rounded-xl border border-gray-200 bg-white px-4 text-xs font-semibold text-gray-700 hover:bg-gray-50 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex h-10 xl:h-9 items-center justify-center gap-1.5 rounded-xl bg-[#1B5E3A] px-4 text-xs font-bold text-white shadow-2xs hover:bg-[#154A2E] cursor-pointer disabled:opacity-50"
                >
                  <Send className="h-3.5 w-3.5" />
                  <span>
                    {submitting
                      ? "Mengirim..."
                      : "Simpan & Teruskan ke Admin"}
                  </span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </GuruLayout>
  );
}
