import { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  ArrowRightLeft,
  Building2,
  Calendar,
  CheckCircle2,
  GraduationCap,
  History,
  Plus,
  Search,
  UserCog,
  Users,
  X,
  XCircle,
} from "lucide-react";
import { getAdminSession } from "../../utils/adminAuth";
import {
  adminApi,
  loadAdminState,
  onAdminDataChange,
  syncAdminFromApi,
} from "../../utils/adminData";

const STATUS_META = {
  Aktif: {
    badge: "border-emerald-200 bg-emerald-50 text-emerald-700",
    label: "Aktif",
  },
  Pindah: {
    badge: "border-amber-200 bg-amber-50 text-amber-700",
    label: "Pindah (Arsip)",
  },
  Diputus: {
    badge: "border-rose-200 bg-rose-50 text-rose-700",
    label: "Diputus (Arsip)",
  },
  Selesai: {
    badge: "border-slate-200 bg-slate-100 text-slate-700",
    label: "Selesai",
  },
};

function todayIso() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(
    now.getDate()
  ).padStart(2, "0")}`;
}

export default function AdminPenempatan() {
  const [admin] = useState(() => getAdminSession());
  const [state, setState] = useState(() => loadAdminState());
  const [statusFilter, setStatusFilter] = useState("all");
  const [companyFilter, setCompanyFilter] = useState("all");
  const [search, setSearch] = useState("");

  // Modal Penempatan Baru
  const [createOpen, setCreateOpen] = useState(false);
  const [createForm, setCreateForm] = useState({
    siswa_id: "",
    perusahaan_id: "",
    mentor_id: "",
    guru_id: "",
    tanggal_mulai: todayIso(),
    tanggal_selesai: "",
  });
  const [createError, setCreateError] = useState("");

  // Modal Mutasi / Diputus / Selesai / Ganti Guru
  const [actionModal, setActionModal] = useState(null); // { mode: 'Pindah' | 'Diputus' | 'Selesai' | 'GantiGuru', penempatan }
  const [actionForm, setActionForm] = useState({
    tanggal_selesai: todayIso(),
    alasan_perubahan: "",
    new_perusahaan_id: "",
    new_mentor_id: "",
    new_guru_id: "",
    new_tanggal_mulai: todayIso(),
  });
  const [actionError, setActionError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [periodModalOpen, setPeriodModalOpen] = useState(false);
  const [periodForm, setPeriodForm] = useState({ name: "", start_date: todayIso(), end_date: "" });
  const [periodBusyId, setPeriodBusyId] = useState(null);
  const [periodFeedback, setPeriodFeedback] = useState("");

  useEffect(() => {
    const refresh = () => setState(loadAdminState());
    return onAdminDataChange(refresh);
  }, []);

  const userMap = useMemo(() => {
    const map = {};
    (state.users || []).forEach((u) => {
      map[Number(u.id)] = u;
    });
    return map;
  }, [state.users]);

  const companyMap = useMemo(() => {
    const map = {};
    (state.perusahaans || []).forEach((c) => {
      map[Number(c.id)] = c;
    });
    return map;
  }, [state.perusahaans]);

  const activeMentorsByCompany = useMemo(() => {
    const map = {};
    (state.users || []).forEach((u) => {
      if (u.role === "mentor" && u.is_active && u.perusahaan_id) {
        const key = Number(u.perusahaan_id);
        if (!map[key]) map[key] = [];
        map[key].push(u);
      }
    });
    return map;
  }, [state.users]);

  const activeStudentIds = useMemo(() => {
    const set = new Set();
    (state.penempatans || []).forEach((p) => {
      if (p.status === "Aktif") {
        set.add(Number(p.siswa_id));
      }
    });
    return set;
  }, [state.penempatans]);

  const availableStudents = useMemo(() => {
    return (state.users || []).filter(
      (u) => u.role === "siswa" && u.is_active && !activeStudentIds.has(Number(u.id))
    );
  }, [state.users, activeStudentIds]);

  const activeCompanies = useMemo(() => {
    return (state.perusahaans || []).filter((c) => c.is_active);
  }, [state.perusahaans]);

  const activeGurus = useMemo(() => {
    return (state.users || []).filter((u) => u.role === "guru" && u.is_active);
  }, [state.users]);

  const stats = useMemo(() => {
    const list = state.penempatans || [];
    return {
      total: list.length,
      aktif: list.filter((p) => p.status === "Aktif").length,
      pindah: list.filter((p) => p.status === "Pindah").length,
      diputus: list.filter((p) => p.status === "Diputus").length,
      selesai: list.filter((p) => p.status === "Selesai").length,
      belumDitempatkan: availableStudents.length,
    };
  }, [state.penempatans, availableStudents]);

  const enrichedPlacements = useMemo(() => {
    return (state.penempatans || [])
      .map((p) => ({
        ...p,
        siswa: userMap[Number(p.siswa_id)] || null,
        perusahaan: companyMap[Number(p.perusahaan_id)] || null,
        guru: userMap[Number(p.guru_id)] || null,
        mentor: p.mentor_id ? userMap[Number(p.mentor_id)] || null : null,
        mentors: activeMentorsByCompany[Number(p.perusahaan_id)] || [],
      }))
      .sort((a, b) => {
        if (a.status === "Aktif" && b.status !== "Aktif") return -1;
        if (a.status !== "Aktif" && b.status === "Aktif") return 1;
        return Number(b.id) - Number(a.id);
      });
  }, [state.penempatans, userMap, companyMap, activeMentorsByCompany]);

  const filteredPlacements = useMemo(() => {
    const q = search.trim().toLowerCase();
    return enrichedPlacements.filter((p) => {
      if (statusFilter !== "all" && p.status !== statusFilter) return false;
      if (companyFilter !== "all" && Number(p.perusahaan_id) !== Number(companyFilter)) {
        return false;
      }
      if (!q) return true;
      const haystack = [
        p.siswa?.name,
        p.siswa?.nisn,
        p.siswa?.kelas,
        p.perusahaan?.nama,
        p.mentor?.name,
        p.guru?.name,
        p.status,
        p.alasan_perubahan,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [enrichedPlacements, statusFilter, companyFilter, search]);

  async function handleCreatePeriod(e) {
    e.preventDefault();
    if (!periodForm.name.trim() || !periodForm.start_date || !periodForm.end_date) return;
    setSubmitting(true);
    try {
      const res = await adminApi.createPeriod({
        name: periodForm.name.trim(),
        start_date: periodForm.start_date,
        end_date: periodForm.end_date,
        status: "active",
      });
      if (!res?.ok) {
        setPeriodFeedback(res?.data?.message || "Gagal membuat periode PKL.");
        return;
      }
      await syncAdminFromApi();
      setPeriodModalOpen(false);
      setPeriodFeedback("Periode PKL baru berhasil ditambahkan.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleCloseAndDeactivatePeriod(period) {
    const ok = window.confirm(
      `Tutup periode "${period.name}" dan nonaktifkan seluruh akun siswa di periode ini?\n\n` +
      `• Siswa pada periode lain (beda angkatan/gelombang) TIDAK akan terpengaruh.\n` +
      `• Seluruh riwayat absensi, jurnal, dan nilai tetap tersimpan sebagai arsip selama maksimal 2 tahun.`
    );
    if (!ok) return;

    setPeriodBusyId(period.id);
    setPeriodFeedback("");
    try {
      const res = await adminApi.closeAndDeactivatePeriod(period.id);
      if (!res?.ok) {
        setPeriodFeedback(res?.data?.message || "Gagal menutup periode.");
        return;
      }
      await syncAdminFromApi();
      setPeriodFeedback(res.data?.message || "Periode ditutup dan akun siswa dinonaktifkan.");
    } finally {
      setPeriodBusyId(null);
    }
  }

  async function handleDownloadPeriodCsv(period) {
    setPeriodBusyId(period.id);
    try {
      const res = await adminApi.exportPeriodCsv(period.id, period.name);
      if (!res?.ok) {
        setPeriodFeedback("Gagal mengunduh file arsip CSV periode.");
      }
    } finally {
      setPeriodBusyId(null);
    }
  }

  function openCreateModal() {
    const defaultCompId = activeCompanies[0] ? String(activeCompanies[0].id) : "";
    const defaultMentors = defaultCompId ? activeMentorsByCompany[Number(defaultCompId)] || [] : [];
    setCreateError("");
    setCreateForm({
      siswa_id: availableStudents[0] ? String(availableStudents[0].id) : "",
      perusahaan_id: defaultCompId,
      mentor_id: defaultMentors[0] ? String(defaultMentors[0].id) : "",
      guru_id: activeGurus[0] ? String(activeGurus[0].id) : "",
      tanggal_mulai: todayIso(),
      tanggal_selesai: "",
    });
    setCreateOpen(true);
  }

  async function handleCreatePlacement(e) {
    e.preventDefault();
    setCreateError("");

    const siswaId = Number(createForm.siswa_id);
    const perusahaanId = Number(createForm.perusahaan_id);
    const guruId = Number(createForm.guru_id);

    if (!siswaId || !perusahaanId || !guruId || !createForm.tanggal_mulai) {
      setCreateError("Siswa, Perusahaan DUDI, Guru Pembimbing, dan Tanggal Mulai wajib diisi.");
      return;
    }

    if (createForm.tanggal_selesai && createForm.tanggal_selesai < createForm.tanggal_mulai) {
      setCreateError("Tanggal Selesai PKL tidak boleh lebih awal dari Tanggal Mulai.");
      return;
    }

    if (activeStudentIds.has(siswaId)) {
      setCreateError(
        "Siswa ini masih memiliki penempatan berstatus Aktif. Gunakan tombol Mutasi / Pindah pada baris aktifnya."
      );
      return;
    }

    const siswa = userMap[siswaId];
    const perusahaan = companyMap[perusahaanId];
    const guru = userMap[guruId];
    const mentorId = Number(createForm.mentor_id);
    const mentor = mentorId ? userMap[mentorId] : null;

    const current = loadAdminState();
    if (!current.activePeriodId) {
      setCreateError("Periode PKL aktif belum tersedia di sistem.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await adminApi.createPlacement({
        siswa_id: siswa?.profile?.id ?? siswaId,
        pkl_period_id: current.activePeriodId,
        perusahaan_id: perusahaanId,
        mentor_id: mentor?.profile?.id ?? (mentorId || null),
        teacher_id: guru?.profile?.id ?? guruId,
        start_date: createForm.tanggal_mulai,
        end_date: createForm.tanggal_selesai || null,
      });
      if (!res || !res.ok) {
        setCreateError(res?.data?.message || `Gagal menyimpan penempatan (HTTP ${res?.status || "Offline"}).`);
        return;
      }
      await syncAdminFromApi();
      setCreateOpen(false);
    } finally {
      setSubmitting(false);
    }
  }

  function openActionModal(mode, penempatan) {
    setActionError("");
    const alternativeCompany = activeCompanies.find(
      (c) => Number(c.id) !== Number(penempatan.perusahaan_id)
    );
    const alternativeGuru = activeGurus.find(
      (g) => Number(g.id) !== Number(penempatan.guru_id)
    );
    const companyMentors = activeMentorsByCompany[Number(penempatan.perusahaan_id)] || [];
    const alternativeMentor = companyMentors.find(
      (m) => Number(m.id) !== Number(penempatan.mentor_id)
    );
    const targetCompId = alternativeCompany
      ? String(alternativeCompany.id)
      : String(penempatan.perusahaan_id);
    const targetCompMentors = activeMentorsByCompany[Number(targetCompId)] || [];
    const today = todayIso();
    setActionForm({
      tanggal_selesai: today,
      alasan_perubahan: "",
      new_perusahaan_id: targetCompId,
      new_mentor_id:
        mode === "GantiMentor"
          ? alternativeMentor
            ? String(alternativeMentor.id)
            : ""
          : targetCompMentors[0]
          ? String(targetCompMentors[0].id)
          : "",
      new_guru_id:
        mode === "GantiGuru"
          ? alternativeGuru
            ? String(alternativeGuru.id)
            : ""
          : String(penempatan.guru_id || ""),
      new_tanggal_mulai: today,
    });
    setActionModal({ mode, penempatan });
  }

  async function handleConfirmAction(e) {
    e.preventDefault();
    setActionError("");
    if (!actionModal) return;

    const { mode, penempatan } = actionModal;
    const alasan = actionForm.alasan_perubahan.trim();

    if (mode === "GantiMentor") {
      if (!actionForm.new_mentor_id) {
        setActionError("Pilih Mentor Industri pengganti.");
        return;
      }
      if (Number(actionForm.new_mentor_id) === Number(penempatan.mentor_id)) {
        setActionError("Pilih mentor industri yang berbeda dari mentor saat ini.");
        return;
      }
      if (alasan.length < 5) {
        setActionError("Tuliskan alasan pergantian mentor minimal 5 karakter.");
        return;
      }

      setSubmitting(true);
      try {
        const newMentor = userMap[Number(actionForm.new_mentor_id)];
        const res = await adminApi.changePlacementMentor(penempatan.id, {
          mentor_id: newMentor?.profile?.id ?? Number(actionForm.new_mentor_id),
          effective_date: actionForm.tanggal_selesai,
          reason: alasan,
        });
        if (!res || !res.ok) {
          setActionError(res?.data?.message || "Gagal mengganti mentor industri.");
          return;
        }
        await syncAdminFromApi();
        setActionModal(null);
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (mode === "GantiGuru") {
      if (!actionForm.new_guru_id) {
        setActionError("Pilih Guru Pembimbing pengganti.");
        return;
      }
      if (Number(actionForm.new_guru_id) === Number(penempatan.guru_id)) {
        setActionError("Pilih guru pembimbing yang berbeda dari guru saat ini.");
        return;
      }
      if (alasan.length < 5) {
        setActionError("Tuliskan alasan pergantian guru minimal 5 karakter.");
        return;
      }

      setSubmitting(true);
      try {
        const newGuru = userMap[Number(actionForm.new_guru_id)];
        const res = await adminApi.changePlacementTeacher(penempatan.id, {
          teacher_id: newGuru?.profile?.id ?? Number(actionForm.new_guru_id),
          effective_date: actionForm.tanggal_selesai,
          reason: alasan,
        });
        if (!res || !res.ok) {
          setActionError(res?.data?.message || "Gagal mengganti guru pembimbing.");
          return;
        }
        await syncAdminFromApi();
        setActionModal(null);
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (!actionForm.tanggal_selesai) {
      setActionError("Tanggal selesai / efektif perubahan wajib diisi.");
      return;
    }

    if ((mode === "Pindah" || mode === "Diputus") && alasan.length < 8) {
      setActionError(
        "Tuliskan alasan resmi minimal 8 karakter untuk arsip historis (Non-Deletion Policy)."
      );
      return;
    }

    if (mode === "Pindah") {
      if (!actionForm.new_perusahaan_id || !actionForm.new_guru_id || !actionForm.new_tanggal_mulai) {
        setActionError("Perusahaan tujuan, Guru Pembimbing, dan Tanggal Mulai baru wajib diisi.");
        return;
      }
      if (Number(actionForm.new_perusahaan_id) === Number(penempatan.perusahaan_id)) {
        setActionError("Pilih perusahaan tujuan yang berbeda dari perusahaan sebelumnya.");
        return;
      }
    }

    setSubmitting(true);
    try {
      let res;
      if (mode === "Pindah") {
        const newPerusahaanId = Number(actionForm.new_perusahaan_id);
        const newGuruId = Number(actionForm.new_guru_id);
        const newGuru = userMap[newGuruId];
        const newMentorId = Number(actionForm.new_mentor_id);
        const newMentor = newMentorId ? userMap[newMentorId] : null;
        res = await adminApi.transferPlacement(penempatan.id, {
          transfer_date: actionForm.new_tanggal_mulai,
          reason: alasan,
          new_perusahaan_id: newPerusahaanId,
          new_mentor_id: newMentor?.profile?.id ?? (newMentorId || null),
          new_teacher_id: newGuru?.profile?.id ?? newGuruId,
        });
      } else if (mode === "Diputus") {
        res = await adminApi.terminatePlacement(penempatan.id, {
          end_date: actionForm.tanggal_selesai,
          reason: alasan,
        });
      } else {
        res = await adminApi.completePlacement(penempatan.id, {
          end_date: actionForm.tanggal_selesai,
          reason: alasan || "Masa PKL selesai.",
        });
      }

      if (!res || !res.ok) {
        setActionError(res?.data?.message || "Gagal memproses perubahan status penempatan.");
        return;
      }

      await syncAdminFromApi();
      setActionModal(null);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Header & Kebijakan Non-Deletion */}
      <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xs">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-[11px] font-semibold text-amber-800">
              <History className="h-3.5 w-3.5" />
              Non-Deletion Policy • Arsip Jurnal & Riwayat Mutasi Terjaga Utuh
            </div>
            <h1 className="mt-2.5 text-xl font-bold text-slate-900">
              Penempatan & Mutasi Siswa PKL
            </h1>
            <p className="mt-1 text-xs text-slate-500">
              Penempatan diikat ke entitas perusahaan dan guru pembimbing. Pergantian guru dapat dilakukan langsung tanpa memutus penempatan DUDI.
            </p>
          </div>

          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center justify-center gap-2 rounded-2xl bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-slate-800"
          >
            <Plus className="h-4 w-4" />
            Tempatkan Siswa Baru
          </button>
        </div>

        {/* KPI Cards */}
        <div className="mt-5 grid grid-cols-2 gap-3 border-t border-slate-100 pt-4 sm:grid-cols-5">
          <div className="rounded-2xl border border-slate-200/70 bg-slate-50/70 p-3.5">
            <p className="text-[11px] font-medium text-slate-500">Penempatan Aktif</p>
            <p className="mt-1 text-lg font-bold text-emerald-700">{stats.aktif} Siswa</p>
          </div>
          <div className="rounded-2xl border border-slate-200/70 bg-slate-50/70 p-3.5">
            <p className="text-[11px] font-medium text-slate-500">Belum Ditempatkan</p>
            <p className="mt-1 text-lg font-bold text-slate-900">{stats.belumDitempatkan} Siswa</p>
          </div>
          <div className="rounded-2xl border border-slate-200/70 bg-slate-50/70 p-3.5">
            <p className="text-[11px] font-medium text-slate-500">Riwayat Pindah</p>
            <p className="mt-1 text-lg font-bold text-amber-700">{stats.pindah} Arsip</p>
          </div>
          <div className="rounded-2xl border border-slate-200/70 bg-slate-50/70 p-3.5">
            <p className="text-[11px] font-medium text-slate-500">Riwayat Diputus</p>
            <p className="mt-1 text-lg font-bold text-rose-700">{stats.diputus} Arsip</p>
          </div>
          <div className="rounded-2xl border border-slate-200/70 bg-slate-50/70 p-3.5">
            <p className="text-[11px] font-medium text-slate-500">Selesai PKL</p>
            <p className="mt-1 text-lg font-bold text-slate-700">{stats.selesai} Siswa</p>
          </div>
        </div>
      </div>

      {/* Panel Manajemen Periode PKL & Kebijakan Retensi Arsip 2 Tahun (Poin 7) */}
      <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xs">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-sm font-bold text-slate-900">
              Manajemen Periode & Arsip 2 Tahun (Non-Deletion Lifecycle)
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Nonaktifkan akun siswa secara massal saat periode PKL selesai tanpa menghapus riwayat. Arsip disimpan otomatis maksimal 2 tahun (730 hari) dan dapat diunduh kapan saja dalam format CSV.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setPeriodForm({ name: "", start_date: todayIso(), end_date: "" });
              setPeriodModalOpen(true);
            }}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
          >
            <Plus className="h-3.5 w-3.5" />
            Tambah Periode PKL
          </button>
        </div>

        {periodFeedback && (
          <div className="mt-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-800">
            {periodFeedback}
          </div>
        )}

        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
          {(state.periods || []).map((period) => {
            const isCompleted = period.status === "completed";
            return (
              <div
                key={period.id}
                className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-bold text-slate-900">{period.name}</p>
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-[10px] font-semibold ${
                        isCompleted
                          ? "border-slate-200 bg-slate-200/70 text-slate-700"
                          : "border-emerald-200 bg-emerald-50 text-emerald-700"
                      }`}
                    >
                      {isCompleted ? "Selesai (Arsip)" : "Periode Aktif"}
                    </span>
                  </div>
                  <p className="mt-1 font-mono text-[11px] text-slate-600">
                    Jadwal: {period.start_date} s.d. {period.end_date}
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-500">
                    Total Penempatan: <strong>{period.placements_count ?? 0}</strong> • Batas Simpan Arsip 2 Tahun:{" "}
                    <strong>{period.retention_until || "-"}</strong>
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 border-t border-slate-200/70 pt-3">
                  <button
                    type="button"
                    disabled={periodBusyId === period.id}
                    onClick={() => handleDownloadPeriodCsv(period)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-sky-200 bg-sky-50 px-3 py-1.5 text-[11px] font-semibold text-sky-700 hover:bg-sky-100 disabled:opacity-50"
                  >
                    Unduh Rekap Arsip (CSV)
                  </button>

                  {!isCompleted && (
                    <button
                      type="button"
                      disabled={periodBusyId === period.id}
                      onClick={() => handleCloseAndDeactivatePeriod(period)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-[11px] font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-50"
                    >
                      Tutup Periode & Nonaktifkan Siswa
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Filter & Tabel Penempatan */}
      <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xs">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap gap-1.5">
            {[
              { key: "all", label: `Semua (${stats.total})` },
              { key: "Aktif", label: `Aktif (${stats.aktif})` },
              { key: "Pindah", label: `Pindah (${stats.pindah})` },
              { key: "Diputus", label: `Diputus (${stats.diputus})` },
              { key: "Selesai", label: `Selesai (${stats.selesai})` },
            ].map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setStatusFilter(tab.key)}
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                  statusFilter === tab.key
                    ? "bg-slate-900 text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200/70"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex flex-col gap-2 sm:flex-row">
            <select
              value={companyFilter}
              onChange={(e) => setCompanyFilter(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-slate-400 focus:outline-none"
            >
              <option value="all">Semua Perusahaan DUDI</option>
              {(state.perusahaans || []).map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nama}
                </option>
              ))}
            </select>

            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari siswa, NISN, perusahaan, guru..."
                className="w-full rounded-xl border border-slate-200 py-2 pr-3 pl-8 text-xs text-slate-700 placeholder:text-slate-400 focus:border-slate-400 focus:outline-none sm:w-64"
              />
            </div>
          </div>
        </div>

        <div className="mt-5 overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-[11px] font-semibold tracking-wide text-slate-500 uppercase">
                <th className="py-3 pr-4">Siswa PKL</th>
                <th className="px-3 py-3">Perusahaan Mitra & Mentor Aktif</th>
                <th className="px-3 py-3">Guru Pembimbing</th>
                <th className="px-3 py-3">Periode & Status</th>
                <th className="py-3 pl-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredPlacements.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-xs text-slate-400">
                    Tidak ada data penempatan yang sesuai dengan filter saat ini.
                  </td>
                </tr>
              ) : (
                filteredPlacements.map((item) => {
                  const meta = STATUS_META[item.status] || STATUS_META.Aktif;
                  const isAktif = item.status === "Aktif";

                  return (
                    <tr
                      key={item.id}
                      className={isAktif ? "hover:bg-slate-50/70" : "bg-slate-50/40 text-slate-600"}
                    >
                      <td className="py-3.5 pr-4">
                        <p className="font-semibold text-slate-900">
                          {item.siswa?.name || `Siswa #${item.siswa_id}`}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          NISN: {item.siswa?.nisn || "-"} • {item.siswa?.kelas || item.siswa?.jurusan || "-"}
                        </p>
                      </td>

                      <td className="px-3 py-3.5">
                        <p className="flex items-center gap-1.5 font-semibold text-slate-800">
                          <Building2 className="h-3.5 w-3.5 text-sky-600" />
                          {item.perusahaan?.nama || `Perusahaan #${item.perusahaan_id}`}
                        </p>
                        <p className="mt-0.5 flex items-center gap-1 text-[11px] text-slate-500">
                          <Users className="h-3 w-3 text-slate-400" />
                          {item.mentor
                            ? `Mentor Siswa: ${item.mentor.name}${item.mentors.length > 1 ? ` (${item.mentors.length} mentor di DUDI)` : ""}`
                            : item.mentors.length > 0
                            ? `Mentor DUDI: ${item.mentors.map((m) => m.name).join(", ")}`
                            : "Belum ada mentor aktif di kantor ini"}
                        </p>
                      </td>

                      <td className="px-3 py-3.5">
                        <p className="flex items-center gap-1.5 font-medium text-slate-800">
                          <GraduationCap className="h-3.5 w-3.5 text-indigo-600" />
                          {item.guru?.name || `Guru #${item.guru_id}`}
                        </p>
                        <p className="text-[11px] text-slate-400">TA {item.tahun_ajaran}</p>
                      </td>

                      <td className="px-3 py-3.5">
                        <div className="space-y-1">
                          <span
                            className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${meta.badge}`}
                          >
                            {meta.label}
                          </span>
                          <p className="flex items-center gap-1 font-mono text-[11px] text-slate-600">
                            <Calendar className="h-3 w-3 text-slate-400" />
                            {item.tanggal_mulai} s.d. {item.tanggal_selesai || "Sekarang"}
                          </p>
                          {item.alasan_perubahan && (
                            <p className="max-w-xs rounded-lg border border-slate-200/80 bg-white px-2 py-1 text-[11px] text-slate-600">
                              <span className="font-semibold">Catatan:</span> {item.alasan_perubahan}
                            </p>
                          )}
                        </div>
                      </td>

                      <td className="py-3.5 pl-3 text-right">
                        {isAktif ? (
                          <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => openActionModal("GantiMentor", item)}
                              className="inline-flex items-center gap-1 rounded-xl border border-sky-200 bg-sky-50/80 px-2.5 py-1.5 text-[11px] font-semibold text-sky-700 hover:bg-sky-100"
                              title="Ganti mentor industri khusus siswa ini tanpa memutus penempatan"
                            >
                              <UserCog className="h-3 w-3" />
                              Ganti Mentor
                            </button>

                            <button
                              type="button"
                              onClick={() => openActionModal("GantiGuru", item)}
                              className="inline-flex items-center gap-1 rounded-xl border border-indigo-200 bg-indigo-50/80 px-2.5 py-1.5 text-[11px] font-semibold text-indigo-700 hover:bg-indigo-100"
                              title="Ganti guru pembimbing tanpa mutasi DUDI"
                            >
                              <UserCog className="h-3 w-3" />
                              Ganti Guru
                            </button>

                            <button
                              type="button"
                              onClick={() => openActionModal("Pindah", item)}
                              className="inline-flex items-center gap-1 rounded-xl border border-amber-200 bg-amber-50/80 px-2.5 py-1.5 text-[11px] font-semibold text-amber-800 hover:bg-amber-100"
                              title="Arsipkan tempat lama sebagai Pindah dan buat penempatan baru"
                            >
                              <ArrowRightLeft className="h-3 w-3" />
                              Mutasi
                            </button>

                            <button
                              type="button"
                              onClick={() => openActionModal("Diputus", item)}
                              className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-rose-50/80 px-2.5 py-1.5 text-[11px] font-semibold text-rose-700 hover:bg-rose-100"
                              title="Tandai penempatan diputus tanpa menghapus arsip"
                            >
                              <XCircle className="h-3 w-3" />
                              Diputus
                            </button>

                            <button
                              type="button"
                              onClick={() => openActionModal("Selesai", item)}
                              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-50"
                              title="Tandai masa PKL telah selesai"
                            >
                              <CheckCircle2 className="h-3 w-3 text-emerald-600" />
                              Selesai
                            </button>
                          </div>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-400">
                            Arsip Terkunci
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {periodModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between border-b border-slate-100 pb-3">
              <div>
                <h2 className="text-base font-bold text-slate-900">Tambah Periode PKL Baru</h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Pisahkan periode antar angkatan/gelombang agar masa aktif akun siswa tidak bentrok.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPeriodModalOpen(false)}
                className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleCreatePeriod} className="mt-4 space-y-3 text-xs">
              <div>
                <label className="mb-1 block font-semibold text-slate-700">Nama Periode *</label>
                <input
                  type="text"
                  placeholder="Contoh: Gelombang 1 - Kelas XI (2026/2027)"
                  value={periodForm.name}
                  onChange={(e) => setPeriodForm({ ...periodForm, name: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-slate-800"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">Tanggal Mulai *</label>
                  <input
                    type="date"
                    value={periodForm.start_date}
                    onChange={(e) => setPeriodForm({ ...periodForm, start_date: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-slate-800"
                    required
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">Tanggal Selesai *</label>
                  <input
                    type="date"
                    value={periodForm.end_date}
                    onChange={(e) => setPeriodForm({ ...periodForm, end_date: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-slate-800"
                    required
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
                <button
                  type="button"
                  onClick={() => setPeriodModalOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 font-semibold text-slate-600"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-xl bg-slate-900 px-4 py-2 font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
                >
                  {submitting ? "Menyimpan..." : "Simpan Periode"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Penempatan Siswa Baru */}
      {createOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between border-b border-slate-100 pb-4">
              <div>
                <h2 className="text-base font-bold text-slate-900">Tempatkan Siswa PKL Baru</h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Menghubungkan siswa aktif ke perusahaan DUDI dan guru pembimbing untuk tahun ajaran {state.tahunAjaranAktif}.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleCreatePlacement} className="mt-4 space-y-4 text-xs">
              {createError && (
                <div className="rounded-2xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 font-medium text-rose-700">
                  {createError}
                </div>
              )}

              {availableStudents.length === 0 ? (
                <div className="flex items-start gap-2 rounded-2xl border border-amber-200 bg-amber-50 p-3.5 text-amber-800">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <p>
                    Semua akun siswa aktif saat ini sudah memiliki penempatan PKL aktif. Untuk memindahkan siswa ke perusahaan lain, gunakan tombol <strong>Mutasi</strong> pada tabel penempatan.
                  </p>
                </div>
              ) : (
                <>
                  <div>
                    <label className="mb-1 block font-semibold text-slate-700">Pilih Siswa *</label>
                    <select
                      value={createForm.siswa_id}
                      onChange={(e) => setCreateForm({ ...createForm, siswa_id: e.target.value })}
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-medium text-slate-800"
                      required
                    >
                      <option value="">-- Pilih Siswa --</option>
                      {availableStudents.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name} — NISN {s.nisn || "-"} ({s.kelas || s.jurusan || "-"}){s.is_activated === false ? " — [Belum Aktivasi]" : ""}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="mb-1 block font-semibold text-slate-700">
                      Perusahaan Mitra *
                    </label>
                    <select
                      value={createForm.perusahaan_id}
                      onChange={(e) => {
                        const nextCompId = e.target.value;
                        const compMentors = nextCompId
                          ? activeMentorsByCompany[Number(nextCompId)] || []
                          : [];
                        setCreateForm({
                          ...createForm,
                          perusahaan_id: nextCompId,
                          mentor_id: compMentors[0] ? String(compMentors[0].id) : "",
                        });
                      }}
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-medium text-slate-800"
                      required
                    >
                      <option value="">-- Pilih Perusahaan DUDI Aktif --</option>
                      {activeCompanies.map((c) => {
                        const mCount = (activeMentorsByCompany[Number(c.id)] || []).length;
                        return (
                          <option key={c.id} value={c.id}>
                            {c.nama} ({c.mode_kerja} • {mCount} mentor aktif)
                          </option>
                        );
                      })}
                    </select>
                  </div>

                  <div>
                    <label className="mb-1 block font-semibold text-slate-700">
                      Mentor Industri (Spesifik Siswa)
                    </label>
                    <select
                      value={createForm.mentor_id}
                      onChange={(e) => setCreateForm({ ...createForm, mentor_id: e.target.value })}
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-medium text-slate-800"
                    >
                      <option value="">-- Otomatis / Belum Ditentukan --</option>
                      {(activeMentorsByCompany[Number(createForm.perusahaan_id)] || []).map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.name} {m.jabatan ? `(${m.jabatan})` : ""}
                        </option>
                      ))}
                    </select>
                    <p className="mt-1 text-[11px] text-slate-500">
                      Jika satu perusahaan memiliki beberapa mentor, pilih mentor khusus yang membimbing siswa ini.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block font-semibold text-slate-700">
                        Guru Pembimbing *
                      </label>
                      <select
                        value={createForm.guru_id}
                        onChange={(e) => setCreateForm({ ...createForm, guru_id: e.target.value })}
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-medium text-slate-800"
                        required
                      >
                        <option value="">-- Pilih Guru --</option>
                        {activeGurus.map((g) => (
                          <option key={g.id} value={g.id}>
                            {g.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="mb-1 block font-semibold text-slate-700">
                        Tanggal Mulai PKL *
                      </label>
                      <input
                        type="date"
                        value={createForm.tanggal_mulai}
                        onChange={(e) =>
                          setCreateForm({ ...createForm, tanggal_mulai: e.target.value })
                        }
                        className="w-full rounded-xl border border-slate-200 px-3 py-2 text-slate-800"
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block font-semibold text-slate-700">
                      Tanggal Selesai PKL <span className="font-normal text-slate-400">(Opsional)</span>
                    </label>
                    <input
                      type="date"
                      min={createForm.tanggal_mulai || undefined}
                      value={createForm.tanggal_selesai}
                      onChange={(e) => setCreateForm({ ...createForm, tanggal_selesai: e.target.value })}
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 text-slate-800"
                    />
                    <p className="mt-1 text-[11px] text-slate-400">
                      Kosongkan jika tanggal selesai belum pasti; tetap dapat diisi nanti lewat tombol Selesai.
                    </p>
                  </div>
                </>
              )}

              <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="rounded-xl border border-slate-200 bg-white px-4 py-2 font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Batal
                </button>
                {availableStudents.length > 0 && (
                  <button
                    type="submit"
                    disabled={submitting}
                    className="rounded-xl bg-slate-900 px-4 py-2 font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
                  >
                    {submitting ? "Menyimpan..." : "Simpan Penempatan"}
                  </button>
                )}
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Ganti Guru / Mutasi (Pindah) / Diputus / Selesai */}
      {actionModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between border-b border-slate-100 pb-4">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  {actionModal.mode === "GantiMentor" && "Ganti Mentor Industri Siswa"}
                  {actionModal.mode === "GantiGuru" && "Ganti Guru Pembimbing"}
                  {actionModal.mode === "Pindah" && "Mutasi / Pindah Tempat PKL"}
                  {actionModal.mode === "Diputus" && "Pemutusan Penempatan PKL (Di-Cut)"}
                  {actionModal.mode === "Selesai" && "Selesaikan Masa Penempatan PKL"}
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Siswa: <strong>{actionModal.penempatan.siswa?.name}</strong> • Kantor:{" "}
                  <strong>{actionModal.penempatan.perusahaan?.nama}</strong>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActionModal(null)}
                className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleConfirmAction} className="mt-4 space-y-4 text-xs">
              {actionError && (
                <div className="rounded-2xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 font-medium text-rose-700">
                  {actionError}
                </div>
              )}

              {actionModal.mode === "GantiMentor" ? (
                <>
                  <div className="rounded-2xl border border-sky-200 bg-sky-50/70 p-3 text-[11px] text-sky-900">
                    Pergantian mentor industri berlaku khusus untuk siswa ini di{" "}
                    <strong>{actionModal.penempatan.perusahaan?.nama}</strong> tanpa memutus riwayat absensi & jurnal.
                  </div>

                  <div>
                    <label className="mb-1 block font-semibold text-slate-700">
                      Mentor Industri Saat Ini
                    </label>
                    <input
                      type="text"
                      value={actionModal.penempatan.mentor?.name || "Belum ditentukan"}
                      disabled
                      className="w-full rounded-xl border border-slate-200 bg-slate-100 px-3 py-2 text-slate-600"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block font-semibold text-slate-700">
                      Mentor Industri Pengganti *
                    </label>
                    <select
                      value={actionForm.new_mentor_id}
                      onChange={(e) =>
                        setActionForm({ ...actionForm, new_mentor_id: e.target.value })
                      }
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-medium text-slate-800"
                      required
                    >
                      <option value="">-- Pilih Mentor Pengganti di Kantor Ini --</option>
                      {(activeMentorsByCompany[Number(actionModal.penempatan.perusahaan_id)] || []).map(
                        (m) => (
                          <option
                            key={m.id}
                            value={m.id}
                            disabled={Number(m.id) === Number(actionModal.penempatan.mentor_id)}
                          >
                            {m.name} {m.jabatan ? `(${m.jabatan})` : ""}
                            {Number(m.id) === Number(actionModal.penempatan.mentor_id)
                              ? " (Saat Ini)"
                              : ""}
                          </option>
                        )
                      )}
                    </select>
                  </div>

                  <div>
                    <label className="mb-1 block font-semibold text-slate-700">
                      Tanggal Efektif Pergantian
                    </label>
                    <input
                      type="date"
                      value={actionForm.tanggal_selesai}
                      onChange={(e) =>
                        setActionForm({ ...actionForm, tanggal_selesai: e.target.value })
                      }
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 text-slate-800"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block font-semibold text-slate-700">
                      Alasan Pergantian Mentor *
                    </label>
                    <textarea
                      rows={3}
                      value={actionForm.alasan_perubahan}
                      onChange={(e) =>
                        setActionForm({ ...actionForm, alasan_perubahan: e.target.value })
                      }
                      placeholder="Contoh: Pembagian tim divisi UI/UX dan Backend di perusahaan mitra."
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 text-slate-800"
                      required
                    />
                  </div>
                </>
              ) : actionModal.mode === "GantiGuru" ? (
                <>
                  <div className="rounded-2xl border border-indigo-200 bg-indigo-50/70 p-3 text-[11px] text-indigo-900">
                    Pergantian guru pembimbing tidak memutus penempatan siswa di{" "}
                    <strong>{actionModal.penempatan.perusahaan?.nama}</strong>. Riwayat penugasan guru lama tetap tercatat di sistem.
                  </div>

                  <div>
                    <label className="mb-1 block font-semibold text-slate-700">
                      Guru Pembimbing Baru *
                    </label>
                    <select
                      value={actionForm.new_guru_id}
                      onChange={(e) =>
                        setActionForm({ ...actionForm, new_guru_id: e.target.value })
                      }
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-medium text-slate-800"
                      required
                    >
                      <option value="">-- Pilih Guru Pembimbing Pengganti --</option>
                      {activeGurus.map((g) => (
                        <option
                          key={g.id}
                          value={g.id}
                          disabled={Number(g.id) === Number(actionModal.penempatan.guru_id)}
                        >
                          {g.name}
                          {Number(g.id) === Number(actionModal.penempatan.guru_id)
                            ? " (Guru Saat Ini)"
                            : ""}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="mb-1 block font-semibold text-slate-700">
                      Tanggal Efektif Pergantian *
                    </label>
                    <input
                      type="date"
                      value={actionForm.tanggal_selesai}
                      onChange={(e) =>
                        setActionForm({ ...actionForm, tanggal_selesai: e.target.value })
                      }
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 text-slate-800"
                      required
                    />
                  </div>

                  <div>
                    <label className="mb-1 block font-semibold text-slate-700">
                      Alasan Pergantian Guru *
                    </label>
                    <textarea
                      rows={3}
                      value={actionForm.alasan_perubahan}
                      onChange={(e) =>
                        setActionForm({ ...actionForm, alasan_perubahan: e.target.value })
                      }
                      placeholder="Contoh: Penyesuaian distribusi beban bimbingan guru semester genap."
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 text-slate-800"
                      required
                    />
                  </div>
                </>
              ) : (
                <>
                  <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-3 text-[11px] text-amber-900">
                    <strong>Non-Deletion Policy:</strong> Baris penempatan di{" "}
                    <strong>{actionModal.penempatan.perusahaan?.nama}</strong> tidak akan dihapus, melainkan disimpan sebagai arsip berstatus{" "}
                    <strong>{actionModal.mode}</strong> agar seluruh jurnal harian dan absensi lama tetap utuh.
                  </div>

                  <div>
                    <label className="mb-1 block font-semibold text-slate-700">
                      Tanggal Selesai di Tempat Lama *
                    </label>
                    <input
                      type="date"
                      value={actionForm.tanggal_selesai}
                      onChange={(e) =>
                        setActionForm({ ...actionForm, tanggal_selesai: e.target.value })
                      }
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 text-slate-800"
                      required
                    />
                  </div>

                  <div>
                    <label className="mb-1 block font-semibold text-slate-700">
                      Alasan / Keterangan Resmi{" "}
                      {actionModal.mode === "Selesai" ? "(Opsional)" : "*"}
                    </label>
                    <textarea
                      rows={3}
                      value={actionForm.alasan_perubahan}
                      onChange={(e) =>
                        setActionForm({ ...actionForm, alasan_perubahan: e.target.value })
                      }
                      placeholder={
                        actionModal.mode === "Pindah"
                          ? "Contoh: Penyesuaian kompetensi pengembangan aplikasi web atas persetujuan sekolah & DUDI."
                          : actionModal.mode === "Diputus"
                          ? "Contoh: Restrukturisasi tim internal perusahaan per surat pemberitahuan DUDI."
                          : "Contoh: Telah menuntaskan seluruh periode PKL semester ganjil."
                      }
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 text-slate-800"
                    />
                  </div>

                  {actionModal.mode === "Pindah" && (
                    <div className="space-y-3 rounded-2xl border border-emerald-200 bg-emerald-50/40 p-4">
                      <p className="font-bold text-slate-800">
                        Data Penempatan Baru (Status: Aktif)
                      </p>

                      <div>
                        <label className="mb-1 block font-semibold text-slate-700">
                          Perusahaan DUDI Tujuan *
                        </label>
                        <select
                          value={actionForm.new_perusahaan_id}
                          onChange={(e) => {
                            const nextCompId = e.target.value;
                            const compMentors = nextCompId
                              ? activeMentorsByCompany[Number(nextCompId)] || []
                              : [];
                            setActionForm({
                              ...actionForm,
                              new_perusahaan_id: nextCompId,
                              new_mentor_id: compMentors[0] ? String(compMentors[0].id) : "",
                            });
                          }}
                          className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-medium text-slate-800"
                          required
                        >
                          <option value="">-- Pilih Perusahaan Tujuan --</option>
                          {activeCompanies.map((c) => (
                            <option
                              key={c.id}
                              value={c.id}
                              disabled={Number(c.id) === Number(actionModal.penempatan.perusahaan_id)}
                            >
                              {c.nama}
                              {Number(c.id) === Number(actionModal.penempatan.perusahaan_id)
                                ? " (Kantor Saat Ini)"
                                : ""}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="mb-1 block font-semibold text-slate-700">
                          Mentor Industri Tujuan
                        </label>
                        <select
                          value={actionForm.new_mentor_id}
                          onChange={(e) =>
                            setActionForm({ ...actionForm, new_mentor_id: e.target.value })
                          }
                          className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-medium text-slate-800"
                        >
                          <option value="">-- Otomatis / Belum Ditentukan --</option>
                          {(activeMentorsByCompany[Number(actionForm.new_perusahaan_id)] || []).map(
                            (m) => (
                              <option key={m.id} value={m.id}>
                                {m.name} {m.jabatan ? `(${m.jabatan})` : ""}
                              </option>
                            )
                          )}
                        </select>
                      </div>

                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div>
                          <label className="mb-1 block font-semibold text-slate-700">
                            Guru Pembimbing *
                          </label>
                          <select
                            value={actionForm.new_guru_id}
                            onChange={(e) =>
                              setActionForm({ ...actionForm, new_guru_id: e.target.value })
                            }
                            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-medium text-slate-800"
                            required
                          >
                            {activeGurus.map((g) => (
                              <option key={g.id} value={g.id}>
                                {g.name}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label className="mb-1 block font-semibold text-slate-700">
                            Tanggal Mulai Baru *
                          </label>
                          <input
                            type="date"
                            value={actionForm.new_tanggal_mulai}
                            onChange={(e) =>
                              setActionForm({ ...actionForm, new_tanggal_mulai: e.target.value })
                            }
                            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-slate-800"
                            required
                          />
                        </div>
                      </div>
                    </div>
                  )}
                </>
              )}

              <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => setActionModal(null)}
                  className="rounded-xl border border-slate-200 bg-white px-4 py-2 font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className={`rounded-xl px-4 py-2 font-semibold text-white disabled:opacity-50 ${
                    actionModal.mode === "Diputus"
                      ? "bg-rose-600 hover:bg-rose-700"
                      : "bg-slate-900 hover:bg-slate-800"
                  }`}
                >
                  {submitting
                    ? "Memproses..."
                    : actionModal.mode === "GantiMentor"
                    ? "Simpan Pergantian Mentor"
                    : actionModal.mode === "GantiGuru"
                    ? "Simpan Pergantian Guru"
                    : actionModal.mode === "Pindah"
                    ? "Proses Mutasi & Aktifkan Baru"
                    : actionModal.mode === "Diputus"
                    ? "Konfirmasi Pemutusan"
                    : "Tandai Selesai"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
