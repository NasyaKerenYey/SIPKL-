import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  Clock,
  Eye,
  FileCheck2,
  Inbox,
  Info,
  MessageSquarePlus,
  Search,
  Send,
  ShieldAlert,
  User,
  X,
} from "lucide-react";
import GuruLayout from "../../layout/GuruLayout";
import AvatarSiswa from "../../ui/AvatarSiswa";
import { Link, useSearchParams } from "../../../utils/router";
import { getGuruSession } from "../../../utils/guruAuth";
import {
  catatHubungiSiswa,
  fmtWaktu,
  getLaporanGuru,
  mintaDataTambahan,
  REKOMENDASI,
  simulasiMentorKirimData,
  STATUS_KEPUTUSAN,
  syncGuruFromApi,
  teruskanKeAdmin,
} from "../../../utils/guruData";
import {
  Badge,
  Button,
  EmptyState,
  Field,
  inputCls,
  Modal,
  StatusBadge,
  useGuruToast,
} from "../../guru/ui";

const TABS = [
  { key: "Semua", label: "Semua", cocok: () => true },
  { key: "Baru", label: "Baru", cocok: (l) => l.status === "Baru" },
  {
    key: "Perlu data tambahan",
    label: "Perlu Data",
    cocok: (l) => l.status === "Perlu data tambahan",
  },
  {
    key: "Menunggu admin",
    label: "Keputusan Admin",
    cocok: (l) => l.status === "Menunggu admin",
  },
  {
    key: "Sudah diputuskan",
    label: "Selesai",
    cocok: (l) => STATUS_KEPUTUSAN.includes(l.status),
  },
];

const MODAL = {
  teruskan: {
    title: "Catat hasil hubungi siswa & teruskan ke admin",
    label: "Hasil pembicaraan dengan siswa & catatan rekomendasi",
    hint: "Minimal 10 karakter. Hasil percakapan bersama siswa otomatis dicatat dan diteruskan ke admin untuk diputuskan.",
    submit: "Simpan & Teruskan ke Admin",
  },
  minta: {
    title: "Minta bukti / data tambahan ke mentor",
    label: "Bukti atau klarifikasi yang dibutuhkan dari mentor",
    hint: "Minimal 10 karakter. Laporan otomatis dikembalikan ke mentor sampai bukti tambahan dikirim.",
    submit: "Kirim ke Mentor",
  },
};

const SUMBER = {
  laporan: "Laporan mentor",
  hubungi_siswa: "Hubungi siswa",
  minta_data: "Minta data ke mentor",
  data_tambahan: "Data tambahan mentor",
  rekomendasi: "Diteruskan ke admin",
};

const inisial = (nama) =>
  String(nama || "")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((k) => k[0])
    .join("")
    .toUpperCase() || "S";

function IsiDetail({ terpilih, onBukaMode, onSimulasi }) {
  if (!terpilih) return null;

  return (
    <div className="space-y-5">
      {/* Kartu Identitas Siswa & Status */}
      <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-slate-50/70">
        <div className="p-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <AvatarSiswa nama={terpilih.siswa.nama} foto={terpilih.siswa.foto} className="h-11 w-11 rounded-2xl bg-emerald-700 text-xs font-bold text-white shadow-2xs" />
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="truncate text-sm font-bold text-slate-900 sm:text-base">
                    {terpilih.siswa.nama}
                  </h2>
                  <StatusBadge status={terpilih.jenis} />
                </div>
                <p className="mt-0.5 truncate text-xs font-medium text-slate-600">
                  {terpilih.siswa.kelas} &bull; {terpilih.siswa.perusahaan.nama}
                </p>
              </div>
            </div>
            <div className="shrink-0">
              <StatusBadge status={terpilih.status} />
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-500">
            <span className="inline-flex items-center gap-1.5">
              <User className="h-3.5 w-3.5 text-slate-400" />
              Mentor: <strong className="font-semibold text-slate-700">{terpilih.mentorNama}</strong>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 text-slate-400" />
              {fmtWaktu(terpilih.tanggal)}
            </span>
          </div>
        </div>

        <Link
          to={`/guru/siswa/${terpilih.siswa.id}`}
          className="flex items-center justify-between border-t border-slate-200/70 bg-white/80 px-4 py-2.5 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-50/70"
        >
          <span>Lihat rekap absensi, jurnal, &amp; nilai siswa</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      {/* Uraian Laporan Mentor */}
      <div>
        <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
          Uraian Laporan Mentor
        </h3>
        <div className="mt-2 rounded-2xl border border-slate-200/70 bg-slate-50/80 p-4">
          <p className="whitespace-pre-line text-xs font-normal leading-relaxed text-slate-700">
            {terpilih.uraian}
          </p>
        </div>
      </div>

      {terpilih.status === "Perlu data tambahan" && terpilih.permintaanData && (
        <div className="rounded-2xl border border-amber-200/80 bg-amber-50/70 p-4 text-xs">
          <p className="flex items-center gap-1.5 font-semibold text-amber-800">
            <ShieldAlert className="h-4 w-4 shrink-0 text-amber-600" />
            Menunggu bukti tambahan dari mentor
          </p>
          <p className="mt-1 font-normal leading-relaxed text-amber-900">
            {terpilih.permintaanData}
          </p>
        </div>
      )}

      {terpilih.rekomendasi && (
        <div className="rounded-2xl border border-emerald-200/80 bg-emerald-50/70 p-4 text-xs">
          <p className="flex items-center gap-1.5 font-semibold text-emerald-800">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            Rekomendasi guru:{" "}
            {REKOMENDASI.find((r) => r.value === terpilih.rekomendasi.jenis)?.label}
          </p>
          <p className="mt-1 font-normal leading-relaxed text-emerald-900">
            {terpilih.rekomendasi.catatan}
          </p>
        </div>
      )}

      {/* Riwayat Tindak Lanjut */}
      <div>
        <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
          Riwayat Tindak Lanjut
        </h3>
        <ol className="ml-2 mt-3 space-y-3.5 border-l-2 border-slate-100 pl-5">
          {terpilih.timeline.map((t, i) => (
            <li key={i} className="relative">
              <span
                className={`absolute -left-[26px] top-1.5 h-2.5 w-2.5 rounded-full ring-4 ring-white ${
                  t.oleh === "Guru" ? "bg-emerald-600" : "bg-amber-500"
                }`}
              />
              <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-400">
                <Badge tone={t.oleh === "Guru" ? "green" : "slate"}>{t.oleh}</Badge>
                <span className="font-semibold text-slate-700">
                  {SUMBER[t.tipe] || t.tipe}
                </span>
                <span>&bull; {fmtWaktu(t.waktu)}</span>
              </div>
              <p className="mt-1 text-xs font-normal leading-relaxed text-slate-600">
                {t.teks}
              </p>
            </li>
          ))}
        </ol>
      </div>

      {/* Area Aksi Tindak Lanjut */}
      {terpilih.status === "Baru" && (
        <div className="space-y-3 border-t border-slate-100 pt-4">
          <div className="flex flex-col gap-2.5">
            <Button
              className="w-full justify-center whitespace-nowrap py-2.5"
              onClick={() => onBukaMode("teruskan")}
            >
              <FileCheck2 className="h-4 w-4 shrink-0" />
              <span>Catat Konfirmasi &amp; Teruskan ke Admin</span>
            </Button>
            <Button
              variant="secondary"
              className="w-full justify-center whitespace-nowrap py-2.5"
              onClick={() => onBukaMode("minta")}
            >
              <MessageSquarePlus className="h-4 w-4 shrink-0" />
              <span>Minta Data Tambahan ke Mentor</span>
            </Button>
          </div>

          <div className="flex items-start gap-2.5 rounded-xl bg-slate-50 px-3.5 py-2.5 text-[11px] leading-relaxed text-slate-500">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-700" />
            <p>
              Pilih <strong className="font-semibold text-slate-700">Catat Konfirmasi</strong> setelah menghubungi siswa, atau pilih <strong className="font-semibold text-slate-700">Minta Data Tambahan</strong> jika perlu klarifikasi bukti dari mentor.
            </p>
          </div>
        </div>
      )}

      {terpilih.status === "Perlu data tambahan" && (
        <div className="border-t border-slate-100 pt-4">
          <p className="text-xs font-normal text-slate-500">
            Laporan akan kembali berstatus <span className="font-semibold text-slate-700">Baru</span> setelah mentor mengirim bukti tambahan.
          </p>
          {import.meta.env.DEV && (
            <Button variant="ghost" className="mt-2" onClick={onSimulasi}>
              Simulasikan mentor mengirim data (dev)
            </Button>
          )}
        </div>
      )}

      {terpilih.status === "Menunggu admin" && (
        <div className="rounded-xl border border-slate-200/70 bg-slate-50 p-3.5 text-xs font-medium text-slate-600">
          Hasil konfirmasi guru sudah diteruskan. Menunggu keputusan admin sekolah.
        </div>
      )}
      {STATUS_KEPUTUSAN.includes(terpilih.status) && (
        <div className="rounded-xl border border-emerald-200/70 bg-emerald-50/50 p-3.5 text-xs font-medium text-emerald-800">
          Laporan ini sudah selesai ditindaklanjuti dan diputuskan oleh admin.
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
  const [mode, setMode] = useState(null);
  const [teks, setTeks] = useState("");
  const [rekom, setRekom] = useState(() => REKOMENDASI[0]?.value || "");
  const [error, setError] = useState("");
  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window !== "undefined" ? window.innerWidth >= 1024 : false,
  );
  const { show, node } = useGuruToast();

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

  const ringkasan = useMemo(
    () => [
      {
        key: "Semua",
        label: "Total Laporan",
        nilai: dasar.length,
        aksen: "text-slate-900",
      },
      {
        key: "Baru",
        label: "Perlu Tindak Lanjut",
        nilai: dasar.filter((l) => l.status === "Baru").length,
        aksen: "text-amber-600",
      },
      {
        key: "Menunggu admin",
        label: "Proses Mentor / Admin",
        nilai: dasar.filter(
          (l) => l.status === "Perlu data tambahan" || l.status === "Menunggu admin",
        ).length,
        aksen: "text-sky-700",
      },
      {
        key: "Sudah diputuskan",
        label: "Sudah Diputuskan",
        nilai: dasar.filter((l) => STATUS_KEPUTUSAN.includes(l.status)).length,
        aksen: "text-emerald-700",
      },
    ],
    [dasar],
  );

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

  const bukaMode = (m) => {
    setMode(m);
    setTeks("");
    setRekom(REKOMENDASI[0]?.value || "");
    setError("");
  };

  const tutup = () => {
    setMode(null);
    setTeks("");
    setError("");
  };

  const tutupDetail = () => {
    tutup();
    setDitutup(true);
    const next = new URLSearchParams(params);
    next.delete("id");
    setParams(next, { replace: true });
  };

  const simulasi = () => {
    if (!terpilih) return;
    const r = simulasiMentorKirimData(akun.id, terpilih.id);
    show(r.ok ? "Simulasi: mentor mengirim data." : r.error, r.ok ? "success" : "error");
  };

  const kirim = async (e) => {
    e.preventDefault();
    if (!terpilih) return;

    if (mode === "minta") {
      const r = await mintaDataTambahan(akun.id, terpilih.id, teks);
      if (!r.ok) return setError(r.error);
      show("Permintaan bukti tambahan dikirim ke mentor.");
      tutup();
      return;
    }

    if (mode === "teruskan") {
      if (!rekom) return setError("Pilih rekomendasi tindak lanjut terlebih dahulu.");
      const sudahHubungi = terpilih.timeline.some((t) => t.tipe === "hubungi_siswa");
      if (!sudahHubungi) {
        const rCatat = await catatHubungiSiswa(akun.id, terpilih.id, teks);
        if (!rCatat.ok) return setError(rCatat.error);
      }
      const rTerus = await teruskanKeAdmin(akun.id, terpilih.id, {
        rekomendasi: rekom,
        catatan: teks,
      });
      if (!rTerus.ok) return setError(rTerus.error);
      show("Hasil konfirmasi siswa dicatat & diteruskan ke admin.");
      tutup();
    }
  };

  const formModal = terpilih && mode && (
    <form id="form-lapor-guru" onSubmit={kirim} className="space-y-4">
      {mode === "teruskan" && (
        <fieldset className="space-y-2">
          <legend className="text-xs font-semibold text-slate-700">
            Rekomendasi tindak lanjut untuk admin
          </legend>
          <div className="grid gap-2">
            {REKOMENDASI.map((r) => {
              const dipilih = rekom === r.value;
              return (
                <label
                  key={r.value}
                  className={
                    "flex cursor-pointer items-center gap-2.5 rounded-xl border p-3 text-xs font-medium transition " +
                    (dipilih
                      ? "border-emerald-600 bg-emerald-50/70 text-emerald-900"
                      : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50")
                  }
                >
                  <input
                    type="radio"
                    name="rekom"
                    value={r.value}
                    checked={dipilih}
                    onChange={() => setRekom(r.value)}
                    className="accent-emerald-700"
                  />
                  <span>{r.label}</span>
                </label>
              );
            })}
          </div>
        </fieldset>
      )}
      <Field label={MODAL[mode].label} hint={MODAL[mode].hint} error={error}>
        <textarea
          className={inputCls}
          rows={4}
          value={teks}
          onChange={(e) => setTeks(e.target.value)}
        />
      </Field>
    </form>
  );

  return (
    <GuruLayout
      title="Laporan Mentor"
      subtitle="Konfirmasi ke siswa lalu teruskan ke admin, atau minta bukti tambahan ke mentor."
    >
      <div className="space-y-4 sm:space-y-5">
        {/* Ringkasan Status Cepat */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
          {ringkasan.map((item) => {
            const aktifKartu = filter === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => {
                  setFilter(item.key);
                  setDitutup(false);
                }}
                className={`cursor-pointer rounded-2xl border p-3.5 text-left transition sm:p-4 ${
                  aktifKartu
                    ? "border-emerald-300 bg-emerald-50/40 ring-1 ring-emerald-200/70"
                    : "border-slate-200/80 bg-white hover:border-slate-300"
                }`}
              >
                <p className="text-[11px] font-medium text-slate-500">{item.label}</p>
                <p className={`mt-1 text-xl font-extrabold tracking-tight sm:text-2xl ${item.aksen}`}>
                  {item.nilai}
                </p>
              </button>
            );
          })}
        </div>

        {/* Grid Utama: Daftar di Kiri & Detail di Kanan */}
        <div className="grid gap-4 sm:gap-5 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:items-start">
          {/* Wadah Daftar Laporan */}
          <div className="min-w-0 overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-2xs sm:rounded-3xl">
            <div className="space-y-3 border-b border-slate-100 p-4 sm:px-5 sm:py-4">
              {/* Filter Status Ringkas */}
              <div className="flex flex-wrap items-center gap-1.5">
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
                      className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                        aktifTab
                          ? "bg-emerald-700 text-white shadow-2xs"
                          : "bg-slate-100/90 text-slate-600 hover:bg-emerald-50 hover:text-emerald-800"
                      }`}
                    >
                      <span>{item.label}</span>
                      <span
                        className={`rounded-md px-1.5 py-0.2 text-[10px] font-bold ${
                          aktifTab
                            ? "bg-white/20 text-white"
                            : "bg-white text-slate-500"
                        }`}
                      >
                        {jumlah}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Kolom Pencarian */}
              <div className="relative w-full">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={cari}
                  onChange={(e) => setCari(e.target.value)}
                  placeholder="Cari nama siswa, perusahaan DUDI, atau mentor..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2 pl-10 pr-9 text-xs font-normal text-slate-700 placeholder:text-slate-400 transition focus:border-emerald-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/15"
                />
                {cari && (
                  <button
                    type="button"
                    onClick={() => setCari("")}
                    aria-label="Hapus pencarian"
                    className="absolute right-2.5 top-1/2 flex h-5 w-5 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-slate-400 hover:bg-slate-200 hover:text-slate-700"
                  >
                    <X className="h-3 w-3" />
                  </button>
                )}
              </div>
            </div>

            {siswaId && (
              <div className="border-b border-slate-100 bg-emerald-50/50 px-4 py-2.5 sm:px-5">
                <button
                  type="button"
                  onClick={() => setParams({}, { replace: true })}
                  className="cursor-pointer text-xs font-semibold text-emerald-700 hover:underline"
                >
                  Menampilkan laporan siswa terpilih &bull; Tampilkan semua ✕
                </button>
              </div>
            )}

            {tampil.length === 0 ? (
              <div className="p-8">
                <EmptyState
                  title="Tidak ada laporan"
                  desc="Belum ada laporan mentor yang sesuai dengan filter atau pencarian."
                />
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {tampil.map((l) => {
                  const aktifKartu = terpilih?.id === l.id;
                  return (
                    <article
                      key={l.id}
                      onClick={() => pilih(l.id)}
                      className={`group relative cursor-pointer p-4 transition sm:px-5 sm:py-4 ${
                        aktifKartu
                          ? "border-l-4 border-l-emerald-600 bg-emerald-50/35"
                          : "border-l-4 border-l-transparent hover:bg-slate-50/90"
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        {/* Avatar Inisial Siswa */}
                        <div
                          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl text-xs font-bold transition ${
                            aktifKartu
                              ? "bg-emerald-700 text-white"
                              : "bg-slate-100 text-slate-600 group-hover:bg-emerald-100 group-hover:text-emerald-800"
                          }`}
                        >
                          {inisial(l.siswa.nama)}
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <h3 className="truncate text-sm font-bold text-slate-900">
                                  {l.siswa.nama}
                                </h3>
                                <StatusBadge status={l.jenis} />
                              </div>
                              <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-medium text-slate-500">
                                <span className="inline-flex items-center gap-1">
                                  <Building2 className="h-3 w-3 text-slate-400" />
                                  {l.siswa.perusahaan.nama}
                                </span>
                                <span className="text-slate-300">&bull;</span>
                                <span>Mentor: {l.mentorNama}</span>
                              </p>
                            </div>

                            <div className="shrink-0">
                              <StatusBadge status={l.status} />
                            </div>
                          </div>

                          <p className="mt-2.5 line-clamp-2 rounded-xl bg-slate-50/90 px-3 py-2 text-xs font-normal leading-relaxed text-slate-600">
                            {l.uraian}
                          </p>

                          <div className="mt-2.5 flex items-center justify-between gap-2 text-[11px]">
                            <span className="inline-flex items-center gap-1 text-slate-400">
                              <Clock className="h-3 w-3" />
                              {fmtWaktu(l.tanggal)}
                            </span>

                            {aktifKartu ? (
                              <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                                <Eye className="h-3.5 w-3.5" />
                                Ditampilkan
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 font-semibold text-slate-500 transition group-hover:text-emerald-700">
                                Tinjau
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
              <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-2xs">
                <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3.5">
                  <div className="flex items-center gap-2">
                    <span className="h-2 w-2 rounded-full bg-emerald-600" />
                    <h2 className="text-sm font-bold text-slate-900">
                      Detail &amp; Tindak Lanjut
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={tutupDetail}
                    aria-label="Tutup detail laporan"
                    title="Tutup detail"
                    className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl border border-slate-200/80 bg-slate-50 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
                <IsiDetail
                  terpilih={terpilih}
                  onBukaMode={bukaMode}
                  onSimulasi={simulasi}
                />
              </div>
            ) : (
              <div className="flex min-h-[360px] flex-col items-center justify-center rounded-3xl border border-dashed border-slate-200 bg-white p-10 text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-500">
                  <Inbox className="h-5 w-5" />
                </div>
                <p className="mt-3 text-sm font-bold text-slate-800">
                  Belum Ada Laporan Dipilih
                </p>
                <p className="mt-1 max-w-xs text-xs font-normal leading-relaxed text-slate-500">
                  Pilih salah satu laporan di sebelah kiri untuk meninjau uraian mentor dan melakukan tindak lanjut.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Modal penuh hanya untuk layar HP/tablet kecil (< lg) */}
      <Modal
        open={Boolean(paramId) && Boolean(terpilih) && !isDesktop}
        title={mode ? MODAL[mode].title : "Detail Laporan Mentor"}
        onClose={mode ? tutup : tutupDetail}
        footer={
          mode && (
            <>
              <Button variant="secondary" onClick={tutup}>
                Batal
              </Button>
              <Button type="submit" form="form-lapor-guru">
                {mode === "teruskan" ? (
                  <Send className="h-4 w-4" />
                ) : (
                  <MessageSquarePlus className="h-4 w-4" />
                )}
                {MODAL[mode].submit}
              </Button>
            </>
          )
        }
      >
        {!mode && (
          <IsiDetail
            terpilih={terpilih}
            onBukaMode={bukaMode}
            onSimulasi={simulasi}
          />
        )}
        {formModal}
      </Modal>

      {/* Modal form aksi saat di Desktop */}
      <Modal
        open={Boolean(terpilih) && isDesktop && Boolean(mode)}
        title={mode ? MODAL[mode].title : ""}
        onClose={tutup}
        footer={
          mode && (
            <>
              <Button variant="secondary" onClick={tutup}>
                Batal
              </Button>
              <Button type="submit" form="form-lapor-guru">
                {mode === "teruskan" ? (
                  <Send className="h-4 w-4" />
                ) : (
                  <MessageSquarePlus className="h-4 w-4" />
                )}
                {MODAL[mode].submit}
              </Button>
            </>
          )
        }
      >
        {formModal}
      </Modal>

      {node}
    </GuruLayout>
  );
}
