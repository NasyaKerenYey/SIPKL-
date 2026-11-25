import { useReducer, useState } from "react";
import { BarChart3, Info, Lock, Pencil } from "lucide-react";
import MentorLayout from "../../layout/MentorLayout";
import {
  EmptyState,
  formatTanggalPendek,
  formatWaktu,
  inputClass,
} from "../../mentor/ui";
import useToast from "../../../hooks/useToast";
import { getCurrentMentor } from "../../../utils/mentorAuth";
import {
  ASPEK_NILAI,
  NILAI_ERRORS,
  getNilai,
  listPenempatan,
  saveNilai,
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
  const [, refresh] = useReducer((x) => x + 1, 0);
  const { toastEl, showToast } = useToast();
  const daftar = listPenempatan(mentor.id);

  // Isian form per siswa (string supaya kolom kosong tetap bisa diketik)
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

  const setNilai = (pid, key, value) =>
    setForm((f) => ({ ...f, [pid]: { ...f[pid], [key]: value } }));

  const simpan = (p) => {
    const res = saveNilai(mentor.id, p.id, form[p.id]);
    if (res.ok)
      showToast(`Nilai ${p.siswa.nama} tersimpan dan perubahannya dicatat.`);
    else
      showToast(NILAI_ERRORS[res.reason] ?? "Gagal menyimpan nilai.", "error");
    refresh();
  };

  return (
    <MentorLayout
      title="Penilaian Siswa"
      subtitle="Beri nilai untuk siswa di perusahaanmu. Setiap perubahan tercatat dan bisa dilihat guru pembimbing."
      toastEl={toastEl}
    >
      <div className="flex items-start gap-2 bg-amber-50 border border-amber-100 rounded-2xl p-3 text-[11px] text-amber-900">
        <Info className="w-4 h-4 shrink-0 mt-0.5" />
        <p>
          Nilai berupa angka bulat 0 sampai 100. Nilai terkunci otomatis setelah
          periode PKL siswa selesai atau penempatannya dihentikan.
        </p>
      </div>

      {daftar.length === 0 && (
        <EmptyState
          icon={BarChart3}
          title="Belum ada siswa"
          text="Siswa muncul setelah admin menempatkannya."
        />
      )}

      {daftar.map((p) => {
        const tersimpan = getNilai(mentor.id, p.id);
        const rata = rataRata(tersimpan);
        return (
          <article
            key={p.id}
            className="bg-white p-4 sm:p-6 rounded-2xl sm:rounded-3xl shadow-xs border border-slate-100 space-y-4"
          >
            <div className="space-y-3">
              <div className="min-w-0">
                <h3 className="text-base font-semibold text-slate-900 break-words">
                  {p.siswa.nama}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {p.siswa.kelas} - {formatTanggalPendek(p.mulai)} -{" "}
                  {formatTanggalPendek(p.selesai)}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2 bg-slate-50 rounded-2xl p-3">
                <div className="min-w-0">
                  <p className="text-[11px] text-slate-500">Rata-rata nilai</p>
                  <p className="text-xl font-bold text-slate-800 mt-0.5 leading-tight">
                    {rata !== null ? rata : "-"}
                  </p>
                </div>
                <div className="min-w-0">
                  <p className="text-[11px] text-slate-500">Status nilai</p>
                  <div className="mt-1">
                    {p.terkunci ? (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-600 whitespace-nowrap">
                        <Lock className="w-3.5 h-3.5 shrink-0" />
                        Terkunci
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 whitespace-nowrap">
                        <Pencil className="w-3.5 h-3.5 shrink-0" />
                        Bisa diubah
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {ASPEK_NILAI.map(({ key, label }) => (
                <div key={key} className="space-y-1.5">
                  <label
                    htmlFor={`${p.id}-${key}`}
                    className="block text-[11px] font-bold text-slate-500"
                  >
                    {label}
                  </label>
                  <input
                    id={`${p.id}-${key}`}
                    type="number"
                    min="0"
                    max="100"
                    inputMode="numeric"
                    value={form[p.id]?.[key] ?? ""}
                    disabled={p.terkunci}
                    onChange={(e) => setNilai(p.id, key, e.target.value)}
                    className={inputClass(false)}
                  />
                </div>
              ))}
            </div>

            {!p.terkunci && (
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => simpan(p)}
                  className="w-full sm:w-auto px-4 py-2.5 sm:py-2 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-bold active:scale-95 transition-transform cursor-pointer"
                >
                  Simpan nilai
                </button>
              </div>
            )}

            {tersimpan.log.length > 0 && (
              <details className="text-[11px] text-slate-600">
                <summary className="cursor-pointer font-bold text-slate-500">
                  Catatan perubahan nilai ({tersimpan.log.length})
                </summary>
                <ul className="mt-2 space-y-2">
                  {tersimpan.log.map((l) => (
                    <li key={l.id} className="bg-slate-50 rounded-xl p-3 break-words">
                      <p className="font-bold text-slate-700">
                        {l.oleh} &bull; {formatWaktu(l.waktu)}
                      </p>
                      {l.perubahan.map((c) => (
                        <p key={c}>{c}</p>
                      ))}
                    </li>
                  ))}
                </ul>
              </details>
            )}
          </article>
        );
      })}
    </MentorLayout>
  );
}
