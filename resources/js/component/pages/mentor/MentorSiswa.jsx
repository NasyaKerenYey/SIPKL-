import { useState } from "react";
import { Link } from '../../../utils/router';
import { FileText, Lock, MapPin, Users } from "lucide-react";
import MentorLayout from "../../layout/MentorLayout";
import { Badge, EmptyState, Modal, formatTanggalPendek } from "../../mentor/ui";
import { STATUS, formatLongDate } from "../../../utils/attendance";
import { getCurrentMentor } from "../../../utils/mentorAuth";
import {
  countJurnalMenunggu,
  listAbsensi,
  listPenempatan,
  statistikAbsensi,
  useMentorLiveSync,
} from "../../../utils/mentorData";

const statusPenempatan = (p) => {
  if (p.status === "Aktif" && !p.terkunci)
    return { tone: "emerald", label: "Aktif" };
  if (p.status === "Aktif") return { tone: "slate", label: "Periode berakhir" };
  if (p.status === "Selesai") return { tone: "slate", label: "Selesai" };
  return { tone: "rose", label: p.status };
};

function SiswaCard({ p, mentorId, onAbsensi }) {
  const stats = statistikAbsensi(listAbsensi(mentorId, p.id));
  const pending = countJurnalMenunggu(mentorId, p.id);
  const st = statusPenempatan(p);

  return (
    <article className="bg-white p-4 sm:p-6 rounded-2xl sm:rounded-3xl shadow-xs border border-slate-100 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-2 sm:gap-3">
        <div className="min-w-0">
          <h3 className="text-sm font-bold text-slate-900 break-words">{p.siswa.nama}</h3>
          <p className="text-[11px] text-slate-500">
            {p.siswa.kelas} &bull; NISN {p.siswa.nisn}
          </p>
        </div>
        <Badge tone={st.tone}>{st.label}</Badge>
      </div>

      <div className="text-[11px] text-slate-500 space-y-0.5">
        <p>
          Periode: {formatTanggalPendek(p.mulai)} -{" "}
          {formatTanggalPendek(p.selesai)}
        </p>
        <p className="break-words">Guru pembimbing: {p.guruNama}</p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
        {["HADIR", "SAKIT", "IZIN", "ALPA"].map((k) => (
          <div key={k} className={`rounded-xl py-2 ${STATUS[k].box}`}>
            <p className="text-base font-bold text-slate-800">{stats[k]}</p>
            <p className="text-[9px] font-bold text-slate-500 tracking-wider">
              {k}
            </p>
          </div>
        ))}
      </div>

      <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-2 pt-1">
        <button
          type="button"
          onClick={() => onAbsensi(p)}
          className="w-full sm:w-auto px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-600 hover:bg-slate-50 cursor-pointer text-center"
        >
          Lihat absensi
        </button>
        <Link
          to={`/mentor/jurnal?siswa=${p.id}`}
          className="w-full sm:w-auto px-3.5 py-2 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5"
        >
          <FileText className="w-3.5 h-3.5" /> Jurnal
          {pending > 0 && (
            <span className="bg-yellow-400 text-slate-900 rounded-full px-1.5 text-[10px]">
              {pending} menunggu
            </span>
          )}
        </Link>
        {p.terkunci && (
          <span className="text-[11px] text-slate-400 flex items-center justify-center sm:justify-start gap-1 sm:ml-auto pt-1 sm:pt-0">
            <Lock className="w-3 h-3" /> Data terkunci
          </span>
        )}
      </div>
    </article>
  );
}

export default function MentorSiswa() {
  const mentor = getCurrentMentor();
  useMentorLiveSync(mentor?.id);
  const daftar = listPenempatan(mentor.id);
  const aktif = daftar.filter((p) => !p.terkunci);
  const riwayat = daftar.filter((p) => p.terkunci);

  const [absensiOf, setAbsensiOf] = useState(null);
  const [foto, setFoto] = useState(null);

  return (
    <MentorLayout
      title="Siswa PKL"
      subtitle="Hanya siswa yang ditempatkan admin di perusahaanmu yang tampil di sini."
    >
      <section className="bg-white p-4 sm:p-5 rounded-2xl sm:rounded-3xl border border-slate-100 shadow-xs flex items-start gap-3">
        <MapPin className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
        <div className="min-w-0">
          <h2 className="text-sm font-bold text-slate-900 break-words">
            {mentor.perusahaan.nama}
          </h2>
          <p className="text-xs text-slate-500 break-words">{mentor.perusahaan.alamat}</p>
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="text-sm sm:text-base font-bold text-slate-900">
          Siswa aktif ({aktif.length})
        </h2>
        {aktif.length === 0 ? (
          <EmptyState
            icon={Users}
            title="Belum ada siswa aktif"
            text="Siswa muncul setelah admin menempatkannya di perusahaanmu."
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {aktif.map((p) => (
              <SiswaCard
                key={p.id}
                p={p}
                mentorId={mentor.id}
                onAbsensi={setAbsensiOf}
              />
            ))}
          </div>
        )}
      </section>

      {riwayat.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-sm sm:text-base font-bold text-slate-900">
            Riwayat ({riwayat.length})
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {riwayat.map((p) => (
              <SiswaCard
                key={p.id}
                p={p}
                mentorId={mentor.id}
                onAbsensi={setAbsensiOf}
              />
            ))}
          </div>
        </section>
      )}

      {absensiOf && (
        <Modal
          title={`Absensi - ${absensiOf.siswa.nama}`}
          onClose={() => setAbsensiOf(null)}
          wide
        >
          <p className="text-[11px] text-slate-500 mb-4">
            Hanya untuk dilihat. Absensi diisi siswa sendiri (hadir wajib
            selfie, sakit/izin wajib keterangan), dan status alpa diisi otomatis
            oleh sistem.
          </p>
          {(() => {
            const list = listAbsensi(mentor.id, absensiOf.id);
            if (!list.length)
              return (
                <p className="text-xs text-slate-500">
                  Belum ada data absensi.
                </p>
              );
            return (
              <ul className="space-y-2">
                {list.map((a) => (
                  <li
                    key={a.tanggal}
                    className="flex items-start sm:items-center justify-between gap-2.5 sm:gap-3 border border-slate-100 rounded-2xl p-3"
                  >
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-bold text-slate-800">
                        {formatLongDate(a.tanggal)}
                      </p>
                      {a.status !== "ALPA" && (
                        <p className="text-[11px] text-slate-500">
                          Pukul {a.time}
                        </p>
                      )}
                      {a.note && (
                        <p className="text-[11px] text-slate-600 mt-1 break-words">
                          {a.note}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold whitespace-nowrap ${STATUS[a.status].badge}`}
                      >
                        {a.status}
                      </span>
                      {a.photo && (
                        <button
                          type="button"
                          onClick={() => setFoto(a.photo)}
                          aria-label="Lihat foto selfie"
                          className="w-11 h-11 sm:w-12 sm:h-12 rounded-xl overflow-hidden border border-slate-200 cursor-pointer shrink-0"
                        >
                          <img
                            src={a.photo}
                            alt="Selfie absensi"
                            className="w-full h-full object-cover"
                          />
                        </button>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            );
          })()}
        </Modal>
      )}

      {foto && (
        <Modal title="Foto selfie absensi" onClose={() => setFoto(null)}>
          <img src={foto} alt="Selfie absensi" className="w-full rounded-2xl" />
        </Modal>
      )}
    </MentorLayout>
  );
}
