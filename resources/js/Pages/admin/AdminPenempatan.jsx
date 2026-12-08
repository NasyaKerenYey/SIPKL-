import { SelectField } from "../../component/mentor/ui";
import ConfirmDialog from "../../component/ui/ConfirmDialog";
import AdminRekapPenilaian from "./AdminRekapPenilaian";
import { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  ArrowRight,
  ArrowRightLeft,
  Award,
  Building2,
  Calendar,
  CheckCircle2,
  CheckSquare,
  ChevronDown,
  ChevronRight,
  Download,
  GraduationCap,
  Lock,
  MoreHorizontal,
  Plus,
  Search,
  ShieldAlert,
  User,
  X,
  XCircle,
} from "lucide-react";
import {
  adminApi,
  loadAdminState,
  onAdminDataChange,
  syncAdminFromApi,
} from "../../utils/adminData";

const BULAN_ID = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "Mei",
  "Jun",
  "Jul",
  "Agu",
  "Sep",
  "Okt",
  "Nov",
  "Des",
];

function todayIso() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(
    now.getDate()
  ).padStart(2, "0")}`;
}

function formatShortDateId(iso) {
  if (!iso) return "";
  const parts = String(iso).slice(0, 10).split("-");
  if (parts.length !== 3) return String(iso);
  const year = parts[0];
  const monthIdx = Math.max(0, Math.min(11, Number(parts[1]) - 1));
  const day = Number(parts[2]);
  return `${day} ${BULAN_ID[monthIdx]} ${year}`;
}

function formatPeriodRange(startIso, endIso) {
  if (!startIso && !endIso) return "—";
  const startPart = startIso ? formatShortDateId(startIso) : "";
  const endPart = endIso ? formatShortDateId(endIso) : "Selesai Periode";
  if (startPart && endIso) {
    const sYear = String(startIso).slice(0, 4);
    const eYear = String(endIso).slice(0, 4);
    if (sYear === eYear) {
      const sParts = String(startIso).slice(0, 10).split("-");
      const sDay = Number(sParts[2]);
      const sMonth = BULAN_ID[Math.max(0, Math.min(11, Number(sParts[1]) - 1))];
      return `${sDay} ${sMonth} – ${endPart}`;
    }
  }
  return `${startPart} – ${endPart}`;
}

function getInitial(name = "") {
  return (String(name).trim().charAt(0) || "S").toUpperCase();
}

function resolveStatusCategory(p, today) {
  if (!p) return "belum";
  const raw = String(p.status || "").toLowerCase();
  if (
    raw === "selesai" ||
    raw === "inactive" ||
    raw === "diputus" ||
    raw === "pindah" ||
    raw === "nonactive"
  ) {
    return "selesai";
  }
  if (p.tanggal_selesai && p.tanggal_selesai < today) {
    return "selesai";
  }
  return "aktif";
}

function resolveGradeInfo(assessment) {
  if (!assessment) {
    return { score: null, status: "Belum dinilai", tone: "none" };
  }

  const hasFinal =
    assessment.nilai_akhir !== null &&
    assessment.nilai_akhir !== undefined &&
    !Number.isNaN(Number(assessment.nilai_akhir));

  const rawStatus = String(assessment.status || "").toLowerCase();
  const isWaiting =
    rawStatus === "submitted" ||
    rawStatus === "menunggu" ||
    rawStatus === "pending" ||
    rawStatus === "draft";

  if (hasFinal) {
    const score = Math.round(Number(assessment.nilai_akhir));
    if (isWaiting && !assessment.is_released && !assessment.released_at) {
      return { score, status: "Menunggu", tone: "waiting" };
    }
    return { score, status: "Final", tone: "final" };
  }

  const hasDudi =
    assessment.nilai_mentor !== null &&
    assessment.nilai_mentor !== undefined &&
    !Number.isNaN(Number(assessment.nilai_mentor));
  const hasGuru =
    assessment.nilai_guru !== null &&
    assessment.nilai_guru !== undefined &&
    !Number.isNaN(Number(assessment.nilai_guru));

  if (hasDudi || hasGuru) {
    const score =
      hasDudi && hasGuru
        ? Math.round((Number(assessment.nilai_mentor) + Number(assessment.nilai_guru)) / 2)
        : Math.round(Number(hasDudi ? assessment.nilai_mentor : assessment.nilai_guru));
    return { score, status: "Menunggu", tone: "waiting" };
  }

  return { score: null, status: "Belum dinilai", tone: "none" };
}

export default function AdminPenempatan() {
  const [state, setState] = useState(() => loadAdminState());
  const [statusTab, setStatusTab] = useState("all");
  const [periodFilter, setPeriodFilter] = useState("all");
  const [companyFilter, setCompanyFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [showAllMobile, setShowAllMobile] = useState(false);

  const [openMenuId, setOpenMenuId] = useState(null);
  const [selectMode, setSelectMode] = useState(false);
  const [selectedRowKeys, setSelectedRowKeys] = useState([]);
  const [toastMsg, setToastMsg] = useState("");
  const [confirmDialog, setConfirmDialog] = useState(null);
  const [confirmLoading, setConfirmLoading] = useState(false);

  // Modal Tambah Penempatan (Multi-Select Siswa)
  const [createOpen, setCreateOpen] = useState(false);
  const [selectedStudentIds, setSelectedStudentIds] = useState([]);
  const [studentPickerSearch, setStudentPickerSearch] = useState("");
  const [studentPickerKelas, setStudentPickerKelas] = useState("all");
  const [createForm, setCreateForm] = useState({
    perusahaan_id: "",
    guru_id: "",
    nomor_surat_masuk: "",
    tanggal_mulai: todayIso(),
    tanggal_selesai: "",
  });
  const [createError, setCreateError] = useState("");

  // Modal Aksi Penempatan (Ganti Guru, Mutasi DUDI, Selesai, Putus)
  const [actionModal, setActionModal] = useState(null);
  const [actionForm, setActionForm] = useState({
    tanggal_selesai: todayIso(),
    alasan_perubahan: "",
    nomor_surat_masuk: "",
    new_perusahaan_id: "",
    new_guru_id: "",
    new_tanggal_mulai: todayIso(),
  });
  const [actionError, setActionError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Modal Rincian & Finalisasi Nilai Siswa (Read-Only + Finalisasi Terkunci)
  const [gradeModalRowKey, setGradeModalRowKey] = useState(null);
  const [emergencyMode, setEmergencyMode] = useState(false);
  const [gradeForm, setGradeForm] = useState({
    nilai_dudi: "",
    nilai_guru: "",
    nilai_akhir: "",
    alasan_darurat: "",
  });
  const [gradeError, setGradeError] = useState("");

  // Modal Rekap Penilaian
  const [rekapOpen, setRekapOpen] = useState(false);

  const showToast = (msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(""), 4500);
  };

  useEffect(() => {
    const refresh = () => setState(loadAdminState());
    return onAdminDataChange(refresh);
  }, []);

  useEffect(() => {
    const closeMenu = () => setOpenMenuId(null);
    document.addEventListener("click", closeMenu);
    return () => document.removeEventListener("click", closeMenu);
  }, []);

  useEffect(() => {
    setShowAllMobile(false);
    setSelectedRowKeys([]);
  }, [statusTab, periodFilter, companyFilter, search]);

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

  // Akun PIC DUDI per perusahaan (1 Perusahaan = 1 Akun DUDI)
  const picByCompany = useMemo(() => {
    const map = {};
    (state.users || []).forEach((u) => {
      if (
        (u.role === "mentor" || u.role === "perusahaan" || u.role === "dudi") &&
        u.perusahaan_id
      ) {
        const cid = Number(u.perusahaan_id);
        if (!map[cid] || u.is_active) {
          map[cid] = u;
        }
      }
    });
    return map;
  }, [state.users]);

  const assessmentByPlacementId = useMemo(() => {
    const map = {};
    (state.penilaianAkhirs || []).forEach((a) => {
      if (a.penempatan_id) {
        map[Number(a.penempatan_id)] = a;
      }
    });
    return map;
  }, [state.penilaianAkhirs]);

  const today = todayIso();

  const unifiedRows = useMemo(() => {
    const placements = state.penempatans || [];
    const placedStudentIds = new Set();

    const placementRows = placements.map((p) => {
      placedStudentIds.add(Number(p.siswa_id));
      const statusCategory = resolveStatusCategory(p, today);
      const siswa = userMap[Number(p.siswa_id)] || null;
      const perusahaan = companyMap[Number(p.perusahaan_id)] || null;
      const guru = userMap[Number(p.guru_id)] || null;
      const picDudi = p.perusahaan_id ? picByCompany[Number(p.perusahaan_id)] || null : null;
      const assessment = assessmentByPlacementId[Number(p.id)] || null;
      const grade = resolveGradeInfo(assessment);

      return {
        rowKey: `pl-${p.id}`,
        isPlaced: true,
        placement: p,
        siswa,
        siswaId: Number(p.siswa_id),
        perusahaan,
        guru,
        picDudi,
        pembimbingName: picDudi?.name || guru?.name || "Belum ada pembimbing",
        periodId: p.pkl_period_id || p.period_id || null,
        periodeText: formatPeriodRange(p.tanggal_mulai, p.tanggal_selesai),
        statusCategory,
        statusLabel: statusCategory === "aktif" ? "Aktif" : "Selesai",
        assessment,
        grade,
      };
    });

    const unplacedRows = (state.users || [])
      .filter(
        (u) =>
          u.role === "siswa" &&
          u.is_active &&
          !placedStudentIds.has(Number(u.id))
      )
      .map((siswa) => ({
        rowKey: `un-${siswa.id}`,
        isPlaced: false,
        placement: null,
        siswa,
        siswaId: Number(siswa.id),
        perusahaan: null,
        guru: null,
        picDudi: null,
        pembimbingName: "Belum ada pembimbing",
        periodId: null,
        periodeText: "—",
        statusCategory: "belum",
        statusLabel: "Belum",
        assessment: null,
        grade: { score: null, status: "Belum dinilai", tone: "none" },
      }));

    const order = { aktif: 0, belum: 1, selesai: 2 };
    return [...placementRows, ...unplacedRows].sort((a, b) => {
      if (order[a.statusCategory] !== order[b.statusCategory]) {
        return order[a.statusCategory] - order[b.statusCategory];
      }
      const idA = a.placement ? Number(a.placement.id) : a.siswaId;
      const idB = b.placement ? Number(b.placement.id) : b.siswaId;
      return idB - idA;
    });
  }, [
    state.penempatans,
    state.users,
    userMap,
    companyMap,
    picByCompany,
    assessmentByPlacementId,
    today,
  ]);

  const gradeModalRow = useMemo(
    () =>
      gradeModalRowKey
        ? unifiedRows.find((r) => r.rowKey === gradeModalRowKey) || null
        : null,
    [gradeModalRowKey, unifiedRows]
  );

  const stats = useMemo(() => {
    const aktif = unifiedRows.filter((r) => r.statusCategory === "aktif").length;
    const belum = unifiedRows.filter((r) => r.statusCategory === "belum").length;
    const selesai = unifiedRows.filter((r) => r.statusCategory === "selesai").length;
    const nilaiBelumFinal = unifiedRows.filter(
      (r) => r.isPlaced && r.grade.tone !== "final"
    ).length;
    const nilaiFinal = unifiedRows.filter(
      (r) => r.isPlaced && r.grade.tone === "final"
    ).length;

    const scoredRows = unifiedRows.filter((r) => r.grade.score !== null);
    const avgScore =
      scoredRows.length > 0
        ? Math.round(
            scoredRows.reduce((acc, r) => acc + Number(r.grade.score), 0) / scoredRows.length
          )
        : 0;

    const jurnals = state.jurnals || [];
    let avgAttendance = 86;
    if (jurnals.length > 0) {
      const validLogs = jurnals.filter(
        (j) =>
          j.status === "Disetujui" ||
          j.status === "approved" ||
          j.status === "Menunggu" ||
          j.status === "pending"
      ).length;
      avgAttendance = Math.round((validLogs / jurnals.length) * 100);
    }

    return {
      total: unifiedRows.length,
      aktif,
      belum,
      selesai,
      nilaiBelumFinal,
      nilaiFinal,
      avgScore,
      avgAttendance,
    };
  }, [unifiedRows, state.jurnals]);

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return unifiedRows.filter((row) => {
      if (statusTab !== "all" && row.statusCategory !== statusTab) return false;
      if (
        periodFilter !== "all" &&
        row.periodId &&
        String(row.periodId) !== String(periodFilter)
      ) {
        return false;
      }
      if (companyFilter !== "all") {
        if (!row.perusahaan || String(row.perusahaan.id) !== String(companyFilter)) {
          return false;
        }
      }
      if (!q) return true;
      const haystack = [
        row.siswa?.name,
        row.siswa?.nisn,
        row.siswa?.kelas,
        row.perusahaan?.nama,
        row.pembimbingName,
        row.guru?.name,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [unifiedRows, statusTab, periodFilter, companyFilter, search]);

  const mobileDisplayedRows = showAllMobile ? filteredRows : filteredRows.slice(0, 4);

  const selectedRows = useMemo(
    () => unifiedRows.filter((r) => selectedRowKeys.includes(r.rowKey)),
    [unifiedRows, selectedRowKeys]
  );

  const selectedWaitingGrades = useMemo(
    () => selectedRows.filter((r) => r.isPlaced && r.grade.tone === "waiting"),
    [selectedRows]
  );

  const selectedUnplacedRows = useMemo(
    () => selectedRows.filter((r) => !r.isPlaced),
    [selectedRows]
  );

  const selectedActiveRows = useMemo(
    () => selectedRows.filter((r) => r.isPlaced && r.statusCategory === "aktif"),
    [selectedRows]
  );

  const allFilteredSelected =
    filteredRows.length > 0 &&
    filteredRows.every((r) => selectedRowKeys.includes(r.rowKey));

  function toggleRowSelection(rowKey) {
    setSelectedRowKeys((prev) =>
      prev.includes(rowKey) ? prev.filter((k) => k !== rowKey) : [...prev, rowKey]
    );
  }

  function toggleSelectAllFiltered() {
    const visibleKeys = filteredRows.map((r) => r.rowKey);
    if (allFilteredSelected) {
      setSelectedRowKeys((prev) => prev.filter((k) => !visibleKeys.includes(k)));
    } else {
      setSelectedRowKeys((prev) => Array.from(new Set([...prev, ...visibleKeys])));
    }
  }

  function exitSelectMode() {
    setSelectMode(false);
    setSelectedRowKeys([]);
  }

  const availableStudents = useMemo(() => {
    return unifiedRows
      .filter((r) => r.statusCategory === "belum" && r.siswa)
      .map((r) => r.siswa);
  }, [unifiedRows]);

  const availableKelasOptions = useMemo(() => {
    const set = new Set();
    availableStudents.forEach((s) => {
      if (s.kelas) set.add(s.kelas);
    });
    return Array.from(set).sort();
  }, [availableStudents]);

  const filteredPickerStudents = useMemo(() => {
    const q = studentPickerSearch.trim().toLowerCase();
    return availableStudents.filter((st) => {
      if (studentPickerKelas !== "all" && st.kelas !== studentPickerKelas) return false;
      if (!q) return true;
      return [st.name, st.nisn, st.kelas, st.jurusan]
        .filter(Boolean)
        .join(" ")
        .toLowerCase()
        .includes(q);
    });
  }, [availableStudents, studentPickerSearch, studentPickerKelas]);

  const activeCompanies = useMemo(() => {
    return (state.perusahaans || []).filter((c) => c.is_active);
  }, [state.perusahaans]);

  const activeGurus = useMemo(() => {
    return (state.users || []).filter((u) => u.role === "guru" && u.is_active);
  }, [state.users]);

  const createRealtimeError = useMemo(() => {
    if (selectedStudentIds.length === 0) {
      return "Centang minimal 1 siswa yang akan ditempatkan.";
    }
    if (!createForm.perusahaan_id) return "Pilih perusahaan mitra DUDI.";
    if (!createForm.guru_id) return "Pilih guru pembimbing sekolah.";
    if (!createForm.nomor_surat_masuk.trim()) {
      return "Nomor surat masuk / balasan DUDI wajib diisi.";
    }
    if (!createForm.tanggal_mulai) return "Tanggal mulai PKL wajib diisi.";
    if (createForm.tanggal_selesai && createForm.tanggal_selesai < createForm.tanggal_mulai) {
      return "Tanggal selesai tidak boleh lebih awal dari tanggal mulai.";
    }
    return "";
  }, [selectedStudentIds, createForm]);

  function openCreateModal(preselectedStudentId = null) {
    const defaultCompId = activeCompanies[0] ? String(activeCompanies[0].id) : "";
    setCreateError("");
    setSelectedStudentIds(preselectedStudentId ? [Number(preselectedStudentId)] : []);
    setStudentPickerSearch("");
    setStudentPickerKelas("all");
    setCreateForm({
      perusahaan_id: defaultCompId,
      guru_id: activeGurus[0] ? String(activeGurus[0].id) : "",
      nomor_surat_masuk: "",
      tanggal_mulai: todayIso(),
      tanggal_selesai: "",
    });
    setCreateOpen(true);
  }

  function toggleStudentSelection(id) {
    setSelectedStudentIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  function toggleSelectAllFilteredStudents() {
    const visibleIds = filteredPickerStudents.map((s) => Number(s.id));
    const allSelected =
      visibleIds.length > 0 && visibleIds.every((id) => selectedStudentIds.includes(id));
    if (allSelected) {
      setSelectedStudentIds((prev) => prev.filter((id) => !visibleIds.includes(id)));
    } else {
      setSelectedStudentIds((prev) => Array.from(new Set([...prev, ...visibleIds])));
    }
  }

  function handleCreatePlacement(e) {
    e.preventDefault();
    if (createRealtimeError) {
      setCreateError(createRealtimeError);
      return;
    }

    const current = loadAdminState();
    const fallbackPeriodId = current.activePeriodId || current.periods?.[0]?.id;
    if (!fallbackPeriodId) {
      setCreateError("Periode PKL aktif belum tersedia di sistem.");
      return;
    }

    const perusahaanId = Number(createForm.perusahaan_id);
    const guruId = Number(createForm.guru_id);
    const perusahaan = companyMap[perusahaanId];
    const guru = userMap[guruId];
    const count = selectedStudentIds.length;

    setConfirmDialog({
      title: `Tempatkan ${count} Siswa ke ${perusahaan?.nama || "DUDI"}?`,
      description: `Sebanyak ${count} siswa terpilih akan ditempatkan di ${
        perusahaan?.nama || "perusahaan mitra"
      } dengan guru pembimbing ${guru?.name || "-"} (No. Surat: ${createForm.nomor_surat_masuk.trim()}).`,
      confirmLabel: `Ya, Tempatkan ${count} Siswa`,
      variant: "primary",
      action: async () => {
        setSubmitting(true);
        setCreateError("");
        try {
          let successCount = 0;
          for (const rawId of selectedStudentIds) {
            const siswa = userMap[Number(rawId)];
            if (!siswa) continue;
            const res = await adminApi.createPlacement({
              siswa_id: siswa?.profile?.id ?? Number(rawId),
              pkl_period_id: fallbackPeriodId,
              perusahaan_id: perusahaanId,
              mentor_id: null,
              teacher_id: guru?.profile?.id ?? guruId,
              nomor_surat_masuk: createForm.nomor_surat_masuk.trim(),
              start_date: createForm.tanggal_mulai,
              end_date: createForm.tanggal_selesai || null,
            });
            if (res?.ok) {
              successCount += 1;
            } else if (!createError) {
              setCreateError(
                res?.data?.message ||
                  `Gagal menempatkan ${siswa.name} (HTTP ${res?.status || "Terputus"}).`
              );
            }
          }
          await syncAdminFromApi();
          if (successCount > 0) {
            setCreateOpen(false);
            setSelectedStudentIds([]);
            exitSelectMode();
            showToast(
              `${successCount} siswa berhasil ditempatkan ke ${perusahaan?.nama || "DUDI"}.`
            );
          }
        } finally {
          setSubmitting(false);
        }
      },
    });
  }

  function openActionModal(mode, penempatan) {
    setActionError("");
    const alternativeCompany = activeCompanies.find(
      (c) => Number(c.id) !== Number(penempatan.perusahaan_id)
    );
    const alternativeGuru = activeGurus.find(
      (g) => Number(g.id) !== Number(penempatan.guru_id)
    );
    const targetCompId = alternativeCompany
      ? String(alternativeCompany.id)
      : String(penempatan.perusahaan_id);
    const todayStr = todayIso();

    setActionForm({
      tanggal_selesai: todayStr,
      alasan_perubahan: "",
      nomor_surat_masuk: penempatan.nomor_surat_masuk || "",
      new_perusahaan_id: targetCompId,
      new_guru_id:
        mode === "GantiGuru"
          ? alternativeGuru
            ? String(alternativeGuru.id)
            : ""
          : String(penempatan.guru_id || ""),
      new_tanggal_mulai: todayStr,
    });
    setActionModal({ mode, penempatan });
  }

  function handleConfirmAction(e) {
    e.preventDefault();
    setActionError("");
    if (!actionModal) return;

    const { mode, penempatan } = actionModal;
    const alasan = actionForm.alasan_perubahan.trim();

    if (mode === "GantiGuru") {
      if (!actionForm.new_guru_id) {
        setActionError("Pilih guru pembimbing pengganti.");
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
    } else {
      if (!actionForm.tanggal_selesai) {
        setActionError("Tanggal efektif perubahan wajib diisi.");
        return;
      }
      if ((mode === "Pindah" || mode === "Diputus") && alasan.length < 8) {
        setActionError("Tuliskan alasan resmi minimal 8 karakter untuk arsip riwayat.");
        return;
      }
      if (mode === "Pindah") {
        if (
          !actionForm.new_perusahaan_id ||
          !actionForm.new_guru_id ||
          !actionForm.new_tanggal_mulai
        ) {
          setActionError(
            "Perusahaan tujuan, guru pembimbing, dan tanggal mulai baru wajib diisi."
          );
          return;
        }
        if (Number(actionForm.new_perusahaan_id) === Number(penempatan.perusahaan_id)) {
          setActionError("Pilih perusahaan tujuan yang berbeda dari perusahaan sebelumnya.");
          return;
        }
      }
    }

    const siswaName = userMap[Number(penempatan.siswa_id)]?.name || "siswa";
    const modeLabels = {
      GantiGuru: {
        title: "Simpan Pergantian Guru Pembimbing?",
        desc: `Guru pembimbing untuk ${siswaName} akan diperbarui.`,
        variant: "warning",
      },
      Pindah: {
        title: "Konfirmasi Mutasi DUDI?",
        desc: `Penempatan lama ${siswaName} akan diarsipkan dan penempatan baru akan dibuat.`,
        variant: "warning",
      },
      Diputus: {
        title: "Nonaktifkan / Putus Penempatan?",
        desc: `Penempatan ${siswaName} akan diubah menjadi Selesai/Diputus. Riwayat tetap tersimpan.`,
        variant: "danger",
      },
      Selesai: {
        title: "Tandai Penempatan Selesai PKL?",
        desc: `Masa PKL ${siswaName} akan ditandai selesai.`,
        variant: "primary",
      },
    };

    const meta = modeLabels[mode];
    setConfirmDialog({
      title: meta.title,
      description: meta.desc,
      confirmLabel: "Ya, Lanjutkan",
      variant: meta.variant,
      action: async () => {
        setSubmitting(true);
        try {
          let res;
          if (mode === "GantiGuru") {
            const newGuru = userMap[Number(actionForm.new_guru_id)];
            res = await adminApi.changePlacementTeacher(penempatan.id, {
              teacher_id: newGuru?.profile?.id ?? Number(actionForm.new_guru_id),
              effective_date: actionForm.tanggal_selesai,
              reason: alasan,
            });
          } else if (mode === "Pindah") {
            const newPerusahaanId = Number(actionForm.new_perusahaan_id);
            const newGuruId = Number(actionForm.new_guru_id);
            const newGuru = userMap[newGuruId];
            res = await adminApi.transferPlacement(penempatan.id, {
              transfer_date: actionForm.new_tanggal_mulai,
              reason: alasan,
              nomor_surat_masuk: actionForm.nomor_surat_masuk.trim() || null,
              new_perusahaan_id: newPerusahaanId,
              new_mentor_id: null,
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
          showToast("Status penempatan berhasil diperbarui.");
        } finally {
          setSubmitting(false);
        }
      },
    });
  }

  // Modal Rincian & Finalisasi Nilai (Read-Only untuk nilai pembimbing, finalisasi dikunci permanen)
  function openGradeModal(row) {
    if (!row.isPlaced) {
      openCreateModal(row.siswaId);
      return;
    }
    setGradeError("");
    setEmergencyMode(false);
    setGradeForm({
      nilai_dudi: "",
      nilai_guru: "",
      nilai_akhir: "",
      alasan_darurat: "",
    });
    setGradeModalRowKey(row.rowKey);
  }

  function requestFinalizeSubmittedGrade() {
    if (!gradeModalRow || !gradeModalRow.placement) return;
    if (gradeModalRow.grade.tone === "final") return;

    const studentName = gradeModalRow.siswa?.name || "siswa ini";
    const finalScore = gradeModalRow.grade.score;

    setConfirmDialog({
      title: `Finalisasi Nilai Akhir ${studentName}?`,
      description: `Nilai akhir (${finalScore ?? "-"}) akan disahkan secara resmi dan DIKUNCI PERMANEN. Setelah difinalisasi, nilai tidak dapat diubah kembali oleh siapa pun.`,
      confirmLabel: "Ya, Finalisasi & Kunci Nilai",
      variant: "warning",
      action: async () => {
        setSubmitting(true);
        setGradeError("");
        try {
          const assessmentId = gradeModalRow.assessment?.id;
          const placementId = gradeModalRow.placement.id;
          let res;

          if (assessmentId && typeof adminApi.releaseAssessment === "function") {
            res = await adminApi.releaseAssessment(assessmentId);
          } else if (typeof adminApi.emergencyFinalizeAssessment === "function") {
            res = await adminApi.emergencyFinalizeAssessment(placementId, {
              nilai_mentor: gradeModalRow.assessment?.nilai_mentor ?? null,
              nilai_guru: gradeModalRow.assessment?.nilai_guru ?? null,
              nilai_akhir: finalScore,
              nilai_rata_rata: finalScore,
              reason: "Pengesahan final nilai PKL oleh Admin Pokja.",
            });
          }

          if (res && !res.ok) {
            setGradeError(res.data?.message || "Gagal memfinalisasi nilai siswa.");
            return;
          }

          await syncAdminFromApi();
          setGradeModalRowKey(null);
          showToast(`Nilai akhir ${studentName} telah difinalisasi dan dikunci permanen.`);
        } finally {
          setSubmitting(false);
        }
      },
    });
  }

  function requestEmergencyFinalize(e) {
    e.preventDefault();
    if (!gradeModalRow || !gradeModalRow.placement) return;
    if (gradeModalRow.grade.tone === "final") return;
    setGradeError("");

    const nDudi = gradeForm.nilai_dudi === "" ? null : Number(gradeForm.nilai_dudi);
    const nGuru = gradeForm.nilai_guru === "" ? null : Number(gradeForm.nilai_guru);
    let nAkhir = gradeForm.nilai_akhir === "" ? null : Number(gradeForm.nilai_akhir);

    if (nAkhir === null && (nDudi !== null || nGuru !== null)) {
      nAkhir =
        nDudi !== null && nGuru !== null
          ? Math.round((nDudi + nGuru) / 2)
          : Math.round(nDudi ?? nGuru);
    }

    if (nAkhir === null || Number.isNaN(nAkhir) || nAkhir < 0 || nAkhir > 100) {
      setGradeError("Masukkan nilai akhir dari lembar nilai resmi perusahaan (0 – 100).");
      return;
    }

    const reason = gradeForm.alasan_darurat.trim();
    if (reason.length < 10) {
      setGradeError("Alasan finalisasi darurat wajib diisi minimal 10 karakter untuk log audit.");
      return;
    }

    const studentName = gradeModalRow.siswa?.name || "siswa ini";
    setConfirmDialog({
      title: `Sahkan Finalisasi Darurat (${studentName})?`,
      description: `Nilai akhir (${nAkhir}) berdasarkan lembar nilai manual perusahaan akan disahkan dan DIKUNCI PERMANEN. Setelah difinalisasi, nilai tidak dapat diubah kembali.`,
      confirmLabel: "Ya, Sahkan & Kunci Permanen",
      variant: "danger",
      action: async () => {
        setSubmitting(true);
        try {
          const placementId = gradeModalRow.placement.id;
          let res;
          if (typeof adminApi.emergencyFinalizeAssessment === "function") {
            res = await adminApi.emergencyFinalizeAssessment(placementId, {
              nilai_mentor: nDudi,
              nilai_guru: nGuru,
              nilai_akhir: nAkhir,
              nilai_rata_rata: nAkhir,
              reason,
            });
          }

          if (res && !res.ok) {
            setGradeError(res.data?.message || "Gagal memproses finalisasi darurat.");
            return;
          }

          await syncAdminFromApi();
          setGradeModalRowKey(null);
          showToast(`Nilai darurat ${studentName} berhasil disahkan dan dikunci.`);
        } finally {
          setSubmitting(false);
        }
      },
    });
  }

  function handleBulkFinalizeGrades() {
    const targets = selectedWaitingGrades;
    if (targets.length === 0) return;

    setConfirmDialog({
      title: `Finalisasi ${targets.length} Nilai Siswa?`,
      description: `Sebanyak ${targets.length} nilai siswa berstatus Menunggu akan disahkan secara resmi dan DIKUNCI PERMANEN. Setelah difinalisasi, nilai tidak dapat diubah kembali oleh siapa pun.`,
      confirmLabel: `Ya, Finalisasi & Kunci (${targets.length})`,
      variant: "warning",
      action: async () => {
        setSubmitting(true);
        try {
          let successCount = 0;
          for (const row of targets) {
            const assessmentId = row.assessment?.id;
            const placementId = row.placement?.id;
            const finalScore = row.grade.score;
            let res;

            if (assessmentId && typeof adminApi.releaseAssessment === "function") {
              res = await adminApi.releaseAssessment(assessmentId);
            } else if (placementId && typeof adminApi.emergencyFinalizeAssessment === "function") {
              res = await adminApi.emergencyFinalizeAssessment(placementId, {
                nilai_mentor: row.assessment?.nilai_mentor ?? null,
                nilai_guru: row.assessment?.nilai_guru ?? null,
                nilai_akhir: finalScore,
                nilai_rata_rata: finalScore,
                reason: "Pengesahan final massal nilai PKL oleh Admin Pokja.",
              });
            }
            if (res?.ok) successCount += 1;
          }

          await syncAdminFromApi();
          exitSelectMode();
          showToast(
            `${successCount} nilai siswa berhasil difinalisasi dan dikunci permanen.`
          );
        } finally {
          setSubmitting(false);
        }
      },
    });
  }

  function handleBulkPlaceStudents() {
    const ids = selectedUnplacedRows.map((r) => r.siswaId);
    if (ids.length === 0) return;
    const defaultCompId = activeCompanies[0] ? String(activeCompanies[0].id) : "";
    setCreateError("");
    setSelectedStudentIds(ids);
    setStudentPickerSearch("");
    setStudentPickerKelas("all");
    setCreateForm({
      perusahaan_id: defaultCompId,
      guru_id: activeGurus[0] ? String(activeGurus[0].id) : "",
      nomor_surat_masuk: "",
      tanggal_mulai: todayIso(),
      tanggal_selesai: "",
    });
    setCreateOpen(true);
  }

  function handleBulkCompletePlacements() {
    const targets = selectedActiveRows;
    if (targets.length === 0) return;

    setConfirmDialog({
      title: `Tandai ${targets.length} Penempatan Selesai PKL?`,
      description: `Sebanyak ${targets.length} penempatan aktif terpilih akan ditandai Selesai PKL efektif hari ini (${formatShortDateId(
        todayIso()
      )}). Riwayat penempatan tetap tersimpan.`,
      confirmLabel: `Ya, Tandai Selesai (${targets.length})`,
      variant: "primary",
      action: async () => {
        setSubmitting(true);
        try {
          let successCount = 0;
          const endDate = todayIso();
          for (const row of targets) {
            const res = await adminApi.completePlacement(row.placement.id, {
              end_date: endDate,
              reason: "Penyelesaian masa PKL massal oleh Admin Pokja.",
            });
            if (res?.ok) successCount += 1;
          }
          await syncAdminFromApi();
          exitSelectMode();
          showToast(`${successCount} penempatan berhasil ditandai selesai PKL.`);
        } finally {
          setSubmitting(false);
        }
      },
    });
  }

  function handleExportRekapCsv() {
    const header = [
      "Nama Siswa",
      "NISN",
      "Kelas",
      "Perusahaan DUDI",
      "Pembimbing",
      "Periode",
      "Status PKL",
      "Nilai Akhir",
      "Status Nilai",
    ];
    const lines = unifiedRows.map((r) => [
      `"${(r.siswa?.name || "").replace(/"/g, '""')}"`,
      `"${r.siswa?.nisn || ""}"`,
      `"${r.siswa?.kelas || ""}"`,
      `"${(r.perusahaan?.nama || "Belum ditempatkan").replace(/"/g, '""')}"`,
      `"${(r.pembimbingName || "").replace(/"/g, '""')}"`,
      `"${r.periodeText}"`,
      `"${r.statusLabel}"`,
      r.grade.score !== null ? r.grade.score : "-",
      `"${r.grade.status}"`,
    ]);
    const csv = [header.join(","), ...lines.map((l) => l.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `rekap-penempatan-penilaian-${todayIso()}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  if (rekapOpen) {
    return <AdminRekapPenilaian onBack={() => setRekapOpen(false)} />;
  }

  return (
    <div className="space-y-5">
      {toastMsg && (
        <div className="flex items-center justify-between rounded-2xl border border-[#1B5E3A]/30 bg-[#1B5E3A] px-4 py-3 text-xs font-semibold text-white shadow-sm">
          <span>{toastMsg}</span>
          <button
            type="button"
            onClick={() => setToastMsg("")}
            className="cursor-pointer rounded-lg p-1 hover:bg-white/15"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* MOBILE SUBHEADER & SEARCH (< md) */}
      <div className="space-y-3 md:hidden">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h1 className="text-xl font-extrabold tracking-tight text-[#111827]">
              Penempatan & Penilaian
            </h1>
            <p className="mt-0.5 text-xs text-gray-400">
              {stats.aktif} aktif · {stats.belum} belum ditempatkan
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => (selectMode ? exitSelectMode() : setSelectMode(true))}
              className={`inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-xl border px-3 text-xs font-bold transition ${
                selectMode
                  ? "border-[#1B5E3A] bg-[#1B5E3A]/10 text-[#1B5E3A]"
                  : "border-gray-200 bg-white text-gray-700 hover:bg-gray-50"
              }`}
            >
              <CheckSquare className="h-3.5 w-3.5" />
              <span>{selectMode ? "Batal" : "Pilih beberapa"}</span>
            </button>
            <button
              type="button"
              onClick={() => openCreateModal()}
              aria-label="Tambah Penempatan"
              className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-xl bg-[#1B5E3A] text-white shadow-2xs transition hover:bg-[#154A2E] active:scale-95"
            >
              <Plus className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari siswa atau NISN"
            className="w-full rounded-xl border border-gray-200/90 bg-white py-2.5 pr-4 pl-10 text-xs text-gray-700 placeholder:text-gray-400 focus:border-[#1B5E3A] focus:outline-none"
          />
        </div>
      </div>

      {/* TABLET SUBHEADER (md .. < xl) */}
      <div className="hidden md:flex xl:hidden items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-extrabold tracking-tight text-[#111827]">
            Penempatan & Penilaian
          </h1>
          <p className="mt-0.5 text-xs text-gray-400">
            {stats.aktif} penempatan aktif · {stats.belum} belum ditempatkan
          </p>
        </div>
        <button
          type="button"
          onClick={() => openCreateModal()}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#1B5E3A] px-4 py-2.5 text-xs font-bold text-white shadow-2xs transition hover:bg-[#154A2E] active:scale-95"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>Tambah</span>
        </button>
      </div>

      {/* 1. KPI SUMMARY STRIP */}
      {/* Mobile: 2x2 Cards (< md) */}
      <section className="grid grid-cols-2 gap-3 md:hidden">
        <div className="rounded-2xl border border-gray-200/80 bg-white p-4">
          <p className="text-[11px] font-medium text-gray-500">Aktif</p>
          <p className="mt-1.5 text-2xl font-extrabold text-[#111827]">{stats.aktif}</p>
        </div>
        <div className="rounded-2xl border border-gray-200/80 bg-white p-4">
          <p className="text-[11px] font-medium text-gray-500">Belum Ditempatkan</p>
          <p
            className={`mt-1.5 text-2xl font-extrabold ${
              stats.belum > 0 ? "text-amber-600" : "text-[#111827]"
            }`}
          >
            {stats.belum}
          </p>
        </div>
        <div className="rounded-2xl border border-gray-200/80 bg-white p-4">
          <p className="text-[11px] font-medium text-gray-500">Selesai PKL</p>
          <p className="mt-1.5 text-2xl font-extrabold text-[#111827]">{stats.selesai}</p>
        </div>
        <div className="rounded-2xl border border-gray-200/80 bg-white p-4">
          <p className="text-[11px] font-medium text-gray-500">Nilai Belum Final</p>
          <p
            className={`mt-1.5 text-2xl font-extrabold ${
              stats.nilaiBelumFinal > 0 ? "text-amber-600" : "text-[#111827]"
            }`}
          >
            {stats.nilaiBelumFinal}
          </p>
        </div>
      </section>

      {/* Tablet & Desktop: Single KPI Card dengan Tombol + Tambah Penempatan DI DALAM Card (>= md) */}
      <section className="hidden md:flex items-center justify-between gap-4 rounded-2xl border border-gray-200/80 bg-white px-5 py-4">
        <div className="grid flex-1 grid-cols-4 divide-x divide-gray-100">
          <div className="pr-4">
            <p className="text-xs font-medium text-gray-500">
              <span className="xl:hidden">Aktif</span>
              <span className="hidden xl:inline">Penempatan Aktif</span>
            </p>
            <p className="mt-1 text-2xl font-extrabold text-[#111827]">{stats.aktif}</p>
          </div>
          <div className="px-5">
            <p className="text-xs font-medium text-gray-500">Belum Ditempatkan</p>
            <p
              className={`mt-1 text-2xl font-extrabold ${
                stats.belum > 0 ? "text-amber-600" : "text-[#111827]"
              }`}
            >
              {stats.belum}
            </p>
          </div>
          <div className="px-5">
            <p className="text-xs font-medium text-gray-500">Selesai PKL</p>
            <p className="mt-1 text-2xl font-extrabold text-[#111827]">{stats.selesai}</p>
          </div>
          <div className="pl-5">
            <p className="text-xs font-medium text-gray-500">Nilai Belum Final</p>
            <p
              className={`mt-1 text-2xl font-extrabold ${
                stats.nilaiBelumFinal > 0 ? "text-amber-600" : "text-[#111827]"
              }`}
            >
              {stats.nilaiBelumFinal}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => openCreateModal()}
          className="hidden xl:inline-flex shrink-0 cursor-pointer items-center gap-2 rounded-xl bg-[#1B5E3A] px-4 py-2.5 text-xs font-bold text-white shadow-2xs transition hover:bg-[#154A2E] active:scale-95"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>Tambah Penempatan</span>
        </button>
      </section>

      {/* BULK ACTION BAR (MODE PILIH BEBERAPA) */}
      {selectMode && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#1B5E3A]/30 bg-[#1B5E3A]/8 px-4 py-3 text-xs shadow-2xs">
          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center rounded-lg bg-[#1B5E3A] px-2.5 py-1 font-bold text-white">
              {selectedRowKeys.length} dipilih
            </span>
            <button
              type="button"
              onClick={toggleSelectAllFiltered}
              className="cursor-pointer font-bold text-[#1B5E3A] hover:underline"
            >
              {allFilteredSelected
                ? "Batal pilih semua"
                : `Pilih semua (${filteredRows.length})`}
            </button>
            <button
              type="button"
              onClick={exitSelectMode}
              className="cursor-pointer font-semibold text-gray-600 hover:text-[#111827] hover:underline"
            >
              Batal
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {selectedRowKeys.length === 0 && (
              <span className="text-[11px] text-gray-500">
                Centang siswa pada daftar untuk melakukan aksi sekaligus
              </span>
            )}
            {selectedUnplacedRows.length > 0 && (
              <button
                type="button"
                onClick={handleBulkPlaceStudents}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#1B5E3A] px-3.5 py-2 font-bold text-white transition hover:bg-[#154A2E]"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Tempatkan Siswa ({selectedUnplacedRows.length})</span>
              </button>
            )}

            {selectedActiveRows.length > 0 && (
              <button
                type="button"
                onClick={handleBulkCompletePlacements}
                disabled={submitting}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-gray-300 bg-white px-3.5 py-2 font-bold text-gray-700 transition hover:bg-gray-50 disabled:opacity-50"
              >
                <CheckCircle2 className="h-3.5 w-3.5 text-[#1B5E3A]" />
                <span>Tandai Selesai ({selectedActiveRows.length})</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* 2. MOBILE STATUS TABS (< md) */}
      <div className="flex items-center gap-6 border-b border-gray-200/80 md:hidden overflow-x-auto">
        {[
          { key: "all", label: "Semua", count: stats.total },
          { key: "aktif", label: "Aktif", count: stats.aktif },
          { key: "belum", label: "Belum", count: stats.belum },
          { key: "selesai", label: "Selesai", count: stats.selesai },
        ].map((tab) => {
          const active = statusTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setStatusTab(tab.key)}
              className={`shrink-0 border-b-2 pb-2.5 text-xs font-bold transition ${
                active
                  ? "border-[#1B5E3A] text-[#1B5E3A]"
                  : "border-transparent text-gray-500 hover:text-gray-800"
              }`}
            >
              <span>{tab.label}</span>
              <span className="ml-1.5 text-[11px] font-medium text-gray-400">{tab.count}</span>
            </button>
          );
        })}
      </div>

      {/* MOBILE CARDS (< md) */}
      <section className="space-y-3 md:hidden">
        {selectMode && filteredRows.length > 0 && (
          <label className="flex cursor-pointer items-center justify-between rounded-xl border border-gray-200/80 bg-white px-3.5 py-2 text-xs">
            <span className="flex items-center gap-2.5 font-semibold text-gray-700">
              <input
                type="checkbox"
                checked={allFilteredSelected}
                onChange={toggleSelectAllFiltered}
                className="h-4 w-4 cursor-pointer rounded border-gray-300 accent-[#1B5E3A]"
              />
              <span>Pilih semua ({filteredRows.length})</span>
            </span>
            {selectedRowKeys.length > 0 && (
              <span className="text-[11px] font-bold text-[#1B5E3A]">
                {selectedRowKeys.length} terpilih
              </span>
            )}
          </label>
        )}

        {mobileDisplayedRows.length === 0 ? (
          <div className="rounded-2xl border border-gray-200/80 bg-white p-8 text-center text-xs text-gray-400">
            Tidak ada data penempatan yang sesuai filter.
          </div>
        ) : (
          mobileDisplayedRows.map((row) => {
            const isSelected = selectedRowKeys.includes(row.rowKey);
            return (
            <div
              key={row.rowKey}
              onClick={() =>
                selectMode ? toggleRowSelection(row.rowKey) : openGradeModal(row)
              }
              className={`cursor-pointer rounded-2xl border bg-white p-4 shadow-2xs transition ${
                selectMode && isSelected
                  ? "border-[#1B5E3A] ring-1 ring-[#1B5E3A]/30"
                  : "border-gray-200/80 hover:border-[#1B5E3A]/40"
              }`}
            >
              <div className="flex items-start justify-between gap-2.5">
                <div className="flex items-start gap-3">
                  {selectMode && (
                    <input
                      type="checkbox"
                      checked={isSelected}
                      aria-label={`Pilih ${row.siswa?.name || "siswa"}`}
                      onClick={(e) => e.stopPropagation()}
                      onChange={() => toggleRowSelection(row.rowKey)}
                      className="mt-1 h-4 w-4 shrink-0 cursor-pointer rounded border-gray-300 accent-[#1B5E3A]"
                    />
                  )}
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#1B5E3A]/10 text-xs font-extrabold text-[#1B5E3A]">
                    {getInitial(row.siswa?.name)}
                  </div>
                  <div>
                    <p className="text-xs font-bold text-[#111827]">
                      {row.siswa?.name || `Siswa #${row.siswaId}`}
                    </p>
                    <p className="mt-0.5 text-[11px] text-gray-400">
                      {[row.siswa?.nisn, row.siswa?.kelas].filter(Boolean).join(" · ") || row.siswa?.email || "-"}
                    </p>
                  </div>
                </div>

                <span className="inline-flex shrink-0 items-center gap-1.5 text-[11px] font-semibold text-gray-700">
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      row.statusCategory === "aktif"
                        ? "bg-[#1B5E3A]"
                        : row.statusCategory === "belum"
                        ? "bg-amber-500"
                        : "bg-gray-400"
                    }`}
                  />
                  {row.statusLabel}
                </span>
              </div>

              <div className="mt-3 space-y-1.5 text-[11px]">
                <p className="flex items-center gap-2">
                  <Building2
                    className={`h-3.5 w-3.5 shrink-0 ${
                      row.perusahaan ? "text-gray-400" : "text-amber-500"
                    }`}
                  />
                  <span
                    className={
                      row.perusahaan
                        ? "font-medium text-gray-700"
                        : "font-semibold text-amber-600"
                    }
                  >
                    {row.perusahaan ? row.perusahaan.nama : "Belum ditempatkan"}
                  </span>
                </p>
                <p className="flex items-center gap-2">
                  <User
                    className={`h-3.5 w-3.5 shrink-0 ${
                      row.isPlaced ? "text-gray-400" : "text-amber-500"
                    }`}
                  />
                  <span
                    className={
                      row.isPlaced ? "text-gray-500" : "font-medium text-amber-600"
                    }
                  >
                    {row.pembimbingName}
                  </span>
                </p>
                <p className="flex items-center gap-2 text-gray-500">
                  <Calendar className="h-3.5 w-3.5 shrink-0 text-gray-400" />
                  <span>{row.periodeText}</span>
                </p>
              </div>

              <div className="mt-3 flex items-center justify-between border-t border-gray-100 pt-2.5 text-[11px]">
                <div className="flex items-center gap-2.5">
                  <span className="text-gray-400">Nilai</span>
                  <span className="font-extrabold text-[#111827]">
                    {row.grade.score !== null ? row.grade.score : "—"}
                  </span>
                  <span className="inline-flex items-center gap-1.5 font-medium text-gray-500">
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        row.grade.tone === "final"
                          ? "bg-[#1B5E3A]"
                          : row.grade.tone === "waiting"
                          ? "bg-amber-500"
                          : "bg-gray-300"
                      }`}
                    />
                    {row.grade.status}
                  </span>
                </div>
                <ChevronRight className="h-4 w-4 text-gray-400" />
              </div>
            </div>
            );
          })
        )}

        {filteredRows.length > 4 && !showAllMobile && (
          <button
            type="button"
            onClick={() => setShowAllMobile(true)}
            className="w-full rounded-2xl border border-gray-200 bg-white py-3 text-center text-xs font-bold text-[#111827] hover:bg-gray-50"
          >
            Lihat semua {filteredRows.length} penempatan
          </button>
        )}
      </section>

      {/* 3. TABLET & DESKTOP MAIN CARD (>= md) */}
      <section className="hidden md:block rounded-2xl border border-gray-200/80 bg-white">
        {/* Toolbar */}
        <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-3.5 border-b border-gray-100 px-5 py-4 sm:px-6">
          <div className="flex items-center gap-6">
            {[
              { key: "all", label: "Semua", shortLabel: "Semua", count: stats.total },
              { key: "aktif", label: "Aktif", shortLabel: "Aktif", count: stats.aktif },
              {
                key: "belum",
                label: "Belum Ditempatkan",
                shortLabel: "Belum",
                count: stats.belum,
              },
              { key: "selesai", label: "Selesai", shortLabel: "Selesai", count: stats.selesai },
            ].map((tab) => {
              const active = statusTab === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setStatusTab(tab.key)}
                  className={`relative cursor-pointer pb-2 text-xs font-bold transition ${
                    active ? "text-[#1B5E3A]" : "text-gray-500 hover:text-gray-800"
                  }`}
                >
                  <span className="xl:hidden">{tab.shortLabel}</span>
                  <span className="hidden xl:inline">{tab.label}</span>
                  <span
                    className={`ml-1.5 rounded-md px-1.5 py-0.5 text-[11px] ${
                      active ? "bg-[#1B5E3A]/10 text-[#1B5E3A]" : "bg-gray-100 text-gray-500"
                    }`}
                  >
                    {tab.count}
                  </span>
                  {active && (
                    <span className="absolute inset-x-0 -bottom-[17px] h-[2px] bg-[#1B5E3A]" />
                  )}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative flex-1 xl:hidden">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari siswa atau NISN"
                className="w-full rounded-xl border border-gray-200 bg-[#F6F7F5] py-2 pr-3 pl-9 text-xs text-gray-700 placeholder:text-gray-400 focus:border-[#1B5E3A] focus:bg-white focus:outline-none"
              />
            </div>

            <div className="relative">
              <Calendar className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-gray-400" />
              <select
                value={periodFilter}
                onChange={(e) => setPeriodFilter(e.target.value)}
                className="appearance-none rounded-xl border border-gray-200 bg-white py-2 pr-8 pl-8 text-xs font-semibold text-gray-700 focus:border-[#1B5E3A] focus:outline-none"
              >
                <option value="all">
                  {(state.periods || [])[0]?.name || "2026/2027"}
                </option>
                {(state.periods || []).map((p) => (
                  <option key={p.id} value={String(p.id)}>
                    {p.name}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute top-1/2 right-2.5 h-3.5 w-3.5 -translate-y-1/2 text-gray-400" />
            </div>

            <div className="relative">
              <Building2 className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-gray-400" />
              <select
                value={companyFilter}
                onChange={(e) => setCompanyFilter(e.target.value)}
                className="appearance-none rounded-xl border border-gray-200 bg-white py-2 pr-8 pl-8 text-xs font-semibold text-gray-700 focus:border-[#1B5E3A] focus:outline-none"
              >
                <option value="all">Semua DUDI</option>
                {(state.perusahaans || []).map((c) => (
                  <option key={c.id} value={String(c.id)}>
                    {c.nama}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute top-1/2 right-2.5 h-3.5 w-3.5 -translate-y-1/2 text-gray-400" />
            </div>

            <div className="relative hidden xl:block">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari siswa atau NISN"
                className="w-52 rounded-xl border border-gray-200 bg-[#F6F7F5] py-2 pr-3 pl-9 text-xs text-gray-700 placeholder:text-gray-400 focus:border-[#1B5E3A] focus:bg-white focus:outline-none"
              />
            </div>

            <button
              type="button"
              onClick={() => (selectMode ? exitSelectMode() : setSelectMode(true))}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold transition ${
                selectMode
                  ? "border-[#1B5E3A] bg-[#1B5E3A]/10 text-[#1B5E3A]"
                  : "border-gray-200 bg-white text-gray-700 hover:bg-gray-50"
              }`}
            >
              <CheckSquare className="h-3.5 w-3.5" />
              <span>{selectMode ? "Batal" : "Pilih beberapa"}</span>
            </button>
          </div>
        </div>

        {/* Data Table */}
        <div className="overflow-visible px-5 sm:px-6">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-gray-100 text-[10px] font-bold uppercase tracking-wider text-gray-400">
                {selectMode && (
                  <th className="w-9 py-3.5 pr-2">
                    <input
                      type="checkbox"
                      checked={allFilteredSelected}
                      onChange={toggleSelectAllFiltered}
                      aria-label="Pilih semua baris"
                      className="h-4 w-4 cursor-pointer rounded border-gray-300 accent-[#1B5E3A]"
                    />
                  </th>
                )}
                <th className="py-3.5 pr-4">SISWA</th>
                <th className="px-3 py-3.5">PENEMPATAN / DUDI</th>
                <th className="hidden xl:table-cell px-3 py-3.5">PERIODE</th>
                <th className="px-3 py-3.5">STATUS</th>
                <th className="px-3 py-3.5">NILAI</th>
                <th className="py-3.5 pl-3 text-right">
                  <span className="hidden xl:inline">AKSI</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filteredRows.length === 0 ? (
                <tr>
                  <td colSpan={selectMode ? 7 : 6} className="py-12 text-center text-xs text-gray-400">
                    Tidak ada data penempatan yang sesuai dengan filter saat ini.
                  </td>
                </tr>
              ) : (
                filteredRows.map((row) => {
                  const isSelected = selectedRowKeys.includes(row.rowKey);
                  return (
                  <tr
                    key={row.rowKey}
                    onClick={() =>
                      selectMode ? toggleRowSelection(row.rowKey) : openGradeModal(row)
                    }
                    className={`cursor-pointer transition ${
                      selectMode && isSelected ? "bg-[#1B5E3A]/[0.04]" : "hover:bg-gray-50/80"
                    }`}
                  >
                    {/* CHECKBOX */}
                    {selectMode && (
                      <td
                        className="w-9 py-4 pr-2"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleRowSelection(row.rowKey)}
                          aria-label={`Pilih ${row.siswa?.name || "siswa"}`}
                          className="h-4 w-4 cursor-pointer rounded border-gray-300 accent-[#1B5E3A]"
                        />
                      </td>
                    )}

                    {/* SISWA */}
                    <td className="py-4 pr-4">
                      <div className="flex items-center gap-3">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#1B5E3A]/10 text-xs font-extrabold text-[#1B5E3A]">
                          {getInitial(row.siswa?.name)}
                        </div>
                        <div>
                          <p className="font-bold text-[#111827]">
                            {row.siswa?.name || `Siswa #${row.siswaId}`}
                          </p>
                          <p className="mt-0.5 text-[11px] text-gray-400">
                            {[row.siswa?.nisn, row.siswa?.kelas].filter(Boolean).join(" · ") || row.siswa?.email || "-"}
                          </p>
                        </div>
                      </div>
                    </td>

                    {/* PENEMPATAN / DUDI */}
                    <td className="px-3 py-4">
                      {row.perusahaan ? (
                        <>
                          <p className="font-semibold text-gray-800">{row.perusahaan.nama}</p>
                          <p className="mt-0.5 text-[11px] text-gray-400">
                            {row.pembimbingName}
                          </p>
                        </>
                      ) : (
                        <>
                          <p className="font-semibold text-amber-600">Belum ditempatkan</p>
                          <p className="mt-0.5 text-[11px] text-gray-400">
                            Belum ada pembimbing
                          </p>
                        </>
                      )}
                    </td>

                    {/* PERIODE */}
                    <td className="hidden xl:table-cell px-3 py-4 text-gray-600">
                      {row.periodeText}
                    </td>

                    {/* STATUS */}
                    <td className="px-3 py-4">
                      <span className="inline-flex items-center gap-1.5 font-semibold text-gray-700">
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            row.statusCategory === "aktif"
                              ? "bg-[#1B5E3A]"
                              : row.statusCategory === "belum"
                              ? "bg-amber-500"
                              : "bg-gray-400"
                          }`}
                        />
                        {row.statusLabel}
                      </span>
                    </td>

                    {/* NILAI */}
                    <td className="px-3 py-4">
                      <div className="flex items-center gap-3">
                        <span className="w-6 font-extrabold text-[#111827]">
                          {row.grade.score !== null ? row.grade.score : "—"}
                        </span>
                        <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-gray-500">
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              row.grade.tone === "final"
                                ? "bg-[#1B5E3A]"
                                : row.grade.tone === "waiting"
                                ? "bg-amber-500"
                                : "bg-gray-300"
                            }`}
                          />
                          <span className="xl:hidden">
                            {row.grade.status === "Belum dinilai" ? "Belum" : row.grade.status}
                          </span>
                          <span className="hidden xl:inline">{row.grade.status}</span>
                        </span>
                      </div>
                    </td>

                    {/* AKSI */}
                    <td
                      className="relative py-4 pl-3 text-right"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="relative inline-block">
                        <button
                          type="button"
                          onClick={() =>
                            setOpenMenuId((prev) =>
                              prev === row.rowKey ? null : row.rowKey
                            )
                          }
                          aria-label="Menu aksi penempatan"
                          className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-gray-400 transition hover:bg-gray-100 hover:text-gray-700"
                        >
                          <MoreHorizontal className="h-4 w-4" />
                        </button>

                        {openMenuId === row.rowKey && (
                          <div className="absolute right-0 z-30 mt-1 w-52 rounded-xl border border-gray-200 bg-white p-1 text-left text-xs shadow-lg">
                            {!row.isPlaced ? (
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenMenuId(null);
                                  openCreateModal(row.siswaId);
                                }}
                                className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 font-semibold text-[#1B5E3A] hover:bg-[#1B5E3A]/8"
                              >
                                <Plus className="h-3.5 w-3.5" />
                                <span>Tempatkan Siswa</span>
                              </button>
                            ) : (
                              <>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setOpenMenuId(null);
                                    openGradeModal(row);
                                  }}
                                  className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 font-semibold text-[#1B5E3A] hover:bg-[#1B5E3A]/8"
                                >
                                  {row.grade.tone === "final" ? (
                                    <>
                                      <Lock className="h-3.5 w-3.5" />
                                      <span>Rincian Nilai (Final)</span>
                                    </>
                                  ) : row.grade.tone === "waiting" ? (
                                    <>
                                      <Award className="h-3.5 w-3.5" />
                                      <span>Finalisasi Nilai</span>
                                    </>
                                  ) : (
                                    <>
                                      <Award className="h-3.5 w-3.5" />
                                      <span>Status Penilaian</span>
                                    </>
                                  )}
                                </button>

                                {row.statusCategory === "aktif" && (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setOpenMenuId(null);
                                        openActionModal("GantiGuru", row.placement);
                                      }}
                                      className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 font-medium text-gray-700 hover:bg-gray-50"
                                    >
                                      <GraduationCap className="h-3.5 w-3.5 text-gray-400" />
                                      <span>Ganti Guru</span>
                                    </button>

                                    <button
                                      type="button"
                                      onClick={() => {
                                        setOpenMenuId(null);
                                        openActionModal("Pindah", row.placement);
                                      }}
                                      className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 font-medium text-amber-700 hover:bg-amber-50"
                                    >
                                      <ArrowRightLeft className="h-3.5 w-3.5" />
                                      <span>Mutasi DUDI</span>
                                    </button>

                                    <button
                                      type="button"
                                      onClick={() => {
                                        setOpenMenuId(null);
                                        openActionModal("Selesai", row.placement);
                                      }}
                                      className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 font-medium text-gray-700 hover:bg-gray-50"
                                    >
                                      <CheckCircle2 className="h-3.5 w-3.5 text-[#1B5E3A]" />
                                      <span>Tandai Selesai</span>
                                    </button>

                                    <button
                                      type="button"
                                      onClick={() => {
                                        setOpenMenuId(null);
                                        openActionModal("Diputus", row.placement);
                                      }}
                                      className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 font-medium text-rose-600 hover:bg-rose-50"
                                    >
                                      <XCircle className="h-3.5 w-3.5" />
                                      <span>Nonaktifkan (Putus)</span>
                                    </button>
                                  </>
                                )}
                              </>
                            )}
                          </div>
                        )}
                      </div>
                    </td>
                  </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Table Card Footer */}
        <div className="flex items-center justify-between border-t border-gray-100 px-5 py-3.5 text-xs sm:px-6">
          <p className="text-gray-400">
            {stats.total} penempatan ·{" "}
            <span className="xl:hidden">kehadiran {stats.avgAttendance}%</span>
            <span className="hidden xl:inline">rata-rata kehadiran {stats.avgAttendance}%</span>
          </p>

          <button
            type="button"
            onClick={() => setRekapOpen(true)}
            className="inline-flex cursor-pointer items-center gap-1.5 font-bold text-[#1B5E3A] transition hover:underline"
          >
            <span>Rekap penilaian</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </section>

      {/* MODAL TAMBAH PENEMPATAN BARU */}
      {createOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-gray-200 bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between border-b border-gray-100 pb-4">
              <div>
                <h2 className="text-base font-bold text-[#111827]">Tambah Penempatan Siswa</h2>
                <p className="mt-0.5 text-xs text-gray-500">
                  Pilih siswa dan perusahaan mitra DUDI tujuan beserta nomor surat balasan.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="cursor-pointer rounded-lg p-1.5 text-gray-400 hover:bg-gray-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleCreatePlacement} className="mt-4 space-y-4 text-xs">
              {createError && (
                <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 font-medium text-rose-700">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{createError}</span>
                </div>
              )}

              {availableStudents.length === 0 ? (
                <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-amber-800">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <p>
                    Semua siswa aktif sudah memiliki penempatan. Gunakan opsi{" "}
                    <strong>Mutasi DUDI</strong> pada menu titik tiga untuk memindahkan siswa.
                  </p>
                </div>
              ) : (
                <>
                  <div className="rounded-xl border border-gray-200 bg-[#F6F7F5] p-3.5">
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5">
                      <label className="font-bold text-[#111827]">
                        Pilih Siswa ({selectedStudentIds.length} terpilih dari{" "}
                        {availableStudents.length}) *
                      </label>
                      <button
                        type="button"
                        onClick={toggleSelectAllFilteredStudents}
                        className="cursor-pointer font-bold text-[#1B5E3A] hover:underline"
                      >
                        {filteredPickerStudents.length > 0 &&
                        filteredPickerStudents.every((s) =>
                          selectedStudentIds.includes(Number(s.id))
                        )
                          ? "Batal Pilih Semua"
                          : `Pilih Semua (${filteredPickerStudents.length})`}
                      </button>
                    </div>

                    <div className="mb-2.5 flex flex-col gap-2 sm:flex-row">
                      <div className="relative flex-1">
                        <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-gray-400" />
                        <input
                          type="text"
                          value={studentPickerSearch}
                          onChange={(e) => setStudentPickerSearch(e.target.value)}
                          placeholder="Cari nama atau NISN siswa..."
                          className="w-full rounded-xl border border-gray-200 bg-white py-2 pr-3 pl-8 text-xs"
                        />
                      </div>
                      <select
                        value={studentPickerKelas}
                        onChange={(e) => setStudentPickerKelas(e.target.value)}
                        className="rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs font-semibold text-gray-700"
                      >
                        <option value="all">Semua Kelas</option>
                        {availableKelasOptions.map((kls) => (
                          <option key={kls} value={kls}>
                            {kls}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="max-h-44 space-y-1.5 overflow-y-auto rounded-xl border border-gray-200 bg-white p-2">
                      {filteredPickerStudents.length === 0 ? (
                        <p className="py-4 text-center text-[11px] text-gray-400">
                          Tidak ada siswa yang sesuai pencarian.
                        </p>
                      ) : (
                        filteredPickerStudents.map((st) => {
                          const isChecked = selectedStudentIds.includes(Number(st.id));
                          return (
                            <label
                              key={st.id}
                              className={`flex cursor-pointer items-center justify-between gap-2 rounded-lg px-2.5 py-2 transition ${
                                isChecked ? "bg-[#1B5E3A]/10" : "hover:bg-gray-50"
                              }`}
                            >
                              <div className="flex items-center gap-2.5">
                                <input
                                  type="checkbox"
                                  checked={isChecked}
                                  onChange={() => toggleStudentSelection(Number(st.id))}
                                  className="h-4 w-4 rounded border-gray-300 accent-[#1B5E3A]"
                                />
                                <div>
                                  <p className="font-bold text-[#111827]">{st.name}</p>
                                  <p className="text-[11px] text-gray-400">
                                    {[st.nisn ? `NISN ${st.nisn}` : null, st.kelas || st.jurusan].filter(Boolean).join(" · ") || st.email || "-"}
                                  </p>
                                </div>
                              </div>
                            </label>
                          );
                        })
                      )}
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block font-semibold text-gray-700">
                      Perusahaan Mitra (DUDI) *
                    </label>
                    <SelectField
                      value={createForm.perusahaan_id}
                      onChange={(compId) =>
                        setCreateForm({ ...createForm, perusahaan_id: compId })
                      }
                      options={[
                        { value: "", label: "-- Pilih Perusahaan DUDI --" },
                        ...activeCompanies.map((c) => ({ value: String(c.id), label: c.nama })),
                      ]}
                    />
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block font-semibold text-gray-700">
                        Guru Pembimbing *
                      </label>
                      <SelectField
                        value={createForm.guru_id}
                        onChange={(v) => setCreateForm({ ...createForm, guru_id: v })}
                        options={[
                          { value: "", label: "-- Pilih Guru Pembimbing --" },
                          ...activeGurus.map((g) => ({ value: String(g.id), label: g.name })),
                        ]}
                      />
                    </div>

                    <div>
                      <label className="mb-1 block font-semibold text-gray-700">
                        Nomor Surat Masuk / Balasan DUDI *
                      </label>
                      <input
                        type="text"
                        value={createForm.nomor_surat_masuk}
                        onChange={(e) =>
                          setCreateForm({ ...createForm, nomor_surat_masuk: e.target.value })
                        }
                        placeholder="Contoh: 042/HRD-PKL/XII/2026"
                        className="w-full rounded-xl border border-gray-200 px-3 py-2 font-mono text-xs text-gray-800 focus:border-[#1B5E3A] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block font-semibold text-gray-700">
                        Tanggal Mulai PKL *
                      </label>
                      <input
                        type="date"
                        value={createForm.tanggal_mulai}
                        onChange={(e) =>
                          setCreateForm({ ...createForm, tanggal_mulai: e.target.value })
                        }
                        className="w-full rounded-xl border border-gray-200 px-3 py-2 text-xs text-gray-800"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block font-semibold text-gray-700">
                        Tanggal Selesai PKL
                      </label>
                      <input
                        type="date"
                        value={createForm.tanggal_selesai}
                        onChange={(e) =>
                          setCreateForm({ ...createForm, tanggal_selesai: e.target.value })
                        }
                        className="w-full rounded-xl border border-gray-200 px-3 py-2 text-xs text-gray-800"
                      />
                    </div>
                  </div>
                </>
              )}

              <div className="flex justify-end gap-2 border-t border-gray-100 pt-4">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="cursor-pointer rounded-xl border border-gray-200 px-4 py-2 font-semibold text-gray-600 hover:bg-gray-50"
                >
                  Batal
                </button>
                {availableStudents.length > 0 && (
                  <button
                    type="submit"
                    disabled={submitting || Boolean(createRealtimeError)}
                    className="cursor-pointer rounded-xl bg-[#1B5E3A] px-4 py-2 font-bold text-white transition hover:bg-[#154A2E] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {submitting
                      ? "Menyimpan..."
                      : `Simpan Penempatan (${selectedStudentIds.length || 0})`}
                  </button>
                )}
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL RINCIAN & FINALISASI NILAI (READ-ONLY + TERKUNCI PERMANEN SETELAH FINAL) */}
      {gradeModalRow && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-2xl border border-gray-200 bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between border-b border-gray-100 pb-3">
              <div>
                <h2 className="text-base font-bold text-[#111827]">
                  {gradeModalRow.grade.tone === "final"
                    ? "Rincian Nilai Akhir (Terkunci)"
                    : "Verifikasi & Finalisasi Nilai"}
                </h2>
                <p className="mt-0.5 text-xs text-gray-500">
                  {gradeModalRow.siswa?.name} · {gradeModalRow.perusahaan?.nama || "-"}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setGradeModalRowKey(null)}
                className="cursor-pointer rounded-lg p-1 text-gray-400 hover:bg-gray-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-4 text-xs">
              {gradeError && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 font-medium text-rose-700">
                  {gradeError}
                </div>
              )}

              {/* Banner Status Penguncian */}
              {gradeModalRow.grade.tone === "final" ? (
                <div className="flex items-start gap-2.5 rounded-xl border border-[#1B5E3A]/25 bg-[#1B5E3A]/8 p-3 text-[#0D3B22]">
                  <Lock className="mt-0.5 h-4 w-4 shrink-0 text-[#1B5E3A]" />
                  <p>
                    Nilai akhir telah <strong>difinalisasi dan dikunci permanen</strong>. Nilai
                    tidak dapat diubah kembali.
                  </p>
                </div>
              ) : gradeModalRow.grade.tone === "waiting" ? (
                <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3 text-amber-900">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                  <p>
                    Nilai dari pembimbing sudah masuk dan menunggu pengesahan. Pastikan angka sudah
                    benar sebelum dikunci permanen.
                  </p>
                </div>
              ) : (
                <div className="flex items-start gap-2.5 rounded-xl border border-gray-200 bg-[#F6F7F5] p-3 text-gray-600">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-gray-400" />
                  <p>
                    Menunggu input nilai dari Pembimbing DUDI dan Guru Pembimbing. Admin tidak
                    mengubah nilai secara langsung.
                  </p>
                </div>
              )}

              {/* Rincian Nilai Read-Only */}
              <div className="grid grid-cols-3 gap-2.5">
                <div className="rounded-xl border border-gray-200/80 bg-[#F6F7F5] p-3">
                  <p className="text-[11px] font-medium text-gray-500">Nilai DUDI</p>
                  <p className="mt-1 text-lg font-extrabold text-[#111827]">
                    {gradeModalRow.assessment?.nilai_mentor ?? "—"}
                  </p>
                </div>
                <div className="rounded-xl border border-gray-200/80 bg-[#F6F7F5] p-3">
                  <p className="text-[11px] font-medium text-gray-500">Nilai Guru</p>
                  <p className="mt-1 text-lg font-extrabold text-[#111827]">
                    {gradeModalRow.assessment?.nilai_guru ?? "—"}
                  </p>
                </div>
                <div className="rounded-xl border border-[#1B5E3A]/25 bg-[#1B5E3A]/8 p-3">
                  <p className="text-[11px] font-semibold text-[#1B5E3A]">Nilai Akhir</p>
                  <p className="mt-1 text-lg font-extrabold text-[#0D3B22]">
                    {gradeModalRow.grade.score !== null ? gradeModalRow.grade.score : "—"}
                  </p>
                </div>
              </div>

              {/* Panel Finalisasi Darurat (Hanya jika nilai belum masuk & Admin membuka opsi darurat) */}
              {gradeModalRow.grade.tone === "none" && emergencyMode && (
                <form
                  onSubmit={requestEmergencyFinalize}
                  className="space-y-3 rounded-xl border border-amber-200 bg-amber-50/60 p-3.5"
                >
                  <div className="flex items-center gap-1.5 font-bold text-amber-900">
                    <ShieldAlert className="h-4 w-4 text-amber-600" />
                    <span>Finalisasi Darurat (Lembar Nilai Manual)</span>
                  </div>
                  <p className="text-[11px] text-amber-800">
                    Gunakan hanya jika mentor DUDI nonaktif atau penempatan diputus sehingga nilai
                    harus disahkan dari lembar fisik perusahaan.
                  </p>

                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <label className="mb-1 block font-semibold text-gray-700">Nilai DUDI</label>
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={gradeForm.nilai_dudi}
                        onChange={(e) => {
                          const val = e.target.value;
                          const g = gradeForm.nilai_guru;
                          const autoAkhir =
                            val !== "" && g !== ""
                              ? String(Math.round((Number(val) + Number(g)) / 2))
                              : val !== ""
                              ? val
                              : g;
                          setGradeForm({
                            ...gradeForm,
                            nilai_dudi: val,
                            nilai_akhir: autoAkhir,
                          });
                        }}
                        placeholder="0-100"
                        className="w-full rounded-xl border border-gray-200 bg-white px-2.5 py-1.5 text-gray-800"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block font-semibold text-gray-700">Nilai Guru</label>
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={gradeForm.nilai_guru}
                        onChange={(e) => {
                          const val = e.target.value;
                          const d = gradeForm.nilai_dudi;
                          const autoAkhir =
                            val !== "" && d !== ""
                              ? String(Math.round((Number(val) + Number(d)) / 2))
                              : val !== ""
                              ? val
                              : d;
                          setGradeForm({
                            ...gradeForm,
                            nilai_guru: val,
                            nilai_akhir: autoAkhir,
                          });
                        }}
                        placeholder="0-100"
                        className="w-full rounded-xl border border-gray-200 bg-white px-2.5 py-1.5 text-gray-800"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block font-bold text-[#1B5E3A]">Nilai Akhir *</label>
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={gradeForm.nilai_akhir}
                        onChange={(e) =>
                          setGradeForm({ ...gradeForm, nilai_akhir: e.target.value })
                        }
                        placeholder="0-100"
                        className="w-full rounded-xl border border-[#1B5E3A]/40 bg-white px-2.5 py-1.5 font-extrabold text-[#111827]"
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block font-semibold text-gray-700">
                      Alasan Pengesahan Darurat (Wajib untuk Audit) *
                    </label>
                    <textarea
                      rows={2}
                      value={gradeForm.alasan_darurat}
                      onChange={(e) =>
                        setGradeForm({ ...gradeForm, alasan_darurat: e.target.value })
                      }
                      placeholder="Contoh: Mentor DUDI sudah resign, nilai disahkan sesuai lembar stempel HRD..."
                      className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-gray-800"
                      required
                    />
                  </div>

                  <div className="flex justify-end gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setEmergencyMode(false)}
                      className="cursor-pointer rounded-xl border border-gray-200 bg-white px-3 py-1.5 font-semibold text-gray-600"
                    >
                      Batal Darurat
                    </button>
                    <button
                      type="submit"
                      disabled={submitting}
                      className="cursor-pointer rounded-xl bg-amber-600 px-3.5 py-1.5 font-bold text-white hover:bg-amber-700 disabled:opacity-50"
                    >
                      Sahkan Nilai Darurat
                    </button>
                  </div>
                </form>
              )}

              {/* Footer Modal */}
              <div className="flex items-center justify-between gap-2 border-t border-gray-100 pt-3">
                {gradeModalRow.grade.tone === "none" && !emergencyMode ? (
                  <button
                    type="button"
                    onClick={() => setEmergencyMode(true)}
                    className="cursor-pointer text-[11px] font-semibold text-amber-700 hover:underline"
                  >
                    Kendala mentor? Finalisasi darurat
                  </button>
                ) : (
                  <span />
                )}

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setGradeModalRowKey(null)}
                    className="cursor-pointer rounded-xl border border-gray-200 px-4 py-2 font-semibold text-gray-600 hover:bg-gray-50"
                  >
                    Tutup
                  </button>

                  {gradeModalRow.grade.tone === "waiting" && (
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={requestFinalizeSubmittedGrade}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#1B5E3A] px-4 py-2 font-bold text-white hover:bg-[#154A2E] disabled:opacity-50"
                    >
                      <Lock className="h-3.5 w-3.5" />
                      <span>Finalisasi Nilai</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL AKSI PENEMPATAN (Ganti Guru, Mutasi, Selesai, Putus) */}
      {actionModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-lg rounded-2xl border border-gray-200 bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between border-b border-gray-100 pb-3">
              <div>
                <h2 className="text-base font-bold text-[#111827]">
                  {actionModal.mode === "GantiGuru" && "Ganti Guru Pembimbing"}
                  {actionModal.mode === "Pindah" && "Mutasi Perusahaan DUDI"}
                  {actionModal.mode === "Selesai" && "Selesaikan Penempatan PKL"}
                  {actionModal.mode === "Diputus" && "Nonaktifkan Penempatan"}
                </h2>
                <p className="mt-0.5 text-xs text-gray-500">
                  Siswa:{" "}
                  <strong>
                    {userMap[Number(actionModal.penempatan.siswa_id)]?.name || "-"}
                  </strong>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActionModal(null)}
                className="cursor-pointer rounded-lg p-1 text-gray-400 hover:bg-gray-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleConfirmAction} className="mt-4 space-y-3 text-xs">
              {actionError && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 font-medium text-rose-700">
                  {actionError}
                </div>
              )}

              {actionModal.mode === "GantiGuru" && (
                <div>
                  <label className="mb-1 block font-semibold text-gray-700">
                    Guru Pembimbing Pengganti *
                  </label>
                  <SelectField
                    value={actionForm.new_guru_id}
                    onChange={(v) => setActionForm({ ...actionForm, new_guru_id: v })}
                    options={[
                      { value: "", label: "-- Pilih Guru Baru --" },
                      ...activeGurus.map((g) => ({ value: String(g.id), label: g.name })),
                    ]}
                  />
                </div>
              )}

              {actionModal.mode === "Pindah" && (
                <>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block font-semibold text-gray-700">
                        Perusahaan Tujuan *
                      </label>
                      <SelectField
                        value={actionForm.new_perusahaan_id}
                        onChange={(compId) =>
                          setActionForm({ ...actionForm, new_perusahaan_id: compId })
                        }
                        options={activeCompanies.map((c) => ({
                          value: String(c.id),
                          label: c.nama,
                        }))}
                      />
                    </div>
                    <div>
                      <label className="mb-1 block font-semibold text-gray-700">
                        Nomor Surat Masuk Baru
                      </label>
                      <input
                        type="text"
                        value={actionForm.nomor_surat_masuk}
                        onChange={(e) =>
                          setActionForm({ ...actionForm, nomor_surat_masuk: e.target.value })
                        }
                        placeholder="No. surat DUDI tujuan"
                        className="w-full rounded-xl border border-gray-200 px-3 py-2 font-mono text-xs"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block font-semibold text-gray-700">
                        Tanggal Mulai Baru *
                      </label>
                      <input
                        type="date"
                        value={actionForm.new_tanggal_mulai}
                        onChange={(e) =>
                          setActionForm({ ...actionForm, new_tanggal_mulai: e.target.value })
                        }
                        className="w-full rounded-xl border border-gray-200 px-3 py-2 text-xs"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block font-semibold text-gray-700">
                        Guru Pembimbing *
                      </label>
                      <SelectField
                        value={actionForm.new_guru_id}
                        onChange={(v) => setActionForm({ ...actionForm, new_guru_id: v })}
                        options={activeGurus.map((g) => ({ value: String(g.id), label: g.name }))}
                      />
                    </div>
                  </div>
                </>
              )}

              <div>
                <label className="mb-1 block font-semibold text-gray-700">
                  Tanggal Efektif Perubahan *
                </label>
                <input
                  type="date"
                  value={actionForm.tanggal_selesai}
                  onChange={(e) =>
                    setActionForm({ ...actionForm, tanggal_selesai: e.target.value })
                  }
                  className="w-full rounded-xl border border-gray-200 px-3 py-2 text-xs"
                />
              </div>

              <div>
                <label className="mb-1 block font-semibold text-gray-700">
                  Alasan / Catatan Arsip *
                </label>
                <textarea
                  rows={3}
                  value={actionForm.alasan_perubahan}
                  onChange={(e) =>
                    setActionForm({ ...actionForm, alasan_perubahan: e.target.value })
                  }
                  placeholder="Tuliskan keterangan perubahan untuk riwayat arsip..."
                  className="w-full rounded-xl border border-gray-200 px-3 py-2 text-xs"
                />
              </div>

              <div className="flex justify-end gap-2 border-t border-gray-100 pt-3">
                <button
                  type="button"
                  onClick={() => setActionModal(null)}
                  className="cursor-pointer rounded-xl border border-gray-200 px-4 py-2 font-semibold text-gray-600 hover:bg-gray-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className={`cursor-pointer rounded-xl px-4 py-2 font-bold text-white transition disabled:opacity-50 ${
                    actionModal.mode === "Diputus"
                      ? "bg-rose-600 hover:bg-rose-700"
                      : "bg-[#1B5E3A] hover:bg-[#154A2E]"
                  }`}
                >
                  {submitting ? "Memproses..." : "Lanjutkan"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DIALOG KONFIRMASI GLOBAL (WAJIB UNTUK SETIAP PERUBAHAN & FINALISASI) */}
      <ConfirmDialog
        open={Boolean(confirmDialog)}
        title={confirmDialog?.title}
        description={confirmDialog?.description}
        confirmLabel={confirmDialog?.confirmLabel}
        variant={confirmDialog?.variant || "warning"}
        loading={confirmLoading}
        onCancel={() => !confirmLoading && setConfirmDialog(null)}
        onConfirm={async () => {
          if (!confirmDialog?.action) return;
          setConfirmLoading(true);
          try {
            await confirmDialog.action();
            setConfirmDialog(null);
          } finally {
            setConfirmLoading(false);
          }
        }}
      />
    </div>
  );
}
