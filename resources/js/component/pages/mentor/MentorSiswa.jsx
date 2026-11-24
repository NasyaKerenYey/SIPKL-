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
} from "../../../utils/mentorData";

const statusPenempatan = (p) => {
  if (p.status === "Aktif" && !p.terkunci)
    return { tone: "emerald", label: "Aktif" };
  if (p.status === "Aktif") return { tone: "slate", label: "Periode berakhir" };
  if (p.status === "Selesai") return { tone: "sky", label: "Selesai" };
  return { tone: "rose", label: p.status };
};

function SiswaCard({ p, mentorId, onAbsensi }) {
  const stats = statistikAbsensi(listAbsensi(mentorId, p.id));
  const pending = countJurnalMenunggu(mentorId, p.id);
  const st = statusPenempatan(p);

  return (
    <article className="bg-white p-5 sm:p-6 rounded-3xl shadow-xs border border-slate-100 space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-sm font-bold text-slate-900">{p.siswa.nama}</h3>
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
        <p>Guru pembimbing: {p.guruNama}</p>
      </div>

      <div className="grid grid-cols-4 gap-2 text-center">
        {["HADIR", "SAKIT", "IZIN", "ALPA"].map((k) => (
          <div key={k} className={`rounded-xl py-2 ${STATUS[k].box}`}>
            <p className="text-base font-bold text-slate-800">{stats[k]}</p>
            <p className="text-[9px] font-bold text-slate-500 tracking-wider">
              {k}
            </p>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-2 pt-1">
        <button
          type="button"
          onClick={() => onAbsensi(p)}
          className="px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"
        >
          Lihat absensi
        </button>
        <Link
          to={`/mentor/jurnal?siswa=${p.id}`}
          className="px-3.5 py-2 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-bold inline-flex items-center gap-1.5"
        >
          <FileText className="w-3.5 h-3.5" /> Jurnal
          {pending > 0 && (
            <span className="bg-yellow-400 text-slate-900 rounded-full px-1.5 text-[10px]">
              {pending} menunggu
            </span>
          )}
        </Link>
        {p.terkunci && (
          <span className="text-[11px] text-slate-400 flex items-center gap-1 ml-auto">
            <Lock className="w-3 h-3" /> Data terkunci
          </span>
        )}
      </div>
    </article>
  );
}

export default function MentorSiswa() {
  const mentor = getCurrentMentor();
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
      <section className="bg-white p-5 rounded-3xl border border-slate-100 shadow-xs flex items-start gap-3">
        <MapPin className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
        <div>
          <h2 className="text-sm font-bold text-slate-900">
            {mentor.perusahaan.nama}
          </h2>
          <p className="text-xs text-slate-500">{mentor.perusahaan.alamat}</p>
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
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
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
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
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
                    className="flex items-center gap-3 border border-slate-100 rounded-2xl p-3"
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
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${STATUS[a.status].badge}`}
                    >
                      {a.status}
                    </span>
                    {a.photo && (
                      <button
                        type="button"
                        onClick={() => setFoto(a.photo)}
                        aria-label="Lihat foto selfie"
                        className="w-12 h-12 rounded-xl overflow-hidden border border-slate-200 cursor-pointer shrink-0"
                      >
                        <img
                          src={a.photo}
                          alt="Selfie absensi"
                          className="w-full h-full object-cover"
                        />
                      </button>
                    )}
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
