import { useEffect, useMemo, useState } from "react";
import AvatarSiswa from "../../ui/AvatarSiswa";
import PerusahaanLayout from "../../layout/PerusahaanLayout";
import { editAkunMentor, formatNomorWa, getMentorsPerusahaan, getRiwayatMentor, getSiswaPerusahaan, pindahMentorSiswa, tambahAkunMentor, toggleStatusMentor } from "../../../utils/perusahaanData";
import { AlertCircle, ArrowLeftRight, Check, CheckCircle2, ChevronRight, Copy, KeyRound, Plus, RefreshCw, UserCheck, UserPlus, Users, X } from "lucide-react";

function buatPasswordSementara() {
  const angka = Math.floor(100 + Math.random() * 900);
  return `Mentor2026#${angka}`;
}

function getInitials(nama) {
  const parts = String(nama || "")
    .split(/\s+/)
    .filter((k) => k && !/^(Bpk|Ibu|Bapak)\.?$/i.test(k));
  if (parts.length === 0) return "MT";
  return parts
    .slice(0, 2)
    .map((k) => k[0])
    .join("")
    .toUpperCase();
}

const FORM_AWAL = {
  nama: "",
  jabatan: "",
  email: "",
  passwordSementaraText: "",
  noWa: "",
  kuotaIdeal: 5,
  resetPassword: false,
};

export default function PerusahaanMentor() {
  const [dataTick, setDataTick] = useState(0);
  const [toast, setToast] = useState("");
  const [activeTab, setActiveTab] = useState("mentor");
  const [filterStatus, setFilterStatus] = useState("all");
  const [copiedId, setCopiedId] = useState(null);

  // Modal Buat / Edit Akun Mentor
  const [mentorModalOpen, setMentorModalOpen] = useState(false);
  const [editingMentor, setEditingMentor] = useState(null);
  const [formMentor, setFormMentor] = useState(FORM_AWAL);

  // Modal Detail Siswa per Mentor
  const [detailMentorId, setDetailMentorId] = useState(null);
  const [siswaToAssignId, setSiswaToAssignId] = useState("");

  // Modal Pindah Mentor (Multi-select)
  const [reassignOpen, setReassignOpen] = useState(false);
  const [selectedSiswaIds, setSelectedSiswaIds] = useState([]);
  const [targetMentorId, setTargetMentorId] = useState("");
  const [alasanPindah, setAlasanPindah] = useState("Penyesuaian kuota bimbingan");

  useEffect(() => {
    const bump = () => setDataTick((t) => t + 1);
    window.addEventListener("perusahaan-data-changed", bump);
    return () => window.removeEventListener("perusahaan-data-changed", bump);
  }, []);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(""), 3200);
  };

  const mentors = useMemo(() => getMentorsPerusahaan(), [dataTick]);
  const semuaSiswa = useMemo(() => getSiswaPerusahaan(), [dataTick]);
  const riwayat = useMemo(() => getRiwayatMentor(), [dataTick]);

  const siswaAktif = useMemo(
    () => semuaSiswa.filter((s) => s.status === "Aktif"),
    [semuaSiswa]
  );

  const siswaBelumMentor = useMemo(
    () => siswaAktif.filter((s) => !s.mentorId),
    [siswaAktif]
  );

  const mentorAktifList = useMemo(
    () => mentors.filter((m) => m.status === "Aktif"),
    [mentors]
  );

  const mentorsFiltered = useMemo(() => {
    if (filterStatus === "all") return mentors;
    return mentors.filter((m) => m.status.toLowerCase() === filterStatus);
  }, [mentors, filterStatus]);

  const activeDetailMentor = useMemo(
    () => mentors.find((m) => m.id === detailMentorId) || null,
    [mentors, detailMentorId]
  );

  const kandidatSiswaUntukDetail = useMemo(() => {
    if (!activeDetailMentor) return [];
    return siswaAktif.filter((s) => s.mentorId !== activeDetailMentor.id);
  }, [siswaAktif, activeDetailMentor]);

  const bukaModalTambah = () => {
    setEditingMentor(null);
    setFormMentor({
      ...FORM_AWAL,
      passwordSementaraText: buatPasswordSementara(),
    });
    setMentorModalOpen(true);
  };

  const bukaModalEdit = (mentor) => {
    setEditingMentor(mentor);
    setFormMentor({
      nama: mentor.nama || "",
      jabatan: mentor.jabatan || "",
      email: mentor.email || "",
      passwordSementaraText: buatPasswordSementara(),
      noWa: formatNomorWa(mentor.noWa || ""),
      kuotaIdeal: mentor.kuotaIdeal || 5,
      resetPassword: false,
    });
    setMentorModalOpen(true);
  };

  const handleSimpanMentor = (e) => {
    e.preventDefault();
    const waDigits = formMentor.noWa.replace(/\D/g, "");
    if (
      !formMentor.nama.trim() ||
      !formMentor.jabatan.trim() ||
      !formMentor.email.trim() ||
      waDigits.length < 10
    ) {
      if (waDigits.length < 10) {
        showToast("Nomor WhatsApp belum lengkap.");
      }
      return;
    }

    if (editingMentor) {
      editAkunMentor(editingMentor.id, formMentor);
      showToast(
        formMentor.resetPassword
          ? `Akun ${formMentor.nama} diperbarui & sandi sementara direset.`
          : `Akun ${formMentor.nama} berhasil diperbarui.`
      );
    } else {
      tambahAkunMentor(formMentor);
      showToast(`Akun login untuk ${formMentor.nama} berhasil dibuat.`);
    }
    setMentorModalOpen(false);
  };

  const salinInfoLogin = (mentor, customPass) => {
    const teks = [
      `Akun Mentor SIPKL`,
      `Nama: ${mentor.nama}`,
      `Email Login: ${mentor.email}`,
      customPass ? `Password Sementara: ${customPass}` : null,
      `Login di: ${window.location.origin}/login`,
    ]
      .filter(Boolean)
      .join("\n");

    navigator.clipboard?.writeText(teks);
    setCopiedId(mentor.id || "modal");
    showToast("Info login disalin ke clipboard.");
    setTimeout(() => setCopiedId(null), 2000);
  };

  const bukaModalPindah = (siswaIdsAwal = [], mentorSaatIniId = null) => {
    setDetailMentorId(null);
    setSelectedSiswaIds(siswaIdsAwal);
    const kandidat = mentorAktifList.find((m) => m.id !== mentorSaatIniId);
    setTargetMentorId(kandidat ? String(kandidat.id) : "");
    setAlasanPindah(
      mentorSaatIniId === null
        ? "Pembagian mentor lapangan awal"
        : "Penyesuaian kuota bimbingan"
    );
    setReassignOpen(true);
  };

  const togglePilihSiswa = (id) => {
    setSelectedSiswaIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSimpanPindah = (e) => {
    e.preventDefault();
    if (selectedSiswaIds.length === 0 || !targetMentorId) return;

    pindahMentorSiswa({
      siswaIds: selectedSiswaIds,
      mentorBaruId: Number(targetMentorId),
      alasan: alasanPindah.trim() || "Penyesuaian kuota bimbingan",
    });

    const mentorTujuan = mentors.find((m) => m.id === Number(targetMentorId));
    showToast(
      `${selectedSiswaIds.length} siswa berhasil dialihkan ke ${mentorTujuan?.nama || "mentor baru"}.`
    );
    setReassignOpen(false);
  };

  const handleTambahSiswaKeMentor = (e) => {
    e.preventDefault();
    if (!activeDetailMentor || !siswaToAssignId) return;
    pindahMentorSiswa({
      siswaIds: [Number(siswaToAssignId)],
      mentorBaruId: activeDetailMentor.id,
      alasan: `Penugasan bimbingan ke ${activeDetailMentor.nama}`,
    });
    setSiswaToAssignId("");
    showToast(`Siswa berhasil ditambahkan ke ${activeDetailMentor.nama}.`);
  };

  const handleToggleStatus = (mentor) => {
    if (mentor.status === "Aktif" && mentor.siswaCount > 0) {
      showToast(
        `Pindahkan dulu ${mentor.siswaCount} siswa milik ${mentor.nama} sebelum menonaktifkan akun.`
      );
      return;
    }
    toggleStatusMentor(mentor.id);
    setMentorModalOpen(false);
    showToast(
      `Akun ${mentor.nama} ${
        mentor.status === "Aktif" ? "dinonaktifkan" : "diaktifkan kembali"
      }.`
    );
  };

  const formatWaktu = (iso) => {
    try {
      return new Intl.DateTimeFormat("id-ID", {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      }).format(new Date(iso));
    } catch {
      return "-";
    }
  };

  const toastEl = toast ? (
    <div className="fixed bottom-5 left-1/2 z-50 flex -translate-x-1/2 items-center gap-2 rounded-full bg-[#0D3B22] px-4 py-2.5 text-xs font-bold text-white shadow-lg">
      <CheckCircle2 className="h-4 w-4 text-[#F5E000]" />
      <span>{toast}</span>
    </div>
  ) : null;

  return (
    <PerusahaanLayout
      title="Akun Mentor"
      subtitle="Buat akun login per mentor lapangan dan atur pembagian siswa PKL"
      toastEl={toastEl}
    >
      <div className="space-y-5">
        {/* BANNER RINGKAS JIKA ADA SISWA BARU BELUM PUNYA MENTOR */}
        {siswaBelumMentor.length > 0 && (
          <div className="flex flex-col justify-between gap-3 rounded-2xl border border-rose-200/90 bg-rose-50/70 px-5 py-3.5 sm:flex-row sm:items-center">
            <div className="flex items-center gap-2.5 text-xs text-rose-900">
              <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
              <span>
                <span className="font-bold">{siswaBelumMentor.length} siswa baru</span> (
                {siswaBelumMentor.map((s) => s.nama).join(", ")}) belum memiliki akun mentor penanggung jawab.
              </span>
            </div>

            <button
              type="button"
              onClick={() =>
                bukaModalPindah(
                  siswaBelumMentor.map((s) => s.id),
                  null
                )
              }
              className="w-fit shrink-0 cursor-pointer rounded-xl bg-rose-600 px-3.5 py-1.5 text-xs font-bold text-white transition hover:bg-rose-700"
            >
              Pilih Mentor
            </button>
          </div>
        )}

        {/* 1. KPI CARDS — 4 Kolom Bersih */}
        <section className="grid grid-cols-2 gap-3.5 sm:gap-4 xl:grid-cols-4">
          <div className="rounded-2xl border border-gray-200/80 bg-white p-4 sm:p-5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] sm:text-xs font-medium text-gray-500">
                Akun Mentor Aktif
              </span>
              <UserCheck className="h-4 w-4 text-[#1B5E3A]" />
            </div>
            <p className="mt-2.5 sm:mt-3 text-2xl sm:text-3xl font-extrabold tracking-tight text-[#111827]">
              {mentorAktifList.length}
            </p>
            <p className="mt-1.5 text-[11px] sm:text-xs font-semibold text-[#1B5E3A]">
              dari {mentors.length} akun terdaftar
            </p>
          </div>

          <div className="rounded-2xl border border-gray-200/80 bg-white p-4 sm:p-5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] sm:text-xs font-medium text-gray-500">
                Siswa Terbagi
              </span>
              <Users className="h-4 w-4 text-[#1B5E3A]" />
            </div>
            <p className="mt-2.5 sm:mt-3 text-2xl sm:text-3xl font-extrabold tracking-tight text-[#111827]">
              {siswaAktif.length - siswaBelumMentor.length}
            </p>
            <p className="mt-1.5 text-[11px] sm:text-xs font-semibold text-gray-500">
              dari {siswaAktif.length} siswa aktif
            </p>
          </div>

          <div className="rounded-2xl border border-gray-200/80 bg-white p-4 sm:p-5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] sm:text-xs font-medium text-gray-500">
                Belum Ada Mentor
              </span>
              <AlertCircle
                className={`h-4 w-4 ${
                  siswaBelumMentor.length > 0 ? "text-rose-600" : "text-[#1B5E3A]"
                }`}
              />
            </div>
            <p className="mt-2.5 sm:mt-3 text-2xl sm:text-3xl font-extrabold tracking-tight text-[#111827]">
              {siswaBelumMentor.length}
            </p>
            <p
              className={`mt-1.5 text-[11px] sm:text-xs font-semibold ${
                siswaBelumMentor.length > 0 ? "text-rose-600" : "text-gray-500"
              }`}
            >
              {siswaBelumMentor.length > 0 ? "menunggu pembagian" : "semua siswa terbagi"}
            </p>
          </div>

          <div className="rounded-2xl border border-gray-200/80 bg-white p-4 sm:p-5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] sm:text-xs font-medium text-gray-500">
                Riwayat Mutasi
              </span>
              <ArrowLeftRight className="h-4 w-4 text-[#1B5E3A]" />
            </div>
            <p className="mt-2.5 sm:mt-3 text-2xl sm:text-3xl font-extrabold tracking-tight text-[#111827]">
              {riwayat.length}
            </p>
            <p className="mt-1.5 text-[11px] sm:text-xs font-semibold text-gray-500">
              tersinkron ke guru & admin
            </p>
          </div>
        </section>

        {/* 2. KARTU UTAMA: TAB AKUN MENTOR & RIWAYAT MUTASI */}
        <section className="rounded-2xl border border-gray-200/80 bg-white p-5 sm:p-6">
          <div className="flex flex-col justify-between gap-4 border-b border-gray-100 pb-4 lg:flex-row lg:items-center">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setActiveTab("mentor")}
                className={`cursor-pointer rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                  activeTab === "mentor"
                    ? "bg-[#0D3B22] text-white"
                    : "bg-[#F6F7F5] text-gray-600 hover:text-gray-900"
                }`}
              >
                Daftar Akun Mentor ({mentors.length})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("riwayat")}
                className={`cursor-pointer rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                  activeTab === "riwayat"
                    ? "bg-[#0D3B22] text-white"
                    : "bg-[#F6F7F5] text-gray-600 hover:text-gray-900"
                }`}
              >
                Riwayat Mutasi ({riwayat.length})
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {activeTab === "mentor" && (
                <select
                  value={filterStatus}
                  onChange={(e) => setFilterStatus(e.target.value)}
                  className="rounded-xl border border-gray-200/90 bg-[#F6F7F5] px-3 py-2 text-xs font-semibold text-gray-700 focus:border-[#1B5E3A] focus:bg-white focus:outline-none"
                >
                  <option value="all">Semua Status</option>
                  <option value="aktif">Aktif</option>
                  <option value="nonaktif">Nonaktif</option>
                </select>
              )}

              <button
                type="button"
                onClick={() => bukaModalPindah([], null)}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3.5 py-2 text-xs font-bold text-[#111827] transition hover:bg-gray-50"
              >
                <ArrowLeftRight className="h-3.5 w-3.5 text-[#1B5E3A]" />
                <span>Pindah Mentor</span>
              </button>

              <button
                type="button"
                onClick={bukaModalTambah}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#1B5E3A] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#154A2E]"
              >
                <Plus className="h-4 w-4" />
                <span>Buat Akun Mentor</span>
              </button>
            </div>
          </div>

          {activeTab === "mentor" ? (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="border-b border-gray-100 text-[10px] font-bold uppercase tracking-wider text-gray-400">
                    <th className="pb-3">MENTOR LAPANGAN</th>
                    <th className="pb-3">AKUN LOGIN & WHATSAPP</th>
                    <th className="pb-3">KUOTA SISWA</th>
                    <th className="pb-3">STATUS</th>
                    <th className="pb-3 text-right">AKSI</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {mentorsFiltered.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-10 text-center text-xs text-gray-400">
                        Belum ada akun mentor pada filter ini.
                      </td>
                    </tr>
                  ) : (
                    mentorsFiltered.map((mentor) => {
                      const kuota = Number(mentor.kuotaIdeal || 5);
                      const percent = Math.min(
                        100,
                        Math.round((mentor.siswaCount / kuota) * 100)
                      );
                      const over = mentor.siswaCount > kuota;

                      return (
                        <tr
                          key={mentor.id}
                          className="transition-colors hover:bg-gray-50/70"
                        >
                          <td className="py-3.5 pr-4">
                            <div className="flex items-center gap-3">
                              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#1B5E3A]/10 text-xs font-bold text-[#1B5E3A]">
                                {getInitials(mentor.nama)}
                              </div>
                              <div className="min-w-0">
                                <p className="truncate text-xs font-bold text-[#111827]">
                                  {mentor.nama}
                                </p>
                                <p className="truncate text-[11px] text-gray-500">
                                  {mentor.jabatan}
                                </p>
                              </div>
                            </div>
                          </td>

                          <td className="py-3.5 pr-4">
                            <div className="flex items-center gap-1.5">
                              <span className="text-xs font-medium text-gray-800">
                                {mentor.email}
                              </span>
                              <button
                                type="button"
                                onClick={() => salinInfoLogin(mentor)}
                                title="Salin email login"
                                className="cursor-pointer rounded p-1 text-gray-400 hover:bg-gray-100 hover:text-[#1B5E3A]"
                              >
                                {copiedId === mentor.id ? (
                                  <Check className="h-3 w-3 text-[#1B5E3A]" />
                                ) : (
                                  <Copy className="h-3 w-3" />
                                )}
                              </button>
                            </div>
                            <p className="text-[11px] text-gray-400">
                              {formatNomorWa(mentor.noWa) || "-"}
                              {mentor.passwordSementara && mentor.status === "Aktif" && (
                                <span className="ml-2 font-semibold text-amber-600">
                                  · Sandi sementara
                                </span>
                              )}
                            </p>
                          </td>

                          <td className="py-3.5 pr-4">
                            <div className="w-32">
                              <div className="flex items-center justify-between text-xs">
                                <span
                                  className={`font-bold ${
                                    over ? "text-rose-600" : "text-[#111827]"
                                  }`}
                                >
                                  {mentor.siswaCount} / {kuota} siswa
                                </span>
                              </div>
                              <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-gray-100">
                                <div
                                  className={`h-full rounded-full ${
                                    over ? "bg-rose-500" : "bg-[#1B5E3A]"
                                  }`}
                                  style={{ width: `${percent}%` }}
                                />
                              </div>
                            </div>
                          </td>

                          <td className="py-3.5 pr-4">
                            <span
                              className={`inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-bold ${
                                mentor.status === "Aktif"
                                  ? "bg-[#1B5E3A]/10 text-[#1B5E3A]"
                                  : "bg-gray-100 text-gray-500"
                              }`}
                            >
                              {mentor.status}
                            </span>
                          </td>

                          <td className="py-3.5 text-right">
                            <div className="inline-flex items-center gap-4">
                              <button
                                type="button"
                                onClick={() => {
                                  setDetailMentorId(mentor.id);
                                  setSiswaToAssignId("");
                                }}
                                className="inline-flex w-[78px] cursor-pointer items-center justify-between whitespace-nowrap text-xs font-bold tabular-nums text-[#1B5E3A] hover:underline"
                              >
                                <span>Siswa ({mentor.siswaCount})</span>
                                <ChevronRight className="h-3.5 w-3.5" />
                              </button>

                              <button
                                type="button"
                                onClick={() => bukaModalEdit(mentor)}
                                className="cursor-pointer text-xs font-semibold text-gray-500 hover:text-gray-900"
                              >
                                Edit
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="mt-4 overflow-x-auto">
              {riwayat.length === 0 ? (
                <p className="py-10 text-center text-xs text-gray-400">
                  Belum ada riwayat pembagian atau pemindahan mentor siswa.
                </p>
              ) : (
                <table className="w-full text-left">
                  <thead>
                    <tr className="border-b border-gray-100 text-[10px] font-bold uppercase tracking-wider text-gray-400">
                      <th className="pb-3">WAKTU</th>
                      <th className="pb-3">SISWA</th>
                      <th className="pb-3">MENTOR SEBELUMNYA</th>
                      <th className="pb-3">MENTOR BARU</th>
                      <th className="pb-3">KETERANGAN</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 text-xs">
                    {riwayat.map((item) => (
                      <tr key={item.id} className="hover:bg-gray-50/70">
                        <td className="py-3.5 pr-4 text-[11px] text-gray-500">
                          {formatWaktu(item.tanggal)}
                        </td>
                        <td className="py-3.5 pr-4 font-bold text-[#111827]">
                          {item.siswaNama}
                        </td>
                        <td className="py-3.5 pr-4 text-gray-500">{item.mentorLama}</td>
                        <td className="py-3.5 pr-4 font-bold text-[#1B5E3A]">
                          {item.mentorBaru}
                        </td>
                        <td className="py-3.5 text-gray-600">{item.alasan}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          )}
        </section>
      </div>

      {/* MODAL 1: KELOLA SISWA MILIK MENTOR TERTENTU */}
      {activeDetailMentor && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-gray-200 bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between border-b border-gray-100 pb-3.5">
              <div>
                <h3 className="text-base font-extrabold text-[#111827]">
                  Siswa Bimbingan — {activeDetailMentor.nama}
                </h3>
                <p className="text-xs text-gray-500">
                  {activeDetailMentor.jabatan} · Kapasitas{" "}
                  {activeDetailMentor.siswaCount} / {activeDetailMentor.kuotaIdeal} siswa
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDetailMentorId(null)}
                className="cursor-pointer rounded-lg p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {activeDetailMentor.status === "Aktif" && kandidatSiswaUntukDetail.length > 0 && (
              <form
                onSubmit={handleTambahSiswaKeMentor}
                className="mt-4 flex items-center gap-2 rounded-xl bg-[#F6F7F5] p-3"
              >
                <select
                  value={siswaToAssignId}
                  onChange={(e) => setSiswaToAssignId(e.target.value)}
                  className="flex-1 rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs text-gray-700 focus:border-[#1B5E3A] focus:outline-none"
                >
                  <option value="">+ Tugaskan siswa ke mentor ini...</option>
                  {kandidatSiswaUntukDetail.map((s) => (
                    <option key={s.id} value={String(s.id)}>
                      {s.nama} ({s.jurusan} — {s.mentorId ? s.mentorNama : "Belum ada mentor"})
                    </option>
                  ))}
                </select>
                <button
                  type="submit"
                  disabled={!siswaToAssignId}
                  className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-lg bg-[#1B5E3A] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#154A2E] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <UserPlus className="h-3.5 w-3.5" />
                  <span>Tugaskan</span>
                </button>
              </form>
            )}

            <div className="mt-4">
              {activeDetailMentor.siswaList.length === 0 ? (
                <p className="rounded-xl border border-dashed border-gray-200 py-8 text-center text-xs text-gray-400">
                  Belum ada siswa yang dibimbing oleh {activeDetailMentor.nama}.
                </p>
              ) : (
                <div className="divide-y divide-gray-100 rounded-xl border border-gray-200/80">
                  {activeDetailMentor.siswaList.map((s) => (
                    <div
                      key={s.id}
                      className="flex items-center justify-between gap-3 px-4 py-3"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <AvatarSiswa nama={s.nama} foto={s.foto} size="sm" />
                        <div className="min-w-0">
                          <p className="truncate text-xs font-bold text-[#111827]">
                            {s.nama}
                          </p>
                          <p className="text-[11px] text-gray-500">
                            {s.jurusan} · {s.kelas}
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => bukaModalPindah([s.id], activeDetailMentor.id)}
                        className="shrink-0 cursor-pointer rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-[11px] font-bold text-[#1B5E3A] transition hover:bg-[#1B5E3A] hover:text-white"
                      >
                        Pindah
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="mt-5 flex items-center justify-between border-t border-gray-100 pt-4">
              {activeDetailMentor.siswaList.length > 0 ? (
                <button
                  type="button"
                  onClick={() =>
                    bukaModalPindah(
                      activeDetailMentor.siswaList.map((s) => s.id),
                      activeDetailMentor.id
                    )
                  }
                  className="cursor-pointer text-xs font-bold text-[#1B5E3A] hover:underline"
                >
                  Pindahkan semua siswa ({activeDetailMentor.siswaList.length})
                </button>
              ) : (
                <span />
              )}

              <button
                type="button"
                onClick={() => setDetailMentorId(null)}
                className="cursor-pointer rounded-xl bg-[#0D3B22] px-4 py-2 text-xs font-bold text-white"
              >
                Selesai
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 2: BUAT / EDIT AKUN MENTOR */}
      {mentorModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4">
          <div className="max-h-[92vh] w-full max-w-md overflow-y-auto rounded-2xl border border-gray-200 bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-gray-100 pb-3.5">
              <div>
                <h3 className="text-base font-extrabold text-[#111827]">
                  {editingMentor ? "Edit Akun Mentor" : "Buat Akun Mentor Baru"}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setMentorModalOpen(false)}
                className="cursor-pointer rounded-lg p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSimpanMentor} className="mt-4 space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-gray-700">
                  Nama Lengkap & Gelar <span className="text-rose-600">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={formMentor.nama}
                  onChange={(e) => setFormMentor({ ...formMentor, nama: e.target.value })}
                  placeholder="Contoh: Budi Santoso, S.Kom"
                  className="mt-1 w-full rounded-xl border border-gray-200 bg-[#F6F7F5] px-3.5 py-2 text-xs text-gray-900 focus:border-[#1B5E3A] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700">
                  Jabatan / Divisi <span className="text-rose-600">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={formMentor.jabatan}
                  onChange={(e) => setFormMentor({ ...formMentor, jabatan: e.target.value })}
                  placeholder="Contoh: Lead Software Engineer"
                  className="mt-1 w-full rounded-xl border border-gray-200 bg-[#F6F7F5] px-3.5 py-2 text-xs text-gray-900 focus:border-[#1B5E3A] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700">
                  Email Login Mentor <span className="text-rose-600">*</span>
                </label>
                <input
                  type="email"
                  required
                  value={formMentor.email}
                  onChange={(e) => setFormMentor({ ...formMentor, email: e.target.value })}
                  placeholder="nama.mentor@perusahaan.co.id"
                  className="mt-1 w-full rounded-xl border border-gray-200 bg-[#F6F7F5] px-3.5 py-2 text-xs text-gray-900 focus:border-[#1B5E3A] focus:bg-white focus:outline-none"
                />
              </div>

              {!editingMentor ? (
                <div className="rounded-xl border border-amber-200/80 bg-amber-50/70 p-3">
                  <div className="flex items-center justify-between">
                    <label className="flex items-center gap-1.5 text-xs font-bold text-amber-950">
                      <KeyRound className="h-3.5 w-3.5 text-amber-600" />
                      <span>Password Sementara Login</span>
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        setFormMentor({
                          ...formMentor,
                          passwordSementaraText: buatPasswordSementara(),
                        })
                      }
                      className="inline-flex cursor-pointer items-center gap-1 text-[11px] font-bold text-[#1B5E3A] hover:underline"
                    >
                      <RefreshCw className="h-3 w-3" />
                      <span>Acak</span>
                    </button>
                  </div>
                  <div className="mt-1.5 flex items-center gap-2">
                    <input
                      type="text"
                      required
                      value={formMentor.passwordSementaraText}
                      onChange={(e) =>
                        setFormMentor({
                          ...formMentor,
                          passwordSementaraText: e.target.value,
                        })
                      }
                      className="flex-1 rounded-lg border border-amber-200 bg-white px-3 py-1.5 font-mono text-xs font-bold text-gray-900 focus:border-[#1B5E3A] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        salinInfoLogin(
                          { nama: formMentor.nama || "Mentor", email: formMentor.email || "-" },
                          formMentor.passwordSementaraText
                        )
                      }
                      className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-amber-200 bg-white px-2.5 py-1.5 text-[11px] font-bold text-gray-700 hover:bg-amber-100/50"
                    >
                      <Copy className="h-3 w-3" />
                      <span>Salin</span>
                    </button>
                  </div>
                  <p className="mt-1.5 text-[11px] text-amber-800">
                    Mentor wajib mengganti sandi sementara ini saat login pertama kali.
                  </p>
                </div>
              ) : (
                <div className="rounded-xl border border-gray-200 bg-[#F6F7F5] p-3">
                  <label className="flex cursor-pointer items-center gap-2 text-xs font-bold text-gray-800">
                    <input
                      type="checkbox"
                      checked={formMentor.resetPassword}
                      onChange={(e) =>
                        setFormMentor({ ...formMentor, resetPassword: e.target.checked })
                      }
                      className="h-3.5 w-3.5 rounded accent-[#1B5E3A]"
                    />
                    <span>Reset password ke sandi sementara baru</span>
                  </label>
                  {formMentor.resetPassword && (
                    <div className="mt-2 flex items-center gap-2">
                      <input
                        type="text"
                        value={formMentor.passwordSementaraText}
                        onChange={(e) =>
                          setFormMentor({
                            ...formMentor,
                            passwordSementaraText: e.target.value,
                          })
                        }
                        className="flex-1 rounded-lg border border-gray-200 bg-white px-3 py-1.5 font-mono text-xs font-bold text-gray-900"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          salinInfoLogin(
                            { nama: formMentor.nama, email: formMentor.email },
                            formMentor.passwordSementaraText
                          )
                        }
                        className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-[11px] font-bold text-gray-700"
                      >
                        <Copy className="h-3 w-3" />
                        <span>Salin</span>
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* Nomor WhatsApp (+62 auto strip) sejajar dengan Batas Ideal Siswa Bimbingan */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-bold text-gray-700">
                    Nomor WhatsApp <span className="text-rose-600">*</span>
                  </label>
                  <input
                    type="tel"
                    required
                    value={formMentor.noWa}
                    onChange={(e) =>
                      setFormMentor({
                        ...formMentor,
                        noWa: formatNomorWa(e.target.value),
                      })
                    }
                    placeholder="+62 812-xxxx-xxxx"
                    className="mt-1 w-full rounded-xl border border-gray-200 bg-[#F6F7F5] px-3.5 py-2 text-xs text-gray-900 focus:border-[#1B5E3A] focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700">
                    Batas Ideal Siswa Bimbingan
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={30}
                    value={formMentor.kuotaIdeal}
                    onChange={(e) =>
                      setFormMentor({ ...formMentor, kuotaIdeal: e.target.value })
                    }
                    className="mt-1 w-full rounded-xl border border-gray-200 bg-[#F6F7F5] px-3.5 py-2 text-xs text-gray-900 focus:border-[#1B5E3A] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 border-t border-gray-100 pt-4">
                {editingMentor ? (
                  <button
                    type="button"
                    onClick={() => handleToggleStatus(editingMentor)}
                    className={`cursor-pointer text-xs font-bold ${
                      editingMentor.status === "Aktif"
                        ? "text-rose-600 hover:underline"
                        : "text-[#1B5E3A] hover:underline"
                    }`}
                  >
                    {editingMentor.status === "Aktif"
                      ? "Nonaktifkan Akun"
                      : "Aktifkan Akun"}
                  </button>
                ) : (
                  <span />
                )}

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setMentorModalOpen(false)}
                    className="cursor-pointer rounded-xl border border-gray-200 bg-white px-4 py-2 text-xs font-bold text-gray-600 hover:bg-gray-50"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    className="cursor-pointer rounded-xl bg-[#1B5E3A] px-4 py-2 text-xs font-bold text-white hover:bg-[#154A2E]"
                  >
                    {editingMentor ? "Simpan" : "Buat Akun"}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 3: PINDAH / TENTUKAN MENTOR */}
      {reassignOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4">
          <div className="w-full max-w-lg rounded-2xl border border-gray-200 bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-gray-100 pb-3.5">
              <div>
                <h3 className="text-base font-extrabold text-[#111827]">
                  Atur / Pindah Akun Mentor Siswa
                </h3>
                <p className="text-xs text-gray-500">
                  Pilih satu atau beberapa siswa lalu tentukan akun mentor tujuannya
                </p>
              </div>
              <button
                type="button"
                onClick={() => setReassignOpen(false)}
                className="cursor-pointer rounded-lg p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSimpanPindah} className="mt-4 space-y-4">
              <div>
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-bold text-gray-700">
                    Pilih Siswa PKL ({selectedSiswaIds.length} dipilih)
                  </label>
                  {siswaBelumMentor.length > 0 && (
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedSiswaIds(siswaBelumMentor.map((s) => s.id))
                      }
                      className="cursor-pointer text-[11px] font-bold text-[#1B5E3A] hover:underline"
                    >
                      Pilih yang belum punya mentor ({siswaBelumMentor.length})
                    </button>
                  )}
                </div>

                <div className="mt-1.5 max-h-48 space-y-1.5 overflow-y-auto rounded-xl border border-gray-200 bg-[#F6F7F5] p-2.5">
                  {siswaAktif.map((s) => {
                    const checked = selectedSiswaIds.includes(s.id);
                    return (
                      <label
                        key={s.id}
                        className={`flex cursor-pointer items-center justify-between rounded-lg border px-3 py-2 text-xs transition ${
                          checked
                            ? "border-[#1B5E3A] bg-white font-semibold"
                            : "border-transparent bg-white/70 hover:bg-white"
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => togglePilihSiswa(s.id)}
                            className="h-3.5 w-3.5 rounded accent-[#1B5E3A]"
                          />
                          <div>
                            <p className="font-bold text-[#111827]">{s.nama}</p>
                            <p className="text-[11px] text-gray-500">
                              Saat ini: {s.mentorNama}
                            </p>
                          </div>
                        </div>
                        <span className="rounded-full bg-gray-100 px-2 py-0.5 text-[10px] font-bold text-gray-600">
                          {s.jurusan}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700">
                  Akun Mentor Tujuan <span className="text-rose-600">*</span>
                </label>
                <select
                  required
                  value={targetMentorId}
                  onChange={(e) => setTargetMentorId(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-gray-200 bg-[#F6F7F5] px-3.5 py-2 text-xs font-semibold text-gray-900 focus:border-[#1B5E3A] focus:bg-white focus:outline-none"
                >
                  <option value="">-- Pilih akun mentor aktif --</option>
                  {mentorAktifList.map((m) => (
                    <option key={m.id} value={String(m.id)}>
                      {m.nama} — {m.jabatan} ({m.siswaCount}/{m.kuotaIdeal} siswa)
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700">
                  Alasan / Catatan Perubahan
                </label>
                <input
                  type="text"
                  value={alasanPindah}
                  onChange={(e) => setAlasanPindah(e.target.value)}
                  placeholder="Contoh: Penyesuaian kuota bimbingan"
                  className="mt-1 w-full rounded-xl border border-gray-200 bg-[#F6F7F5] px-3.5 py-2 text-xs text-gray-900 focus:border-[#1B5E3A] focus:bg-white focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2 border-t border-gray-100 pt-4">
                <button
                  type="button"
                  onClick={() => setReassignOpen(false)}
                  className="cursor-pointer rounded-xl border border-gray-200 bg-white px-4 py-2 text-xs font-bold text-gray-600 hover:bg-gray-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={selectedSiswaIds.length === 0 || !targetMentorId}
                  className="cursor-pointer rounded-xl bg-[#1B5E3A] px-4 py-2 text-xs font-bold text-white hover:bg-[#154A2E] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Simpan & Catat Riwayat
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </PerusahaanLayout>
  );
}
