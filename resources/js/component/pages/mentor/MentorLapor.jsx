import { useReducer, useState } from "react";
import { Flag, Info } from "lucide-react";
import MentorLayout from "../../layout/MentorLayout";
import { Badge, btnCls, Card, EmptyState } from "../../guru/ui";
import { formatWaktu, Modal, SelectField } from "../../mentor/ui";
import useToast from "../../../hooks/useToast";
import { getCurrentMentor } from "../../../utils/mentorAuth";
import {
  LAPORAN_ERRORS,
  createLaporan,
  devSetStatusLaporan,
  isDbMentor,
  kirimDataTambahan,
  listLaporan,
  listPenempatan,
  useMentorLiveSync,
} from "../../../utils/mentorData";

// Alur: Mentor melapor -> Guru menghubungi siswa & merekomendasikan -> Admin memutuskan.
const TONE = {
  Baru: "amber",
  "Perlu data tambahan": "slate",
  "Menunggu admin": "amber",
  "Disetujui admin": "green",
  "Ditolak admin": "red",
  Selesai: "green",
};

const KETERANGAN = {
  Baru: (l) => `Menunggu ${l.guruNama} menghubungi siswa.`,
  "Perlu data tambahan": () =>
    "Guru pembimbing meminta data tambahan dari Anda.",
  "Menunggu admin": (l) =>
    `Guru merekomendasikan: ${l.rekomendasi}. Menunggu keputusan admin.`,
  "Disetujui admin": () => "Admin menyetujui laporan ini.",
  "Ditolak admin": () => "Admin menolak laporan ini.",
  Selesai: () => "Laporan sudah ditindaklanjuti.",
};

const STATUS_DEV = Object.keys(TONE);

export default function MentorLapor() {
  const mentor = getCurrentMentor();
  useMentorLiveSync(mentor?.id);
  const [, refresh] = useReducer((x) => x + 1, 0);
  const { toastEl, showToast } = useToast();

  const aktif = listPenempatan(mentor.id).filter((p) => !p.terkunci);
  const semuaLaporan = listLaporan(mentor.id);

  const [cari, setCari] = useState("");
  const [form, setForm] = useState({
    penempatanId: "",
    jenis: "Masalah",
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
      return showToast("Pilih siswa yang dilaporkan.", "error");
    setSubmitting(true);
    try {
      const res = await createLaporan(mentor.id, form);
      if (!res.ok)
        return showToast(
          res.message ?? LAPORAN_ERRORS[res.reason] ?? "Gagal mengirim laporan.",
          "error"
        );
      setForm({ penempatanId: "", jenis: "Masalah", uraian: "" });
      showToast("Laporan terkirim ke guru pembimbing.");
      refresh();
    } finally {
      setSubmitting(false);
    }
  };

  const kirimTambahan = async () => {
    setSubmitting(true);
    try {
      const res = await kirimDataTambahan(mentor.id, tambah.id, teks);
      if (res.ok) showToast("Data tambahan terkirim ke guru.");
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
    <MentorLayout
      title="Lapor ke Guru"
      subtitle="Laporkan masalah atau ajukan penghentian siswa. Keputusan akhir ada di admin sekolah."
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
            Mentor tidak bisa menghentikan siswa sendiri. Laporan masuk ke guru
            pembimbing, guru menghubungi siswa dan memberi rekomendasi, lalu
            admin memutuskan.
          </p>
        </div>

        {/* FORM LAPORAN */}
        <section className="space-y-4 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs sm:p-5">
          <h2 className="text-sm font-bold text-slate-900">
            Buat laporan baru
          </h2>
          {aktif.length === 0 ? (
            <p className="text-xs font-medium text-slate-500">
              Tidak ada siswa aktif yang bisa dilaporkan.
            </p>
          ) : (
            <form onSubmit={kirim} noValidate className="space-y-4">
              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label
                    htmlFor="siswa"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    Siswa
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
                  <label
                    htmlFor="jenis"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    Jenis laporan
                  </label>
                  <SelectField
                    id="jenis"
                    value={form.jenis}
                    onChange={(val) => setForm({ ...form, jenis: val })}
                    options={[
                      { value: "Masalah", label: "Masalah" },
                      { value: "Penghentian", label: "Pengajuan penghentian" },
                    ]}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="uraian"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Uraian (minimal 10 karakter)
                </label>
                <textarea
                  id="uraian"
                  rows={4}
                  value={form.uraian}
                  onChange={(e) => setForm({ ...form, uraian: e.target.value })}
                  placeholder="Jelaskan kejadiannya: apa, kapan, dan seberapa sering."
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
                  {submitting ? "Mengirim..." : "Kirim ke guru"}
                </button>
              </div>
            </form>
          )}
        </section>

        {/* RIWAYAT LAPORAN */}
        <section className="space-y-3.5">
          <h2 className="text-sm font-bold text-slate-900 sm:text-base">
            Laporan saya
          </h2>

          {semuaLaporan.length === 0 ? (
            <Card className="p-6 sm:p-8">
              <EmptyState
                icon={Flag}
                title="Belum ada laporan"
                desc="Laporan kendala atau pengajuan yang Anda kirim ke guru pembimbing akan tampil di sini."
              />
            </Card>
          ) : laporan.length === 0 ? (
            <Card className="p-6 sm:p-8">
              <EmptyState
                title="Laporan tidak ditemukan"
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
                    <span className="min-w-0 text-sm font-bold text-slate-900 break-words">
                      {l.jenis === "Penghentian"
                        ? "Pengajuan penghentian"
                        : "Masalah"}{" "}
                      &bull; {l.siswa.nama}
                    </span>
                    <Badge tone={TONE[l.status] || "slate"} upper>
                      {l.status}
                    </Badge>
                  </div>

                  <p className="text-xs font-medium leading-relaxed text-slate-700 whitespace-pre-wrap break-words">
                    {l.uraian}
                  </p>
                  <p className="text-[11px] font-medium text-slate-400">
                    Dikirim {formatWaktu(l.dibuat)}
                  </p>

                  <div className="space-y-1 rounded-2xl border border-slate-200/70 bg-slate-50/80 p-3.5 text-xs text-slate-600 break-words">
                    <p className="font-bold text-slate-800">
                      {KETERANGAN[l.status]?.(l) || l.status}
                    </p>
                    {l.catatanGuru && (
                      <p className="font-medium">
                        Catatan guru: {l.catatanGuru}
                      </p>
                    )}
                    {l.catatanAdmin && (
                      <p className="font-medium">
                        Catatan admin: {l.catatanAdmin}
                      </p>
                    )}
                  </div>

                  {l.status === "Perlu data tambahan" && (
                    <div className="flex justify-end border-t border-slate-100 pt-3">
                      <button
                        type="button"
                        onClick={() => setTambah(l)}
                        className={btnCls(
                          "primary",
                          "h-9 w-full sm:w-auto px-4 cursor-pointer"
                        )}
                      >
                        Kirim data tambahan
                      </button>
                    </div>
                  )}

                  {import.meta.env.DEV && !isDbMentor(mentor.id) && (
                    <div className="flex flex-wrap items-center gap-2 border-t border-dashed border-slate-200 pt-3 text-[11px] font-medium text-slate-400">
                      <span>Simulasi guru/admin (dev):</span>
                      <SelectField
                        value={l.status}
                        onChange={(val) => {
                          devSetStatusLaporan(l.id, val);
                          refresh();
                        }}
                        options={STATUS_DEV.map((s) => ({
                          value: s,
                          label: s,
                        }))}
                        className="w-full sm:w-auto"
                      />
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
          title="Kirim data tambahan"
          onClose={() => {
            setTambah(null);
            setTeks("");
          }}
        >
          <div className="space-y-4">
            <div className="rounded-2xl border border-slate-200/70 bg-slate-50/80 p-3.5 text-xs text-slate-700">
              <p className="font-medium">
                Permintaan guru:{" "}
                <span className="font-bold text-slate-900">
                  {tambah.catatanGuru}
                </span>
              </p>
            </div>
            <textarea
              rows={4}
              value={teks}
              onChange={(e) => setTeks(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-xs font-medium text-slate-800 placeholder:text-slate-400 transition focus:border-emerald-400 focus:bg-white focus:outline-none"
              placeholder="Tulis data atau penjelasan yang diminta guru."
            />
            <div className="flex gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => {
                  setTambah(null);
                  setTeks("");
                }}
                className={btnCls("secondary", "h-10 flex-1 cursor-pointer")}
              >
                Batal
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={kirimTambahan}
                className={btnCls(
                  "primary",
                  "h-10 flex-1 cursor-pointer disabled:opacity-50"
                )}
              >
                {submitting ? "Mengirim..." : "Kirim"}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </MentorLayout>
  );
}