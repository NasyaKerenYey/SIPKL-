import { useReducer, useState } from "react";
import { Flag, Info } from "lucide-react";
import PerusahaanLayout from "../../layout/PerusahaanLayout";
import { Badge, btnCls, Card, EmptyState } from "../../guru/ui";
import { formatWaktu, Modal, SelectField } from "../../mentor/ui";
import useToast from "../../../hooks/useToast";
import { getPerusahaanSession } from "../../../utils/perusahaanAuth";
import {
  LAPORAN_ERRORS,
  createLaporan,
  kirimDataTambahan,
  listLaporan,
  listPenempatan,
  usePerusahaanLiveSync,
} from "../../../utils/perusahaanData";

const TONE = {
  Baru: "amber",
  "Perlu data tambahan": "slate",
  "Menunggu admin": "amber",
  "Disetujui admin": "green",
  "Ditolak admin": "red",
  Selesai: "green",
};

const KETERANGAN = {
  Baru: (l) => `Menunggu ${l.guruNama} meninjau pengajuan dan menghubungi siswa.`,
  "Perlu data tambahan": () =>
    "Guru pembimbing meminta data tambahan dari perusahaan.",
  "Menunggu admin": (l) =>
    `Guru merekomendasikan: ${l.rekomendasi || "-"}. Menunggu keputusan admin.`,
  "Disetujui admin": () => "Admin menyetujui pengajuan penghentian PKL ini.",
  "Ditolak admin": () => "Admin menolak pengajuan penghentian PKL ini.",
  Selesai: () => "Pengajuan sudah ditindaklanjuti.",
};

export default function PerusahaanLapor() {
  const akun = getPerusahaanSession();
  usePerusahaanLiveSync(akun?.id);
  const [, refresh] = useReducer((x) => x + 1, 0);
  const { toastEl, showToast } = useToast();

  const aktif = listPenempatan().filter((p) => !p.terkunci);
  const semuaLaporan = listLaporan();

  const [cari, setCari] = useState("");
  const [form, setForm] = useState({
    penempatanId: "",
    jenis: "Penghentian",
    uraian: "",
  });
  const [tambah, setTambah] = useState(null);
  const [teks, setTeks] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const q = cari.trim().toLowerCase();
  const laporan = semuaLaporan.filter(
    (l) =>
      !q ||
      [l.siswa?.nama, l.jenis, l.status, l.uraian]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q))
  );

  const kirim = async (e) => {
    e.preventDefault();
    if (!form.penempatanId)
      return showToast("Pilih siswa yang diajukan penghentian PKL.", "error");
    setSubmitting(true);
    try {
      const res = await createLaporan({ ...form, jenis: "Penghentian" });
      if (!res.ok)
        return showToast(
          res.message ?? LAPORAN_ERRORS[res.reason] ?? "Gagal mengirim pengajuan.",
          "error"
        );
      setForm({ penempatanId: "", jenis: "Penghentian", uraian: "" });
      showToast("Pengajuan penghentian PKL terkirim ke guru pembimbing.");
      refresh();
    } finally {
      setSubmitting(false);
    }
  };

  const kirimTambahan = async () => {
    if (!tambah) return;
    setSubmitting(true);
    try {
      const res = await kirimDataTambahan(tambah.id, teks);
      if (res.ok) showToast("Data tambahan terkirim ke guru pembimbing.");
      else
        showToast(
          res.message ??
            LAPORAN_ERRORS[res.reason] ??
            "Gagal mengirim data tambahan.",
          "error"
        );
      setTambah(null);
      setTeks("");
      refresh();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PerusahaanLayout
      title="Pengajuan Penghentian PKL"
      subtitle="Ajukan penghentian penempatan PKL siswa ke guru pembimbing. Keputusan akhir ditetapkan oleh admin sekolah."
      searchValue={cari}
      onSearchChange={setCari}
      toastEl={toastEl}
    >
      <div className="space-y-5">
        <div
          role="status"
          className="flex items-start gap-3 rounded-2xl border border-amber-200/80 bg-amber-50/80 px-4 py-3 text-xs text-amber-950 shadow-2xs"
        >
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
          <p className="font-medium leading-relaxed">
            Fitur ini dikhususkan untuk{" "}
            <span className="font-bold">pengajuan penghentian penempatan PKL</span>{" "}
            (kendala ringan sehari-hari dapat diselesaikan langsung di lapangan).
            Perusahaan tidak dapat menghentikan penempatan secara sepihak—pengajuan
            akan ditinjau guru pembimbing lalu diputuskan oleh admin sekolah.
          </p>
        </div>

        {/* FORM PENGAJUAN PENGHENTIAN */}
        <section className="space-y-4 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs sm:p-5">
          <h2 className="text-sm font-bold text-slate-900">
            Buat pengajuan penghentian PKL
          </h2>
          {aktif.length === 0 ? (
            <p className="text-xs font-medium text-slate-500">
              Tidak ada siswa aktif yang dapat diajukan penghentian.
            </p>
          ) : (
            <form onSubmit={kirim} noValidate className="space-y-4">
              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label
                    htmlFor="siswa"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    Siswa PKL
                  </label>
                  <SelectField
                    id="siswa"
                    value={form.penempatanId}
                    onChange={(val) =>
                      setForm({ ...form, penempatanId: val })
                    }
                    options={[
                      { value: "", label: "Pilih siswa" },
                      ...aktif.map((p) => ({
                        value: p.id,
                        label: p.siswa.nama,
                      })),
                    ]}
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700">
                    Jenis Pengajuan
                  </label>
                  <div className="flex h-10 items-center rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-xs font-semibold text-slate-700">
                    Pengajuan Penghentian PKL
                  </div>
                </div>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="uraian"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Alasan &amp; kronologi penghentian (minimal 10 karakter)
                </label>
                <textarea
                  id="uraian"
                  rows={4}
                  value={form.uraian}
                  onChange={(e) => setForm({ ...form, uraian: e.target.value })}
                  placeholder="Jelaskan alasan pengajuan penghentian PKL beserta kronologi kejadiannya."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-xs font-medium text-slate-800 placeholder:text-slate-400 transition focus:border-emerald-400 focus:bg-white focus:outline-none"
                />
              </div>

              <div className="flex justify-end pt-1">
                <button
                  type="submit"
                  disabled={submitting}
                  className={btnCls(
                    "primary",
                    "h-9 w-full sm:w-auto px-4 cursor-pointer disabled:opacity-50"
                  )}
                >
                  {submitting ? "Mengirim..." : "Kirim pengajuan ke guru"}
                </button>
              </div>
            </form>
          )}
        </section>

        {/* RIWAYAT PENGAJUAN */}
        <section className="space-y-3.5">
          <h2 className="text-sm font-bold text-slate-900 sm:text-base">
            Riwayat pengajuan penghentian
          </h2>

          {semuaLaporan.length === 0 ? (
            <Card className="p-6 sm:p-8">
              <EmptyState
                icon={Flag}
                title="Belum ada pengajuan penghentian"
                desc="Pengajuan penghentian PKL yang Anda kirim ke guru pembimbing akan tampil di sini."
              />
            </Card>
          ) : laporan.length === 0 ? (
            <Card className="p-6 sm:p-8">
              <EmptyState
                title="Data tidak ditemukan"
                desc="Ubah kata kunci pencarian Anda."
              />
            </Card>
          ) : (
            <div className="space-y-4">
              {laporan.map((l) => (
                <article
                  key={l.id}
                  className="space-y-3.5 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs transition hover:border-slate-300/90 sm:p-5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="min-w-0 text-xs font-bold text-slate-900 break-words">
                      {l.siswa?.nama} &bull; Pengajuan Penghentian PKL
                    </span>
                    <Badge tone={TONE[l.status] || "slate"} upper>
                      {l.status}
                    </Badge>
                  </div>

                  <p className="whitespace-pre-line text-xs font-medium leading-relaxed text-slate-600 break-words">
                    {l.uraian}
                  </p>

                  <p className="text-[11px] font-medium text-slate-400">
                    {(KETERANGAN[l.status] || (() => ""))(l)} &bull; Dikirim{" "}
                    {formatWaktu(l.dibuat)}
                  </p>

                  {l.catatanGuru && (
                    <div className="rounded-xl border border-sky-200/70 bg-sky-50/70 px-3.5 py-2.5 text-xs text-sky-900 break-words">
                      <span className="font-bold">Catatan Guru:</span>{" "}
                      {l.catatanGuru}
                    </div>
                  )}

                  {l.catatanAdmin && (
                    <div className="rounded-xl border border-emerald-200/70 bg-emerald-50/70 px-3.5 py-2.5 text-xs text-emerald-900 break-words">
                      <span className="font-bold">Keputusan Admin:</span>{" "}
                      {l.catatanAdmin}
                    </div>
                  )}

                  {l.status === "Perlu data tambahan" && (
                    <div className="flex justify-end pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          setTambah(l);
                          setTeks("");
                        }}
                        className={btnCls("primary", "h-9 px-4 cursor-pointer")}
                      >
                        Kirim data tambahan
                      </button>
                    </div>
                  )}
                </article>
              ))}
            </div>
          )}
        </section>
      </div>

      {tambah && (
        <Modal
          title="Kirim data tambahan ke guru"
          onClose={() => setTambah(null)}
        >
          <div className="space-y-4">
            <p className="text-xs font-medium text-slate-600">
              Tambahkan rincian kronologi untuk pengajuan penghentian{" "}
              <span className="font-bold text-slate-900">
                {tambah.siswa?.nama}
              </span>
              .
            </p>
            <textarea
              rows={4}
              value={teks}
              onChange={(e) => setTeks(e.target.value)}
              placeholder="Tuliskan keterangan tambahan..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-xs font-medium text-slate-800 placeholder:text-slate-400 focus:border-emerald-400 focus:bg-white focus:outline-none"
            />
            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={() => setTambah(null)}
                className={btnCls("secondary", "h-10 flex-1 cursor-pointer")}
              >
                Batal
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={kirimTambahan}
                className={btnCls("primary", "h-10 flex-1 cursor-pointer")}
              >
                {submitting ? "Mengirim..." : "Kirim"}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </PerusahaanLayout>
  );
}
