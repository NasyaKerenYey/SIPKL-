import { useReducer, useState } from "react";
import { Flag, Info } from "lucide-react";
import MentorLayout from "../../layout/MentorLayout";
import {
  Badge,
  EmptyState,
  Modal,
  formatWaktu,
  inputClass,
  SelectField,
} from "../../mentor/ui";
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
  "Disetujui admin": "emerald",
  "Ditolak admin": "rose",
  Selesai: "emerald",
};

const KETERANGAN = {
  Baru: (l) => `Menunggu ${l.guruNama} menghubungi siswa.`,
  "Perlu data tambahan": () =>
    "Guru pembimbing meminta data tambahan dari kamu.",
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
  const laporan = listLaporan(mentor.id);

  const [form, setForm] = useState({
    penempatanId: "",
    jenis: "Masalah",
    uraian: "",
  });
  const [tambah, setTambah] = useState(null); // laporan yang akan ditambah datanya
  const [teks, setTeks] = useState("");
  const [submitting, setSubmitting] = useState(false);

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
          "error",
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
          res.message ?? LAPORAN_ERRORS[res.reason] ?? "Gagal mengirim data tambahan.",
          "error",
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
      toastEl={toastEl}
    >
      <div className="flex items-start gap-2 bg-amber-50 border border-amber-100 rounded-2xl p-3 text-[11px] text-amber-900">
        <Info className="w-4 h-4 shrink-0 mt-0.5" />
        <p>
          Mentor tidak bisa menghentikan siswa sendiri. Laporan masuk ke guru
          pembimbing, guru menghubungi siswa dan memberi rekomendasi, lalu admin
          memutuskan.
        </p>
      </div>

      {/* FORM LAPORAN */}
      <section className="bg-white p-4 sm:p-6 rounded-2xl sm:rounded-3xl shadow-xs border border-slate-100">
        <h2 className="text-sm font-bold text-slate-900 mb-4">
          Buat laporan baru
        </h2>
        {aktif.length === 0 ? (
          <p className="text-xs text-slate-500">
            Tidak ada siswa aktif yang bisa dilaporkan.
          </p>
        ) : (
          <form onSubmit={kirim} noValidate className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label
                  htmlFor="siswa"
                  className="block text-[11px] font-bold text-slate-500"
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
                  className="block text-[11px] font-bold text-slate-500"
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
                className="block text-[11px] font-bold text-slate-500"
              >
                Uraian (minimal 10 karakter)
              </label>
              <textarea
                id="uraian"
                rows={4}
                value={form.uraian}
                onChange={(e) => setForm({ ...form, uraian: e.target.value })}
                placeholder="Jelaskan kejadiannya: apa, kapan, dan seberapa sering."
                className={inputClass(false)}
              />
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={submitting}
                className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-bold active:scale-95 transition-transform cursor-pointer disabled:opacity-50"
              >
                {submitting ? "Mengirim..." : "Kirim ke guru"}
              </button>
            </div>
          </form>
        )}
      </section>

      {/* RIWAYAT LAPORAN */}
      <section className="space-y-4">
        <h2 className="text-sm sm:text-base font-bold text-slate-900">
          Laporan saya
        </h2>

        {laporan.length === 0 && (
          <EmptyState icon={Flag} title="Belum ada laporan" />
        )}

        {laporan.map((l) => (
          <article
            key={l.id}
            className="bg-white p-4 sm:p-6 rounded-2xl sm:rounded-3xl shadow-xs border border-slate-100 space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-slate-800 min-w-0 break-words">
                {l.jenis === "Penghentian"
                  ? "Pengajuan penghentian"
                  : "Masalah"}{" "}
                &bull; {l.siswa.nama}
              </span>
              <Badge tone={TONE[l.status]}>{l.status}</Badge>
            </div>

            <p className="text-xs text-slate-700 whitespace-pre-wrap break-words">
              {l.uraian}
            </p>
            <p className="text-[11px] text-slate-400">
              Dikirim {formatWaktu(l.dibuat)}
            </p>

            <div className="bg-slate-50 rounded-2xl p-3 text-[11px] text-slate-600 space-y-1 break-words">
              <p className="font-bold text-slate-700">
                {KETERANGAN[l.status](l)}
              </p>
              {l.catatanGuru && <p>Catatan guru: {l.catatanGuru}</p>}
              {l.catatanAdmin && <p>Catatan admin: {l.catatanAdmin}</p>}
            </div>

            {l.status === "Perlu data tambahan" && (
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => setTambah(l)}
                  className="w-full sm:w-auto px-4 py-2.5 sm:py-2 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-bold active:scale-95 transition-transform cursor-pointer"
                >
                  Kirim data tambahan
                </button>
              </div>
            )}

            {/* Hanya saat development: meniru tindakan guru/admin untuk mencoba tampilan tiap status */}
            {import.meta.env.DEV && !isDbMentor(mentor.id) && (
              <div className="border-t border-dashed border-slate-200 pt-3 flex flex-wrap items-center gap-2 text-[11px] text-slate-400">
                <span>Simulasi guru/admin (dev):</span>
                <SelectField
                  value={l.status}
                  onChange={(val) => {
                    devSetStatusLaporan(l.id, val);
                    refresh();
                  }}
                  options={STATUS_DEV.map((s) => ({ value: s, label: s }))}
                  className="w-full sm:w-auto"
                />
              </div>
            )}
          </article>
        ))}
      </section>

      {tambah && (
        <Modal
          title="Kirim data tambahan"
          onClose={() => {
            setTambah(null);
            setTeks("");
          }}
        >
          <div className="space-y-4">
            <p className="text-xs text-slate-600">
              Permintaan guru:{" "}
              <span className="font-bold">{tambah.catatanGuru}</span>
            </p>
            <textarea
              rows={4}
              value={teks}
              onChange={(e) => setTeks(e.target.value)}
              className={inputClass(false)}
              placeholder="Tulis data yang diminta guru."
            />
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => {
                  setTambah(null);
                  setTeks("");
                }}
                className="flex-1 min-h-11 px-4 py-2.5 rounded-xl border border-slate-300 text-xs font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={kirimTambahan}
                className="flex-1 min-h-11 px-4 py-2.5 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-bold active:scale-95 transition-transform cursor-pointer"
              >
                Kirim
              </button>
            </div>
          </div>
        </Modal>
      )}
    </MentorLayout>
  );
}
