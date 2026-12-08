import { useReducer, useState } from "react";
import { useSearchParams } from "../../../utils/router";
import {
  Calendar,
  CheckCheck,
  CheckCircle2,
  FileText,
  Info,
  Lock,
} from "lucide-react";
import PerusahaanLayout from "../../layout/PerusahaanLayout";
import AvatarSiswa from "../../ui/AvatarSiswa";
import {
  Badge,
  btnCls,
  Card,
  EmptyState,
  StatusBadge,
} from "../../guru/ui";
import {
  Modal,
  SelectField,
  formatTanggal,
  formatWaktu,
  inputClass,
} from "../../mentor/ui";
import useToast from "../../../hooks/useToast";
import { getPerusahaanSession } from "../../../utils/perusahaanAuth";
import {
  JURNAL_ERRORS,
  approveJurnal,
  bulkApproveJurnal,
  listJurnal,
  listPenempatan,
  usePerusahaanLiveSync,
} from "../../../utils/perusahaanData";

function Row({ label, bold = false, children }) {
  return (
    <div>
      <span className="block text-[11px] font-bold uppercase tracking-wider text-gray-400">
        {label}
      </span>
      <p
        className={`mt-1 text-xs leading-relaxed break-words ${
          bold ? "font-bold text-[#111827]" : "font-medium text-gray-700"
        }`}
      >
        {children}
      </p>
    </div>
  );
}

const TAB_CLS = (active) =>
  `cursor-pointer rounded-lg px-3 py-1.5 text-xs font-bold transition whitespace-nowrap ${
    active
      ? "bg-[#0D3B22] text-[#F5E000] shadow-2xs"
      : "text-gray-500 hover:text-[#111827]"
  }`;

export default function PerusahaanJurnal() {
  const akun = getPerusahaanSession();
  usePerusahaanLiveSync(akun?.id);
  const [, refresh] = useReducer((x) => x + 1, 0);
  const [params, setParams] = useSearchParams();
  const { toastEl, showToast } = useToast();

  const [cari, setCari] = useState("");
  const [tipe, setTipe] = useState("semua");
  const [status, setStatus] = useState("Menunggu");
  const [target, setTarget] = useState(null);
  const [catatan, setCatatan] = useState("");
  const [galeri, setGaleri] = useState(null);
  const [submittingBulk, setSubmittingBulk] = useState(false);

  const penempatan = listPenempatan();
  const siswaId = params.get("siswa") || "";
  const semuaJurnal = listJurnal();

  const q = cari.trim().toLowerCase();
  const filtered = semuaJurnal.filter((j) => {
    if (siswaId && String(j.penempatanId) !== String(siswaId)) return false;
    if (tipe !== "semua" && j.tipe !== tipe) return false;
    if (status !== "semua" && (j.status || "Menunggu") !== status) return false;
    if (q) {
      const hay = [
        j.penempatan?.siswa?.nama,
        j.penempatan?.siswa?.kelas,
        j.uraian,
        j.namaProject,
        j.perencanaan,
        j.pelaksanaan,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const jumlahMenunggu = semuaJurnal.filter(
    (j) =>
      (j.status || "Menunggu") === "Menunggu" &&
      (!siswaId || String(j.penempatanId) === String(siswaId))
  ).length;

  const pendingFiltered = filtered.filter(
    (j) => (j.status || "Menunggu") === "Menunggu" && !j.penempatan?.terkunci
  );

  const handleSelectSiswa = (val) => {
    if (typeof setParams === "function") {
      setParams(val ? { siswa: val } : {});
    } else {
      const url = val
        ? `/perusahaan/jurnal?siswa=${encodeURIComponent(val)}`
        : "/perusahaan/jurnal";
      window.history.replaceState({}, "", url);
    }
  };

  const closeApprove = () => {
    setTarget(null);
    setCatatan("");
  };

  const confirmApprove = async () => {
    if (!target) return;
    const res = await approveJurnal({
      tipe: target.tipe,
      id: target.id,
      catatan,
      versi: target.updatedAt,
    });
    if (res.ok) {
      showToast(`Jurnal ${target.penempatan.siswa.nama} disetujui dan dikunci.`);
      closeApprove();
      refresh();
    } else {
      showToast(
        res.message || JURNAL_ERRORS[res.reason] || "Gagal menyetujui jurnal.",
        "error"
      );
    }
  };

  const handleBulkVerify = async () => {
    if (pendingFiltered.length === 0) return;
    setSubmittingBulk(true);
    try {
      const res = await bulkApproveJurnal(
        pendingFiltered.map((j) => ({ tipe: j.tipe, id: j.id }))
      );
      if (res.ok) {
        showToast(`Berhasil menyetujui ${res.count} jurnal siswa.`);
        refresh();
      } else {
        showToast("Gagal memverifikasi jurnal sekaligus.", "error");
      }
    } finally {
      setSubmittingBulk(false);
    }
  };

  return (
    <PerusahaanLayout
      title="Catatan Jurnal"
      subtitle="Periksa dan setujui jurnal harian maupun jurnal project siswa penempatan di perusahaan."
      searchValue={cari}
      onSearchChange={setCari}
      toastEl={toastEl}
    >
      <div className="space-y-5">
        {/* BAR FILTER */}
        <div className="flex flex-col gap-3 rounded-2xl border border-gray-200/80 border-t-[3px] border-t-[#0D3B22] bg-white p-3.5 sm:p-4 lg:flex-row lg:flex-wrap lg:items-center">
          <div className="w-full sm:w-56">
            <SelectField
              id="filter-siswa-jurnal"
              value={siswaId}
              onChange={handleSelectSiswa}
              options={[
                { value: "", label: "Semua siswa" },
                ...penempatan.map((p) => ({
                  value: p.id,
                  label: p.siswa.nama,
                })),
              ]}
            />
          </div>

          <div className="flex flex-wrap items-center gap-1 self-start rounded-xl border border-gray-200/70 bg-[#F6F7F5] p-1 sm:self-auto">
            {[
              ["semua", "Semua"],
              ["harian", "Harian"],
              ["project", "Project"],
            ].map(([k, lbl]) => (
              <button
                key={k}
                type="button"
                className={TAB_CLS(tipe === k)}
                onClick={() => setTipe(k)}
              >
                {lbl}
              </button>
            ))}
          </div>

          <div className="w-full sm:w-48">
            <SelectField
              id="filter-status-jurnal"
              value={status}
              onChange={setStatus}
              options={[
                { value: "Menunggu", label: `Menunggu (${jumlahMenunggu})` },
                { value: "Disetujui", label: "Disetujui" },
                { value: "semua", label: "Semua status" },
              ]}
            />
          </div>

          {pendingFiltered.length > 0 && (
            <button
              type="button"
              disabled={submittingBulk}
              onClick={handleBulkVerify}
              className={btnCls(
                "primary",
                "h-9 w-full sm:w-auto lg:ml-auto inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 shrink-0"
              )}
            >
              <CheckCheck className="h-4 w-4" />
              <span>
                {submittingBulk
                  ? "Memverifikasi..."
                  : `Verifikasi Semua (${pendingFiltered.length})`}
              </span>
            </button>
          )}
        </div>

        {/* DAFTAR JURNAL */}
        <section className="space-y-4">
          {filtered.length === 0 && (
            <Card className="p-6 sm:p-8">
              <EmptyState
                icon={FileText}
                title={
                  status === "Menunggu"
                    ? "Tidak ada jurnal yang menunggu"
                    : "Belum ada jurnal"
                }
                desc="Jurnal harian dan project dari siswa penempatan akan muncul di sini."
              />
            </Card>
          )}

          {filtered.map((j) => {
            const disetujui = j.status === "Disetujui";
            const bisaDisetujui = !disetujui && !j.penempatan?.terkunci;
            return (
              <article
                key={`${j.tipe}-${j.id}`}
                className="space-y-4 rounded-2xl border border-gray-200/80 border-l-[4px] border-l-[#0D3B22] bg-white p-4 transition hover:border-[#1B5E3A]/40 sm:p-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-100 pb-3">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#0D3B22]/10 text-[#0D3B22]">
                      <Calendar className="h-4 w-4" />
                    </span>
                    <span className="text-xs font-bold text-[#111827]">
                      {formatTanggal(j.tanggal)}
                    </span>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <Badge tone="slate">
                      {j.tipe === "project" ? "Project" : "Harian"}
                    </Badge>
                    <StatusBadge status={j.status || "Menunggu"} />
                  </div>
                </div>

                <div className="flex items-center gap-3 rounded-xl border border-gray-100 bg-[#F6F7F5]/70 px-3.5 py-2.5">
                  <AvatarSiswa
                    nama={j.penempatan?.siswa?.nama || "Siswa PKL"}
                    foto={j.penempatan?.siswa?.foto}
                    className="h-8 w-8 shrink-0 rounded-lg bg-[#0D3B22]/10 text-xs font-extrabold text-[#0D3B22]"
                  />
                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold text-[#111827]">
                      {j.penempatan?.siswa?.nama || "Siswa PKL"}
                    </p>
                    <p className="truncate text-[11px] font-medium text-gray-500">
                      {j.penempatan?.siswa?.kelas || "-"}
                    </p>
                  </div>
                </div>

                {j.tipe === "harian" ? (
                  <Row label="Uraian Pekerjaan / Rutinitas">{j.uraian}</Row>
                ) : (
                  <div className="space-y-3">
                    <Row label="Nama Pekerjaan / Project" bold>
                      {j.namaProject}
                    </Row>
                    <Row label="Perencanaan Kegiatan">{j.perencanaan}</Row>
                    <Row label="Catatan Instruktur">{j.catatanInstruktur}</Row>
                    <Row label="Pelaksanaan Kegiatan / Hasil">
                      {j.pelaksanaan}
                    </Row>
                    {j.fotos.length > 0 ? (
                      <div className="space-y-2 pt-1">
                        <div className="flex flex-wrap gap-2">
                          {j.fotos.slice(0, 4).map((f, i) => (
                            <img
                              key={f.id}
                              src={f.url}
                              alt={`Foto ${i + 1}`}
                              onClick={() => setGaleri(j)}
                              className="h-16 w-16 cursor-pointer rounded-xl border border-gray-200/80 object-cover transition hover:opacity-90"
                            />
                          ))}
                        </div>
                        <button
                          type="button"
                          onClick={() => setGaleri(j)}
                          className="cursor-pointer text-xs font-bold text-[#1B5E3A] hover:underline"
                        >
                          Lihat semua foto ({j.fotos.length}) &rarr;
                        </button>
                      </div>
                    ) : (
                      <span className="block text-[11px] font-medium text-gray-400">
                        Tidak ada dokumentasi foto
                      </span>
                    )}
                  </div>
                )}

                {disetujui ? (
                  <div className="space-y-1 rounded-xl border border-emerald-200/70 bg-emerald-50/70 px-3.5 py-2.5 text-xs text-emerald-900 break-words">
                    <p className="flex flex-wrap items-center gap-1.5 font-bold">
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-[#0D3B22]" />
                      <span>Disetujui {formatWaktu(j.disetujuiPada)}</span>
                      <Lock className="ml-0.5 h-3 w-3 shrink-0 text-[#0D3B22]" />
                    </p>
                    {j.catatanMentor && (
                      <p className="font-medium text-emerald-800">
                        Catatan pembimbing industri: {j.catatanMentor}
                      </p>
                    )}
                  </div>
                ) : bisaDisetujui ? (
                  <div className="flex justify-end border-t border-gray-100 pt-3.5">
                    <button
                      type="button"
                      onClick={() => setTarget(j)}
                      className={btnCls(
                        "primary",
                        "h-9 w-full sm:w-auto px-4 cursor-pointer"
                      )}
                    >
                      Setujui
                    </button>
                  </div>
                ) : (
                  <p className="flex items-center gap-1.5 text-[11px] font-medium text-gray-400">
                    <Lock className="h-3.5 w-3.5 shrink-0" /> Periode PKL siswa
                    ini sudah berakhir, jurnal tidak bisa disetujui lagi.
                  </p>
                )}
              </article>
            );
          })}
        </section>
      </div>

      {target && (
        <Modal title="Setujui jurnal" onClose={closeApprove}>
          <div className="space-y-4">
            <div className="space-y-1 rounded-xl border border-gray-100 bg-[#F6F7F5]/70 p-3.5 text-xs text-gray-700">
              <p className="font-bold text-[#111827]">
                {target.penempatan?.siswa?.nama} &bull;{" "}
                {formatTanggal(target.tanggal)}
              </p>
              <p className="font-medium leading-relaxed text-gray-600 break-words">
                {target.tipe === "project" ? target.pelaksanaan : target.uraian}
              </p>
            </div>

            <div className="flex items-start gap-2.5 rounded-xl border border-amber-200/80 bg-[#F5E000]/20 p-3.5 text-xs text-[#111827]">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
              <p className="font-medium leading-relaxed">
                Setelah disetujui, jurnal langsung terkunci dan tidak bisa
                diubah oleh siapa pun, termasuk siswa.
              </p>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-[#111827]">
                Catatan untuk siswa (opsional)
              </label>
              <textarea
                rows={3}
                value={catatan}
                onChange={(e) => setCatatan(e.target.value)}
                placeholder="Tulis apresiasi atau masukan singkat..."
                className={inputClass(false)}
              />
            </div>

            <div className="flex gap-2.5 pt-1">
              <button
                type="button"
                onClick={closeApprove}
                className={btnCls("secondary", "h-10 flex-1 cursor-pointer")}
              >
                Batal
              </button>
              <button
                type="button"
                onClick={confirmApprove}
                className={btnCls("primary", "h-10 flex-1 cursor-pointer")}
              >
                Ya, setujui
              </button>
            </div>
          </div>
        </Modal>
      )}

      {galeri && (
        <Modal
          title={`Dokumentasi - ${formatTanggal(galeri.tanggal)}`}
          onClose={() => setGaleri(null)}
          wide
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {galeri.fotos.map((f, i) => (
              <img
                key={f.id}
                src={f.url}
                alt={`Foto ${i + 1}`}
                className="w-full rounded-xl border border-gray-200/80"
              />
            ))}
          </div>
        </Modal>
      )}
    </PerusahaanLayout>
  );
}
