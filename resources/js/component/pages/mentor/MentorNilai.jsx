import { useEffect, useReducer, useState } from "react";
import { BarChart3, Check, History, Info, Lock, Pencil } from "lucide-react";
import MentorLayout from "../../layout/MentorLayout";
import AvatarSiswa from "../../ui/AvatarSiswa";
import { Badge, btnCls, Card, EmptyState } from "../../guru/ui";
import {
  formatTanggalPendek,
  formatWaktuIndo,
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
  const [cari, setCari] = useState("");
  const semua = listPenempatan(mentor.id);

  const q = cari.trim().toLowerCase();
  const daftar = semua.filter(
    (p) =>
      !q ||
      [p.siswa?.nama, p.siswa?.kelas, p.siswa?.nisn]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q))
  );

  const [form, setForm] = useState(() => {
    const awal = {};
    semua.forEach((p) => {
      const n = getNilai(mentor.id, p.id);
      awal[p.id] = Object.fromEntries(
        ASPEK_NILAI.map(({ key }) => [key, String(n[key] ?? "")])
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
            ASPEK_NILAI.map(({ key }) => [key, String(n[key] ?? "")])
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

    for (const { key } of ASPEK_NILAI) {
      const val = String(values[key] ?? "").trim();
      const num = Number(val);
      if (val === "" || !Number.isInteger(num) || num < 0 || num > 100) {
        return showToast(NILAI_ERRORS.range, "error");
      }
    }

    if (n.dinilaiPada) {
      setConfirmTarget(p);
    } else {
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
            <span className="font-bold">Aturan revisi:</span> Mentor mengisi nilai
            pertama kali, lalu boleh merevisi{" "}
            <span className="font-bold">satu kali</span> saja. Setelah revisi
            disimpan, nilai langsung <span className="font-bold">terkunci</span>{" "}
            dan tidak bisa diubah lagi.
          </p>
        </div>

        {semua.length === 0 ? (
          <Card className="p-6 sm:p-8">
            <EmptyState
              icon={BarChart3}
              title="Belum ada siswa"
              desc="Siswa muncul setelah admin menempatkannya."
            />
          </Card>
        ) : daftar.length === 0 ? (
          <Card className="p-6 sm:p-8">
            <EmptyState
              title="Siswa tidak ditemukan"
              desc="Ubah kata kunci pencarian Anda."
            />
          </Card>
        ) : (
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
                  className="space-y-4 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs transition hover:border-slate-300/90 sm:p-5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <AvatarSiswa
                        nama={p.siswa.nama}
                        foto={p.siswa.foto}
                        className="h-10 w-10 rounded-full bg-emerald-50 text-xs font-extrabold text-emerald-700"
                      />
                      <div className="min-w-0">
                        <h3 className="truncate text-sm font-bold text-slate-900">
                          {p.siswa.nama}
                        </h3>
                        <p className="mt-0.5 truncate text-xs font-medium text-slate-500">
                          {p.siswa.kelas} &bull; {formatTanggalPendek(p.mulai)} -{" "}
                          {formatTanggalPendek(p.selesai)}
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      {isLocked ? (
                        <Badge tone="slate" upper>
                          <Lock className="mr-1 h-3 w-3 shrink-0" />
                          Terkunci
                        </Badge>
                      ) : isBelum ? (
                        <Badge tone="amber" upper>
                          Belum dinilai
                        </Badge>
                      ) : (
                        <Badge tone="green" upper>
                          Sudah dinilai
                        </Badge>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    <div className="flex flex-col justify-center rounded-2xl border border-slate-200/70 bg-slate-50/80 px-4 py-3">
                      <p className="text-[11px] font-semibold text-slate-500">
                        Rata-rata
                      </p>
                      <p className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900">
                        {rata !== null ? rata : "-"}
                      </p>
                    </div>

                    {ASPEK_NILAI.map(({ key, label }) => (
                      <div key={key} className="min-w-0 space-y-1.5">
                        <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5">
                          <label
                            htmlFor={`${p.id}-${key}`}
                            className="block text-xs font-semibold text-slate-700"
                          >
                            {label}
                          </label>
                          {isRevisi && n.nilaiAwal && n.nilaiAwal[key] != null && (
                            <span className="text-[11px] font-medium text-slate-400 line-through">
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
                          placeholder="0 - 100"
                          value={form[p.id]?.[key] ?? ""}
                          disabled={isLocked}
                          onChange={(e) => setNilai(p.id, key, e.target.value)}
                          className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 text-sm font-semibold text-slate-900 placeholder:font-normal placeholder:text-slate-400 transition focus:border-emerald-400 focus:bg-white focus:outline-none disabled:cursor-not-allowed disabled:bg-slate-100/80 disabled:text-slate-500"
                        />
                      </div>
                    ))}
                  </div>

                  <div className="flex flex-col gap-3 border-t border-slate-100 pt-3.5 sm:flex-row sm:items-center sm:justify-between">
                    <div className="space-y-0.5 text-xs font-medium text-slate-500">
                      {isBelum ? (
                        <p>Silakan isi nilai untuk semua aspek (0–100).</p>
                      ) : isRevisi ? (
                        <>
                          <p>
                            Diisi pertama:{" "}
                            <span className="text-slate-700">
                              {formatWaktuIndo(n.dinilaiPada)}
                            </span>
                          </p>
                          <p>
                            Direvisi pada:{" "}
                            <span className="text-slate-700">
                              {formatWaktuIndo(n.direvisiPada)}
                            </span>
                          </p>
                        </>
                      ) : (
                        <>
                          <p>
                            Diisi pada:{" "}
                            <span className="text-slate-700">
                              {formatWaktuIndo(n.dinilaiPada)}
                            </span>
                          </p>
                          <p className="font-semibold text-emerald-700">
                            Sisa revisi: 1x
                          </p>
                        </>
                      )}
                    </div>

                    {!isLocked && (
                      <button
                        type="button"
                        onClick={() => handleSimpan(p)}
                        className={btnCls(
                          "primary",
                          "h-9 w-full sm:w-auto px-4 inline-flex items-center justify-center gap-1.5 cursor-pointer"
                        )}
                      >
                        {isBelum ? (
                          <span>Isi nilai</span>
                        ) : (
                          <>
                            <Pencil className="h-3.5 w-3.5" />
                            <span>Revisi nilai</span>
                          </>
                        )}
                      </button>
                    )}
                  </div>

                  {n.log.length > 0 && (
                    <details className="group border-t border-slate-100 pt-3">
                      <summary className="inline-flex cursor-pointer list-none items-center gap-1.5 text-xs font-semibold text-slate-500 transition hover:text-slate-800">
                        <History className="h-3.5 w-3.5" />
                        <span>Riwayat perubahan ({n.log.length})</span>
                      </summary>
                      <ul className="mt-3 ml-1.5 space-y-2.5 border-l-2 border-slate-200/80 pl-4">
                        {n.log.map((l) => (
                          <li key={l.id} className="relative">
                            <div className="absolute -left-[21px] top-1.5 h-2 w-2 rounded-full bg-emerald-600" />
                            <p className="text-xs font-bold text-slate-800">
                              {l.oleh} &bull;{" "}
                              <span className="font-medium text-slate-500">
                                {formatWaktuIndo(l.waktu)}
                              </span>
                            </p>
                            <div className="mt-0.5 space-y-0.5 text-xs font-medium text-slate-600">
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
        )}
      </div>

      {confirmTarget && (
        <Modal
          title="Konfirmasi revisi nilai"
          onClose={() => setConfirmTarget(null)}
        >
          <div className="space-y-4">
            <div className="flex items-start gap-2.5 rounded-2xl border border-amber-200/80 bg-amber-50/70 p-3.5 text-xs text-amber-900">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
              <p className="font-medium leading-relaxed">
                Nilai hanya bisa direvisi{" "}
                <span className="font-bold">satu kali</span>. Setelah disimpan,
                nilai akan <span className="font-bold">terkunci</span> dan tidak
                bisa diubah lagi oleh siapa pun.
              </p>
            </div>

            <div className="flex gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setConfirmTarget(null)}
                className={btnCls("secondary", "h-10 flex-1 cursor-pointer")}
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => simpanData(confirmTarget)}
                className={btnCls(
                  "primary",
                  "h-10 flex-1 inline-flex items-center justify-center gap-1.5 cursor-pointer"
                )}
              >
                <Check className="h-4 w-4" />
                <span>Ya, simpan revisi</span>
              </button>
            </div>
          </div>
        </Modal>
      )}
    </MentorLayout>
  );
}