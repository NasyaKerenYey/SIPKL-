import { useEffect, useReducer, useState } from "react";
import { BarChart3, Info, Lock, Pencil, History, Check } from "lucide-react";
import MentorLayout from "../../layout/MentorLayout";
import {
  EmptyState,
  formatTanggalPendek,
  formatWaktu,
  formatWaktuIndo,
  inputClass,
  Modal,
} from "../../mentor/ui";
import useToast from "../../../hooks/useToast";
import { getCurrentMentor } from "../../../utils/mentorAuth";
import {
  ASPEK_NILAI,
  NILAI_ERRORS,
  getNilai,
  listPenempatan,
  saveNilai,
  useMentorLiveSync,
} from "../../../utils/mentorData";

const rataRata = (nilai) => {
  const angka = ASPEK_NILAI.map(({ key }) => nilai[key]);
  if (angka.some((n) => n === "" || n == null)) return null;
  return (
    Math.round((angka.reduce((a, b) => a + b, 0) / angka.length) * 10) / 10
  );
};

export default function MentorNilai() {
  const mentor = getCurrentMentor();
  const syncRev = useMentorLiveSync(mentor?.id);
  const [, refresh] = useReducer((x) => x + 1, 0);
  const { toastEl, showToast } = useToast();
  const [confirmTarget, setConfirmTarget] = useState(null);
  const daftar = listPenempatan(mentor.id);

  const [form, setForm] = useState(() => {
    const awal = {};
    daftar.forEach((p) => {
      const n = getNilai(mentor.id, p.id);
      awal[p.id] = Object.fromEntries(
        ASPEK_NILAI.map(({ key }) => [key, String(n[key] ?? "")]),
      );
    });
    return awal;
  });

  useEffect(() => {
    const latest = listPenempatan(mentor.id);
    setForm((prev) => {
      const next = { ...prev };
      latest.forEach((p) => {
        if (!next[p.id]) {
          const n = getNilai(mentor.id, p.id);
          next[p.id] = Object.fromEntries(
            ASPEK_NILAI.map(({ key }) => [key, String(n[key] ?? "")]),
          );
        }
      });
      return next;
    });
  }, [mentor.id, syncRev]);

  const setNilai = (pid, key, value) =>
    setForm((f) => ({ ...f, [pid]: { ...f[pid], [key]: value } }));

  const handleSimpan = (p) => {
    const values = form[p.id];
    const n = getNilai(mentor.id, p.id);

    // Validasi range sebelum modal
    for (const { key } of ASPEK_NILAI) {
      const val = String(values[key] ?? "").trim();
      const num = Number(val);
      if (val === "" || !Number.isInteger(num) || num < 0 || num > 100) {
        return showToast(NILAI_ERRORS.range, "error");
      }
    }

    if (n.dinilaiPada) {
      // Ini revisi, butuh konfirmasi
      setConfirmTarget(p);
    } else {
      // Ini pengisian pertama
      simpanData(p);
    }
  };

  const simpanData = async (p) => {
    const res = await saveNilai(mentor.id, p.id, form[p.id]);
    if (res.ok) {
      showToast(`Nilai ${p.siswa.nama} berhasil disimpan.`);
      setConfirmTarget(null);
      refresh();
    } else {
      showToast(NILAI_ERRORS[res.reason] ?? "Gagal menyimpan nilai.", "error");
    }
  };

  return (
    <MentorLayout
      title="Penilaian Siswa"
      subtitle="Beri nilai untuk siswa di perusahaanmu. Nilai hanya bisa direvisi satu kali."
      toastEl={toastEl}
    >
      <div className="flex items-start gap-2 bg-amber-50 border border-amber-100 rounded-2xl p-3 text-[11px] text-amber-900">
        <Info className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
        <p>
          Aturan revisi: Mentor mengisi nilai pertama kali, lalu boleh merevisi{" "}
          <strong>satu kali</strong> saja. Setelah revisi disimpan, nilai
          langsung <strong>terkunci</strong> dan tidak bisa diubah lagi.
        </p>
      </div>

      {daftar.length === 0 && (
        <EmptyState
          icon={BarChart3}
          title="Belum ada siswa"
          text="Siswa muncul setelah admin menempatkannya."
        />
      )}

      <div className="space-y-4">
        {daftar.map((p) => {
          const n = getNilai(mentor.id, p.id);
          const rata = rataRata(n);
          const isBelum = !n.dinilaiPada;
          const isRevisi = !!n.direvisiPada;
          const isLocked = p.terkunci || isRevisi;

          return (
            <article
              key={p.id}
              className="bg-white p-4 sm:p-6 rounded-2xl sm:rounded-3xl shadow-xs border border-slate-100 space-y-4"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="text-base font-bold text-slate-900 break-words">
                    {p.siswa.nama}
                  </h3>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {p.siswa.kelas} &bull; {formatTanggalPendek(p.mulai)} -{" "}
                    {formatTanggalPendek(p.selesai)}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  {isLocked ? (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold bg-slate-100 text-slate-600 uppercase tracking-wide">
                      <Lock className="w-3 h-3 shrink-0" />
                      Terkunci
                    </span>
                  ) : isBelum ? (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 uppercase tracking-wide">
                      Belum dinilai
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 uppercase tracking-wide">
                      Sudah dinilai
                    </span>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="bg-slate-50 rounded-2xl p-3 flex flex-col justify-center">
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                    Rata-rata
                  </p>
                  <p className="text-xl font-black text-slate-800 mt-0.5">
                    {rata !== null ? rata : "-"}
                  </p>
                </div>
                {ASPEK_NILAI.map(({ key, label }) => (
                  <div key={key} className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5">
                      <label
                        htmlFor={`${p.id}-${key}`}
                        className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider"
                      >
                        {label}
                      </label>
                      {isRevisi && n.nilaiAwal && n.nilaiAwal[key] != null && (
                        <span className="text-[10px] text-slate-400 line-through font-medium">
                          sebelumnya {n.nilaiAwal[key]}
                        </span>
                      )}
                    </div>
                    <input
                      id={`${p.id}-${key}`}
                      type="number"
                      min="0"
                      max="100"
                      inputMode="numeric"
                      value={form[p.id]?.[key] ?? ""}
                      disabled={isLocked}
                      onChange={(e) => setNilai(p.id, key, e.target.value)}
                      className={inputClass(false)}
                    />
                  </div>
                ))}
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
                <div className="text-[11px] text-slate-500 space-y-0.5">
                  {isBelum ? (
                    <p>Silakan isi nilai untuk semua aspek.</p>
                  ) : isRevisi ? (
                    <>
                      <p>Diisi pertama: {formatWaktuIndo(n.dinilaiPada)}</p>
                      <p>Direvisi pada: {formatWaktuIndo(n.direvisiPada)}</p>
                    </>
                  ) : (
                    <>
                      <p>Diisi pada: {formatWaktuIndo(n.dinilaiPada)}</p>
                      <p className="text-emerald-600 font-semibold">
                        Sisa revisi: 1x
                      </p>
                    </>
                  )}
                </div>

                {!isLocked && (
                  <button
                    type="button"
                    onClick={() => handleSimpan(p)}
                    className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-bold active:scale-95 transition-all flex items-center justify-center gap-2 cursor-pointer shadow-sm"
                  >
                    {isBelum ? (
                      <>Isi nilai</>
                    ) : (
                      <>
                        <Pencil className="w-3.5 h-3.5" /> Revisi nilai
                      </>
                    )}
                  </button>
                )}
              </div>

              {n.log.length > 0 && (
                <details className="group">
                  <summary className="text-[11px] font-bold text-slate-400 cursor-pointer hover:text-slate-600 transition-colors list-none flex items-center gap-1.5">
                    <History className="w-3.5 h-3.5" />
                    Riwayat perubahan ({n.log.length})
                  </summary>
                  <ul className="mt-3 space-y-2 border-l-2 border-slate-100 ml-1.5 pl-4">
                    {n.log.map((l) => (
                      <li key={l.id} className="relative">
                        <div className="absolute -left-[21px] top-1.5 w-2 h-2 rounded-full bg-slate-200" />
                        <p className="text-[11px] font-bold text-slate-700">
                          {l.oleh} &bull; {formatWaktuIndo(l.waktu)}
                        </p>
                        <div className="text-[10px] text-slate-500 mt-0.5 space-y-0.5">
                          {l.perubahan.map((c, i) => (
                            <p key={i}>{c}</p>
                          ))}
                        </div>
                      </li>
                    ))}
                  </ul>
                </details>
              )}
            </article>
          );
        })}
      </div>

      {confirmTarget && (
        <Modal
          title="Konfirmasi revisi nilai"
          onClose={() => setConfirmTarget(null)}
        >
          <div className="space-y-4">
            <div className="flex items-start gap-3 bg-amber-50 border border-amber-100 rounded-2xl p-4 text-xs text-amber-900">
              <Info className="w-5 h-5 shrink-0 mt-0.5 text-amber-600" />
              <p className="leading-relaxed">
                Nilai hanya bisa direvisi <strong>satu kali</strong>. Setelah
                disimpan, nilai akan <strong>terkunci</strong> dan tidak bisa
                diubah lagi oleh siapa pun.
              </p>
            </div>

            <div className="flex flex-col-reverse sm:flex-row gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setConfirmTarget(null)}
                className="w-full sm:w-1/2 py-3 px-4 rounded-xl border border-slate-300 text-xs font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => simpanData(confirmTarget)}
                className="w-full sm:w-1/2 py-3 px-4 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-bold active:scale-95 transition-all flex items-center justify-center gap-2 cursor-pointer shadow-sm"
              >
                <Check className="w-4 h-4" /> Ya, simpan revisi
              </button>
            </div>
          </div>
        </Modal>
      )}
    </MentorLayout>
  );
}

