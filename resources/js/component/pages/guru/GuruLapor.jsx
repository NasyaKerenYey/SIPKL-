import { useCallback, useEffect, useState } from "react";
import {
  ArrowRight, CheckCircle2, ClipboardList, FileCheck2, Inbox,
  MessageSquarePlus, Search, Send, ShieldAlert, X,
} from "lucide-react";
import GuruLayout from "../../layout/GuruLayout";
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

const SAMPUL_SMK = new URL("../../../assets/footersmk.png", import.meta.url).href;

const TABS = [
  { key: "Semua", label: "Semua Laporan", cocok: () => true },
  { key: "Baru", label: "Laporan Baru", cocok: (l) => l.status === "Baru" },
  { key: "Perlu data tambahan", label: "Menunggu Data Mentor", cocok: (l) => l.status === "Perlu data tambahan" },
  { key: "Menunggu admin", label: "Menunggu Keputusan Admin", cocok: (l) => l.status === "Menunggu admin" },
  { key: "Sudah diputuskan", label: "Sudah Diputuskan", cocok: (l) => STATUS_KEPUTUSAN.includes(l.status) },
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
    .toUpperCase();

function IsiDetail({ terpilih, akun, onBukaMode, onSimulasi }) {
  if (!terpilih) return null;

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-emerald-700 text-xs font-semibold text-white">
              {inisial(terpilih.siswa.nama)}
            </div>
            <div className="min-w-0">
              <h2 className="truncate text-sm font-semibold text-slate-900 sm:text-base">
                {terpilih.siswa.nama}
              </h2>
              <p className="mt-0.5 text-xs font-normal text-slate-500">
                {terpilih.siswa.kelas} &bull; {terpilih.siswa.perusahaan.nama}
              </p>
              <p className="mt-0.5 text-[11px] font-normal text-slate-400">
                Mentor: {terpilih.mentorNama} &bull; {fmtWaktu(terpilih.tanggal)}
              </p>
            </div>
          </div>
          <div className="flex shrink-0 flex-col items-end gap-1.5">
            <StatusBadge status={terpilih.jenis} />
            <StatusBadge status={terpilih.status} />
          </div>
        </div>
        <Link
          to={`/guru/siswa/${terpilih.siswa.id}`}
          className="mt-3.5 inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 hover:underline"
        >
          Lihat absensi, jurnal, dan nilai siswa
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      <div>
        <h3 className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          Uraian Laporan Mentor
        </h3>
        <p className="mt-2 whitespace-pre-line rounded-2xl border border-slate-200/80 bg-white p-4 text-xs font-normal leading-relaxed text-slate-600">
          {terpilih.uraian}
        </p>
      </div>

      {terpilih.status === "Perlu data tambahan" && terpilih.permintaanData && (
        <div className="rounded-2xl border border-amber-200/80 bg-amber-50/60 p-4 text-xs">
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
        <div className="rounded-2xl border border-emerald-200/80 bg-emerald-50/60 p-4 text-xs">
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

      <div>
        <h3 className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          Riwayat Tindak Lanjut
        </h3>
        <ol className="ml-2 mt-3 space-y-3.5 border-l border-slate-200 pl-5">
          {terpilih.timeline.map((t, i) => (
            <li key={i} className="relative">
              <span className="absolute -left-[25px] top-1.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-emerald-600" />
              <div className="flex flex-wrap items-center gap-2 text-[11px] font-normal text-slate-400">
                <Badge tone={t.oleh === "Guru" ? "green" : "slate"}>{t.oleh}</Badge>
                <span className="font-medium text-slate-600">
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

      {terpilih.status === "Baru" && (
        <div className="space-y-3 border-t border-slate-100 pt-4">
          <div className="grid gap-2.5 sm:grid-cols-2">
            <Button
              className="w-full justify-center"
              onClick={() => onBukaMode("teruskan")}
            >
              <FileCheck2 className="h-4 w-4" />
              Catat &amp; Teruskan ke Admin
            </Button>
            <Button
              variant="secondary"
              className="w-full justify-center"
              onClick={() => onBukaMode("minta")}
            >
              <MessageSquarePlus className="h-4 w-4" />
              Minta Data Tambahan
            </Button>
          </div>
          <p className="text-[11px] font-normal leading-relaxed text-slate-500">
            <span className="font-medium text-slate-700">Catat &amp; Teruskan ke Admin</span> otomatis menyimpan hasil pembicaraan dengan siswa dan mengirim rekomendasi ke admin. Pilih <span className="font-medium text-slate-700">Minta Data Tambahan</span> jika butuh bukti lebih akurat dari mentor.
          </p>
        </div>
      )}

      {terpilih.status === "Perlu data tambahan" && (
        <div className="border-t border-slate-100 pt-4">
          <p className="text-xs font-normal text-slate-500">
            Laporan akan kembali berstatus <span className="font-medium text-slate-700">Baru</span> setelah mentor mengirim bukti tambahan.
          </p>
          {import.meta.env.DEV && (
            <Button variant="ghost" className="mt-2" onClick={onSimulasi}>
              Simulasikan mentor mengirim data (dev)
            </Button>
          )}
        </div>
      )}

      {terpilih.status === "Menunggu admin" && (
        <div className="rounded-xl bg-slate-50 p-3 text-xs font-normal text-slate-500">
          Hasil konfirmasi guru sudah diteruskan. Menunggu keputusan admin sekolah.
        </div>
      )}
      {STATUS_KEPUTUSAN.includes(terpilih.status) && (
        <div className="rounded-xl bg-slate-50 p-3 text-xs font-normal text-slate-500">
          Laporan ini sudah diputuskan oleh admin.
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
    window.addEventListener("guru-data-changed", muat);
    return () => window.removeEventListener("guru-data-changed", muat);
  }, [muat]);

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

  const kirim = (e) => {
    e.preventDefault();
    if (!terpilih) return;

    if (mode === "minta") {
      const r = mintaDataTambahan(akun.id, terpilih.id, teks);
      if (!r.ok) return setError(r.error);
      show("Permintaan bukti tambahan dikirim ke mentor.");
      tutup();
      return;
    }

    if (mode === "teruskan") {
      if (!rekom) return setError("Pilih rekomendasi tindak lanjut terlebih dahulu.");
      const sudahHubungi = terpilih.timeline.some((t) => t.tipe === "hubungi_siswa");
      if (!sudahHubungi) {
        const rCatat = catatHubungiSiswa(akun.id, terpilih.id, teks);
        if (!rCatat.ok) return setError(rCatat.error);
      }
      const rTerus = teruskanKeAdmin(akun.id, terpilih.id, {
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
    <GuruLayout title="" subtitle="" hideProfile>
      <div className="space-y-4 sm:space-y-5">
        <div className="relative min-h-[120px] overflow-hidden rounded-2xl border border-slate-200/80 bg-gradient-to-r from-white via-emerald-50/50 to-emerald-100/60 shadow-2xs sm:min-h-[126px] sm:rounded-3xl">
          <img
            src={SAMPUL_SMK}
            alt="Ilustrasi SMK Negeri 2 Pekanbaru dan siswa"
            style={{
              maskImage: "linear-gradient(to left, rgba(0,0,0,1) 66%, rgba(0,0,0,0) 100%)",
              WebkitMaskImage: "linear-gradient(to left, rgba(0,0,0,1) 66%, rgba(0,0,0,0) 100%)",
            }}
            className="pointer-events-none absolute bottom-0 right-0 h-24 w-auto max-w-[44%] object-contain object-right-bottom opacity-90 sm:h-32 sm:max-w-[46%] lg:h-36 lg:max-w-[52%] sm:opacity-100"
          />
          <div className="pointer-events-none absolute inset-y-0 left-0 w-[64%] bg-gradient-to-r from-white via-white/95 to-transparent sm:w-3/5 sm:from-white sm:via-emerald-50/40" />

          <div className="relative px-4 py-4 sm:px-7 sm:py-6">
            <div className="min-w-0 max-w-[58%] sm:max-w-[54%] lg:max-w-xl">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100/90 px-2.5 py-1 text-[10px] font-semibold text-emerald-800 sm:gap-2 sm:px-3 sm:text-[11px]">
                <ClipboardList className="h-3 w-3 shrink-0 sm:h-3.5 sm:w-3.5" />
                <span className="truncate">Tindak Lanjut PKL</span>
              </div>
              <h1 className="mt-2 text-lg font-extrabold tracking-tight text-slate-900 sm:mt-2.5 sm:text-2xl">
                Laporan Mentor
              </h1>
              <p className="mt-1 text-[11px] font-normal leading-snug text-slate-600 sm:text-sm">
                Konfirmasi ke siswa lalu teruskan ke admin, atau minta bukti tambahan ke mentor.
              </p>
            </div>
          </div>
        </div>

        {/* Grid Utama: Daftar di Kiri & Detail di Kanan */}
        <div className="grid gap-4 sm:gap-5 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.95fr)] lg:items-start">
          {/* Wadah Daftar Laporan */}
          <div className="min-w-0 overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-2xs sm:rounded-3xl">
            <div className="space-y-3 border-b border-slate-100 p-4 sm:px-6 sm:py-4">
              {/* Baris 1: Tombol filter berjejer rapi dari kiri ke kanan */}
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
                      className={
                        "inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition " +
                        (aktifTab
                          ? "bg-emerald-700 text-white shadow-2xs"
                          : "bg-slate-100 text-slate-600 hover:bg-emerald-50 hover:text-emerald-800")
                      }
                    >
                      <span>{item.label}</span>
                      <span
                        className={
                          "text-[11px] " +
                          (aktifTab ? "text-emerald-100" : "text-slate-400")
                        }
                      >
                        ({jumlah})
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Baris 2: Kolom pencarian penuh dari ujung kiri ke ujung kanan di dalam border kartu */}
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
              <div className="border-b border-slate-100 bg-emerald-50/40 px-4 py-2.5 sm:px-6">
                <button
                  type="button"
                  onClick={() => setParams({}, { replace: true })}
                  className="cursor-pointer text-xs font-medium text-emerald-700 hover:underline"
                >
                  Menampilkan filter siswa tertentu &bull; Hapus filter ✕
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
                      className={
                        "group cursor-pointer p-4 transition sm:px-6 sm:py-5 " +
                        (aktifKartu
                          ? "bg-emerald-50/40"
                          : "hover:bg-slate-50/80")
                      }
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-sm font-semibold text-slate-900">
                              {l.siswa.nama}
                            </h3>
                            <StatusBadge status={l.jenis} />
                          </div>
                          <p className="mt-1 text-xs font-normal text-slate-500">
                            {l.siswa.perusahaan.nama} &bull; Mentor: {l.mentorNama}
                          </p>
                        </div>

                        <div className="shrink-0">
                          <StatusBadge status={l.status} />
                        </div>
                      </div>

                      <p className="mt-2.5 line-clamp-2 text-xs font-normal leading-relaxed text-slate-600">
                        {l.uraian}
                      </p>

                      <div className="mt-3.5 flex items-center justify-between gap-2">
                        <span className="text-[11px] font-normal text-slate-400">
                          {fmtWaktu(l.tanggal)}
                        </span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            pilih(l.id);
                          }}
                          className={
                            "inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition-all duration-150 active:scale-[0.98] " +
                            (aktifKartu
                              ? "bg-emerald-700 text-white shadow-2xs"
                              : "border border-slate-200 bg-white text-slate-700 shadow-2xs group-hover:border-emerald-300 group-hover:bg-emerald-50 group-hover:text-emerald-800")
                          }
                        >
                          <span>{aktifKartu ? "Sedang dibuka" : "Tinjau laporan"}</span>
                          <ArrowRight
                            className={
                              "h-3.5 w-3.5 transition-transform duration-150 " +
                              (aktifKartu ? "" : "group-hover:translate-x-0.5")
                            }
                          />
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>

          {/* Panel Detail Kanan (Desktop & iPad) */}
          <div className="hidden lg:block lg:sticky lg:top-6">
            {terpilih ? (
              <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-2xs">
                <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3.5">
                  <div className="flex items-center gap-2">
                    <span className="h-2 w-2 rounded-full bg-emerald-600" />
                    <h2 className="text-sm font-semibold text-slate-900">
                      Detail &amp; Tindak Lanjut
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={tutupDetail}
                    aria-label="Tutup detail laporan"
                    title="Tutup detail"
                    className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-slate-200/80 bg-slate-50 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
                <IsiDetail
                  terpilih={terpilih}
                  akun={akun}
                  onBukaMode={bukaMode}
                  onSimulasi={simulasi}
                />
              </div>
            ) : (
              <div className="flex min-h-[360px] flex-col items-center justify-center rounded-3xl border border-dashed border-slate-200 bg-white p-10 text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-500">
                  <Inbox className="h-5 w-5" />
                </div>
                <p className="mt-3 text-sm font-semibold text-slate-800">
                  Detail Laporan Ditutup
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
            akun={akun}
            onBukaMode={bukaMode}
            onSimulasi={simulasi}
          />
        )}
        {formModal}
      </Modal>

      {/* Modal form aksi saat di Desktop / iPad */}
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
