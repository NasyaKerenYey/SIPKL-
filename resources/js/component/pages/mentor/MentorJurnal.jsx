import { useReducer, useState } from "react";
import { useSearchParams } from '../../../utils/router';
import { Calendar, CheckCheck, CheckCircle2, FileText, Info, Lock } from "lucide-react";
import MentorLayout from "../../layout/MentorLayout";
import {
  Badge,
  EmptyState,
  Modal,
  formatTanggal,
  formatWaktu,
  inputClass,
  SelectField,
} from "../../mentor/ui";
import useToast from "../../../hooks/useToast";
import { getCurrentMentor } from "../../../utils/mentorAuth";
import {
  JURNAL_ERRORS,
  approveJurnal,
  bulkApproveJurnal,
  listJurnal,
  listPenempatan,
  useMentorLiveSync,
} from "../../../utils/mentorData";

function Row({ label, bold = false, children }) {
  return (
    <div>
      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
        {label}
      </span>
      <p
        className={`mt-0.5 break-words ${bold ? "font-bold text-slate-800" : "text-slate-600"}`}
      >
        {children}
      </p>
    </div>
  );
}

const SEGMENT = (active) =>
  `min-h-9 px-3.5 py-1.5 rounded-full text-xs font-semibold cursor-pointer transition-colors inline-flex items-center justify-center whitespace-nowrap border ${
    active
      ? "bg-emerald-800 border-emerald-800 text-white"
      : "bg-white border-slate-300 text-slate-600 hover:bg-slate-50"
  }`;

export default function MentorJurnal() {
  const mentor = getCurrentMentor();
  useMentorLiveSync(mentor?.id);
  const [, refresh] = useReducer((x) => x + 1, 0);
  const [params, setParams] = useSearchParams();
  const { toastEl, showToast } = useToast();

  const [tipe, setTipe] = useState("semua"); // semua | harian | project
  const [status, setStatus] = useState("Menunggu"); // Menunggu | Disetujui | semua
  const [target, setTarget] = useState(null);
  const [catatan, setCatatan] = useState("");
  const [galeri, setGaleri] = useState(null);
  const [submittingBulk, setSubmittingBulk] = useState(false);

  const siswaFilter = params.get("siswa") ?? "";
  const penempatan = listPenempatan(mentor.id);
  const semua = listJurnal(mentor.id);

  const diSiswa = semua.filter(
    (j) => !siswaFilter || j.penempatanId === siswaFilter,
  );
  const filtered = diSiswa.filter(
    (j) =>
      (tipe === "semua" || j.tipe === tipe) &&
      (status === "semua" || j.status === status),
  );
  const jumlahMenunggu = diSiswa.filter((j) => j.status === "Menunggu").length;
  const pendingFiltered = filtered.filter(
    (j) => j.status === "Menunggu" && !j.penempatan.terkunci,
  );

  const handleBulkVerify = async () => {
    if (pendingFiltered.length === 0 || submittingBulk) return;
    setSubmittingBulk(true);
    try {
      const { berhasil, gagal } = await bulkApproveJurnal(
        mentor.id,
        pendingFiltered,
      );
      if (berhasil > 0 && gagal === 0) {
        showToast(`${berhasil} jurnal berhasil diverifikasi dan dikunci.`);
      } else if (berhasil > 0 && gagal > 0) {
        showToast(
          `${berhasil} jurnal diverifikasi, ${gagal} gagal diproses.`,
          "error",
        );
      } else {
        showToast("Gagal memverifikasi jurnal.", "error");
      }
      refresh();
    } finally {
      setSubmittingBulk(false);
    }
  };

  const closeApprove = () => {
    setTarget(null);
    setCatatan("");
  };

  const confirmApprove = async () => {
    const res = await approveJurnal(mentor.id, {
      tipe: target.tipe,
      id: target.id,
      catatan,
      versi: target.updatedAt,
    });
    if (res.ok) showToast("Jurnal disetujui dan sekarang terkunci.");
    else
      showToast(
        JURNAL_ERRORS[res.reason] ?? "Gagal menyetujui jurnal.",
        "error",
      );
    closeApprove();
    refresh();
  };

  return (
    <MentorLayout
      title="Jurnal Siswa"
      subtitle="Baca jurnal siswa lalu setujui. Jurnal tidak bisa ditolak, dan setelah disetujui langsung terkunci."
      toastEl={toastEl}
    >
      {/* FILTER */}
      <section className="flex flex-col lg:flex-row lg:flex-wrap lg:items-center gap-3.5 pt-1">
        <SelectField
          value={siswaFilter}
          onChange={(val) =>
            setParams(val ? { siswa: val } : {})
          }
          options={[
            { value: "", label: "Semua siswa" },
            ...penempatan.map((p) => ({
              value: p.id,
              label: `${p.siswa.nama}${p.terkunci ? " (riwayat)" : ""}`,
            })),
          ]}
          aria-label="Filter siswa"
          className="w-full sm:max-w-sm lg:w-auto lg:max-w-[220px]"
        />

        <span className="hidden lg:block h-6 w-px bg-slate-200/80" aria-hidden="true" />

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            className={SEGMENT(tipe === "semua")}
            onClick={() => setTipe("semua")}
          >
            Semua jenis
          </button>
          <button
            type="button"
            className={SEGMENT(tipe === "harian")}
            onClick={() => setTipe("harian")}
          >
            Harian
          </button>
          <button
            type="button"
            className={SEGMENT(tipe === "project")}
            onClick={() => setTipe("project")}
          >
            Project
          </button>
        </div>

        <span className="hidden lg:block h-6 w-px bg-slate-200/80" aria-hidden="true" />

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            className={SEGMENT(status === "Menunggu")}
            onClick={() => setStatus("Menunggu")}
          >
            Menunggu ({jumlahMenunggu})
          </button>
          <button
            type="button"
            className={SEGMENT(status === "Disetujui")}
            onClick={() => setStatus("Disetujui")}
          >
            Disetujui
          </button>
          <button
            type="button"
            className={SEGMENT(status === "semua")}
            onClick={() => setStatus("semua")}
          >
            Semua status
          </button>
        </div>

        {pendingFiltered.length > 0 && (
          <button
            type="button"
            disabled={submittingBulk}
            onClick={handleBulkVerify}
            className="w-full sm:w-auto lg:ml-auto px-3.5 py-2 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 shadow-xs cursor-pointer disabled:opacity-50 shrink-0"
          >
            <CheckCheck className="w-4 h-4" />
            <span>
              {submittingBulk
                ? "Memverifikasi..."
                : `Verifikasi Semua (${pendingFiltered.length})`}
            </span>
          </button>
        )}
      </section>

      {/* DAFTAR JURNAL */}
      <section className="mt-6 sm:mt-7 pt-5 border-t border-slate-200/70 space-y-5">
        {filtered.length === 0 && (
          <EmptyState
            icon={FileText}
            title={
              status === "Menunggu"
                ? "Tidak ada jurnal yang menunggu"
                : "Belum ada jurnal"
            }
            text="Jurnal baru dari siswa akan muncul di sini."
          />
        )}

        {filtered.map((j) => {
          const disetujui = j.status === "Disetujui";
          const bisaDisetujui = !disetujui && !j.penempatan.terkunci;
          return (
            <article
              key={`${j.tipe}-${j.id}`}
              className="bg-white p-4 sm:p-6 rounded-2xl sm:rounded-3xl shadow-xs border border-slate-100 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2 min-w-0">
                  <Calendar className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span className="text-xs font-bold text-slate-800">
                    {formatTanggal(j.tanggal)}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <Badge tone="slate">
                    {j.tipe === "project" ? "Project" : "Harian"}
                  </Badge>
                  <Badge tone={disetujui ? "emerald" : "amber"}>
                    {j.status}
                  </Badge>
                </div>
              </div>

              <p className="text-xs font-bold text-emerald-800 break-words">
                {j.penempatan.siswa.nama}{" "}
                <span className="font-medium text-slate-400">
                  &bull; {j.penempatan.siswa.kelas}
                </span>
              </p>

              {j.tipe === "harian" ? (
                <Row label="Uraian Pekerjaan / Rutinitas :">{j.uraian}</Row>
              ) : (
                <div className="space-y-3 text-xs">
                  <Row label="Nama Pekerjaan / Project :" bold>
                    {j.namaProject}
                  </Row>
                  <Row label="Perencanaan Kegiatan :">{j.perencanaan}</Row>
                  <Row label="Catatan Instruktur :">{j.catatanInstruktur}</Row>
                  <Row label="Pelaksanaan Kegiatan / Hasil :">
                    {j.pelaksanaan}
                  </Row>
                  {j.fotos.length > 0 ? (
                    <div className="space-y-2">
                      <div className="flex flex-wrap gap-2">
                        {j.fotos.slice(0, 4).map((f, i) => (
                          <img
                            key={f.id}
                            src={f.url}
                            alt={`Foto ${i + 1}`}
                            className="w-14 h-14 rounded-xl object-cover border border-slate-200"
                          />
                        ))}
                      </div>
                      <button
                        type="button"
                        onClick={() => setGaleri(j)}
                        className="text-[11px] font-bold text-emerald-600 hover:text-emerald-700 cursor-pointer"
                      >
                        See All ({j.fotos.length}) &gt;
                      </button>
                    </div>
                  ) : (
                    <span className="text-[11px] text-slate-400">
                      Tidak ada foto
                    </span>
                  )}
                </div>
              )}

              {/* STATUS & AKSI */}
              {disetujui ? (
                <div className="bg-emerald-50 border border-emerald-100 rounded-2xl p-3 text-[11px] text-emerald-900 space-y-1 break-words">
                  <p className="font-bold flex flex-wrap items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>Disetujui {formatWaktu(j.disetujuiPada)}</span>
                    <Lock className="w-3 h-3 ml-0.5 text-emerald-700 shrink-0" />
                  </p>
                  {j.catatanMentor && <p>Catatan kamu: {j.catatanMentor}</p>}
                </div>
              ) : bisaDisetujui ? (
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => setTarget(j)}
                    className="w-full sm:w-auto px-4 py-2.5 sm:py-2 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-bold active:scale-95 transition-transform cursor-pointer"
                  >
                    Setujui
                  </button>
                </div>
              ) : (
                <p className="text-[11px] text-slate-400 flex items-center gap-1">
                  <Lock className="w-3 h-3 shrink-0" /> Periode PKL siswa ini sudah
                  berakhir, jurnal tidak bisa disetujui lagi.
                </p>
              )}
            </article>
          );
        })}
      </section>

      {/* MODAL SETUJUI */}
      {target && (
        <Modal title="Setujui jurnal" onClose={closeApprove}>
          <div className="space-y-4">
            <div className="bg-slate-50 rounded-2xl p-3 text-xs text-slate-700 space-y-1">
              <p className="font-bold">
                {target.penempatan.siswa.nama} &bull;{" "}
                {formatTanggal(target.tanggal)}
              </p>
              <p className="break-words">
                {target.tipe === "project" ? target.pelaksanaan : target.uraian}
              </p>
            </div>

            <div className="flex items-start gap-2 bg-amber-50 border border-amber-100 rounded-2xl p-3 text-[11px] text-amber-900">
              <Info className="w-4 h-4 shrink-0 mt-0.5" />
              <p>
                Setelah disetujui, jurnal langsung terkunci dan tidak bisa
                diubah oleh siapa pun, termasuk siswa.
              </p>
            </div>

            <div className="space-y-1.5">
              <label className="block text-[11px] font-bold text-slate-500">
                Catatan untuk siswa (opsional)
              </label>
              <textarea
                rows={3}
                value={catatan}
                onChange={(e) => setCatatan(e.target.value)}
                className={inputClass(false)}
              />
            </div>

            <div className="flex gap-3 pt-1">
              <button
                type="button"
                onClick={closeApprove}
                className="flex-1 min-h-11 px-4 py-2.5 rounded-xl border border-slate-300 text-xs font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={confirmApprove}
                className="flex-1 min-h-11 px-4 py-2.5 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-bold active:scale-95 transition-transform cursor-pointer"
              >
                Ya, setujui
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* MODAL GALERI */}
      {galeri && (
        <Modal
          title={`Dokumentasi - ${formatTanggal(galeri.tanggal)}`}
          onClose={() => setGaleri(null)}
          wide
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {galeri.fotos.map((f, i) => (
              <img
                key={f.id}
                src={f.url}
                alt={`Foto ${i + 1}`}
                className="w-full rounded-2xl border border-slate-200"
              />
            ))}
          </div>
        </Modal>
      )}
    </MentorLayout>
  );
}
