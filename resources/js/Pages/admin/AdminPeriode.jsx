import ConfirmDialog from "../../component/ui/ConfirmDialog";
import { useEffect, useMemo, useState } from "react";
import {
  Archive,
  Calendar,
  CheckCircle2,
  Lock,
  MoreHorizontal,
  Pencil,
  Plus,
  X,
} from "lucide-react";
import {
  adminApi,
  loadAdminState,
  onAdminDataChange,
  syncAdminFromApi,
} from "../../utils/adminData";

const STAGE_META = [
  {
    key: "pendaftaran",
    label: "Pendaftaran & verifikasi",
    shortLabel: "Pendaftaran",
  },
  {
    key: "penempatan",
    label: "Penempatan DUDI",
    shortLabel: "Penempatan",
  },
  {
    key: "pelaksanaan",
    label: "Pelaksanaan PKL",
    shortLabel: "Pelaksanaan PKL",
  },
  {
    key: "penilaian",
    label: "Penilaian akhir",
    shortLabel: "Penilaian",
  },
  {
    key: "finalisasi",
    label: "Finalisasi & arsip",
    shortLabel: "Finalisasi",
  },
];

const MONTHS_SHORT_ID = [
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

const MONTHS_FULL_ID = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
];

const STAGES_STORAGE_KEY = "sipkl_period_stages_v1";

function loadSavedStageMap() {
  try {
    const raw = localStorage.getItem(STAGES_STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function saveStageMap(map) {
  try {
    localStorage.setItem(STAGES_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // ignore storage quota errors
  }
}

function parseIsoDate(iso) {
  if (!iso) return null;
  const clean = String(iso).slice(0, 10);
  const parts = clean.split("-").map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return null;
  return new Date(parts[0], parts[1] - 1, parts[2]);
}

function formatShortDate(iso) {
  const d = parseIsoDate(iso);
  if (!d) return "-";
  return `${d.getDate()} ${MONTHS_SHORT_ID[d.getMonth()]} ${d.getFullYear()}`;
}

function formatFullDate(iso) {
  const d = parseIsoDate(iso);
  if (!d) return "-";
  return `${d.getDate()} ${MONTHS_FULL_ID[d.getMonth()]} ${d.getFullYear()}`;
}

function formatStageRange(startIso, endIso) {
  const s = parseIsoDate(startIso);
  const e = parseIsoDate(endIso);
  if (!s && !e) return "-";
  if (s && !e) return formatShortDate(startIso);
  if (!s && e) return formatShortDate(endIso);

  if (
    s.getFullYear() === e.getFullYear() &&
    s.getMonth() === e.getMonth()
  ) {
    return `${s.getDate()} – ${e.getDate()} ${MONTHS_SHORT_ID[e.getMonth()]} ${e.getFullYear()}`;
  }
  if (s.getFullYear() === e.getFullYear()) {
    return `${s.getDate()} ${MONTHS_SHORT_ID[s.getMonth()]} – ${e.getDate()} ${
      MONTHS_SHORT_ID[e.getMonth()]
    } ${e.getFullYear()}`;
  }
  return `${formatShortDate(startIso)} – ${formatShortDate(endIso)}`;
}

function calcTotalDays(startIso, endIso) {
  const s = parseIsoDate(startIso);
  const e = parseIsoDate(endIso);
  if (!s || !e) return 365;
  const diff = Math.round((e.getTime() - s.getTime()) / 86400000) + 1;
  return diff > 0 ? diff : 365;
}

function getShortYearCode(name = "") {
  const matches = String(name).match(/20(\d{2})\s*\/\s*20(\d{2})/);
  if (matches) return `${matches[1]}/${matches[2]}`;
  const shortMatches = String(name).match(/(\d{2})\s*\/\s*(\d{2})/);
  if (shortMatches) return `${shortMatches[1]}/${shortMatches[2]}`;
  return String(name).slice(0, 5) || "PKL";
}

function buildDefaultStages(startIso, endIso) {
  const s = parseIsoDate(startIso) || new Date(2026, 6, 1);
  const startYear = s.getFullYear();
  const e = parseIsoDate(endIso) || new Date(startYear + 1, 5, 30);
  const endYear = e.getFullYear();

  return [
    {
      ...STAGE_META[0],
      start: `${startYear}-05-01`,
      end: `${startYear}-06-30`,
    },
    {
      ...STAGE_META[1],
      start: `${startYear}-07-01`,
      end: `${startYear}-07-20`,
    },
    {
      ...STAGE_META[2],
      start: `${startYear}-07-01`,
      end: `${endYear}-03-31`,
    },
    {
      ...STAGE_META[3],
      start: `${endYear}-04-01`,
      end: `${endYear}-04-30`,
    },
    {
      ...STAGE_META[4],
      start: `${endYear}-06-01`,
      end: `${endYear}-06-30`,
    },
  ];
}

function resolveCurrentStageIndex(stages, isActive) {
  if (!isActive) return 4;
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();

  // Prioritaskan tahapan utama (Pelaksanaan / Penilaian / Finalisasi / Penempatan / Pendaftaran)
  const priorityOrder = [2, 3, 4, 1, 0];
  for (const idx of priorityOrder) {
    const st = stages[idx];
    const s = parseIsoDate(st?.start)?.getTime();
    const e = parseIsoDate(st?.end)?.getTime();
    if (s && e && today >= s && today <= e) {
      return idx;
    }
  }

  for (let i = stages.length - 1; i >= 0; i--) {
    const s = parseIsoDate(stages[i]?.start)?.getTime();
    if (s && today >= s) return i;
  }
  return 0;
}

function formatNumberId(num) {
  return new Intl.NumberFormat("id-ID").format(Number(num) || 0);
}

export default function AdminPeriode() {
  const [state, setState] = useState(() => loadAdminState());
  const [savedStagesMap, setSavedStagesMap] = useState(() => loadSavedStageMap());
  const [search, setSearch] = useState("");
  const [openMenuId, setOpenMenuId] = useState(null);
  const [heroMenuOpen, setHeroMenuOpen] = useState(false);

  const [toastMsg, setToastMsg] = useState("");
  const [confirmDialog, setConfirmDialog] = useState(null);
  const [confirmLoading, setConfirmLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Modal State: "create" | "edit" | "detail" | null
  const [modalMode, setModalMode] = useState(null);
  const [modalPeriod, setModalPeriod] = useState(null);
  const [formError, setFormError] = useState("");
  const [periodForm, setPeriodForm] = useState({
    name: "",
    start_date: "",
    end_date: "",
    set_active: true,
    stages: buildDefaultStages("2026-07-01", "2027-06-30"),
  });

  const showToast = (msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(""), 4500);
  };

  useEffect(() => {
    const refresh = () => setState(loadAdminState());
    return onAdminDataChange(refresh);
  }, []);

  useEffect(() => {
    const closeMenus = () => {
      setOpenMenuId(null);
      setHeroMenuOpen(false);
    };
    document.addEventListener("click", closeMenus);
    return () => document.removeEventListener("click", closeMenus);
  }, []);

  // Sinkronkan judul header & hubungkan input pencarian di header AdminLayout
  useEffect(() => {
    window.dispatchEvent(
      new CustomEvent("sipkl:admin-header-override", {
        detail: {
          title: "Periode PKL",
          subtitle: "Tahun ajaran, tahapan, dan riwayat periode",
          searchPlaceholder: "Cari periode",
        },
      })
    );

    const headerInput = document.querySelector("header input[type='text'], header input:not([type])");
    const handleHeaderSearch = (e) => {
      setSearch(e.target.value || "");
    };
    if (headerInput) {
      headerInput.addEventListener("input", handleHeaderSearch);
    }

    return () => {
      if (headerInput) {
        headerInput.removeEventListener("input", handleHeaderSearch);
      }
      window.dispatchEvent(
        new CustomEvent("sipkl:admin-header-override", { detail: null })
      );
    };
  }, []);

  const enrichedPeriods = useMemo(() => {
    const rawPeriods = state.periods || [];
    const allStudents = (state.users || []).filter((u) => u.role === "siswa");
    const allCompanies = state.perusahaans || [];
    const allPlacements = state.penempatans || [];
    const allJournals = state.jurnals || state.journals || [];

    const activeRaw =
      rawPeriods.find((p) => Boolean(p.is_active)) || rawPeriods[0] || null;

    return rawPeriods.map((p, index) => {
      const isActive = activeRaw ? Number(p.id) === Number(activeRaw.id) : index === 0;
      const startDate = p.start_date || "2026-07-01";
      const endDate = p.end_date || "2027-06-30";

      const periodPlacements = allPlacements.filter((pl) => {
        const pid = pl.pkl_period_id || pl.period_id;
        return pid ? Number(pid) === Number(p.id) : isActive;
      });

      const placedStudentIds = new Set(
        periodPlacements.map((pl) => Number(pl.siswa_id)).filter(Boolean)
      );
      const placedCompanyIds = new Set(
        periodPlacements.map((pl) => Number(pl.perusahaan_id)).filter(Boolean)
      );

      const siswaCount =
        p.siswa_count ??
        p.students_count ??
        (isActive
          ? Math.max(allStudents.length, placedStudentIds.size)
          : placedStudentIds.size);

      const dudiCount =
        p.dudi_count ??
        p.companies_count ??
        (isActive
          ? Math.max(allCompanies.length, placedCompanyIds.size)
          : placedCompanyIds.size);

      const activePlacementsCount = periodPlacements.filter((pl) => {
        const st = String(pl.status || "").toLowerCase();
        return st === "aktif" || st === "active" || st === "berjalan";
      }).length;

      const journalCount =
        p.jurnal_count ??
        p.journals_count ??
        (isActive ? allJournals.length : 0);

      const customStages = savedStagesMap[String(p.id)] || p.stages;
      const stages =
        Array.isArray(customStages) && customStages.length === 5
          ? customStages.map((st, idx) => ({
              ...STAGE_META[idx],
              start: st.start || buildDefaultStages(startDate, endDate)[idx].start,
              end: st.end || buildDefaultStages(startDate, endDate)[idx].end,
            }))
          : buildDefaultStages(startDate, endDate);

      const activeStageIdx = resolveCurrentStageIndex(stages, isActive);

      return {
        ...p,
        isActive,
        startDate,
        endDate,
        totalDays: calcTotalDays(startDate, endDate),
        shortCode: getShortYearCode(p.name),
        siswaCount,
        dudiCount,
        activePlacementsCount,
        journalCount,
        stages,
        activeStageIdx,
      };
    });
  }, [state, savedStagesMap]);

  const activePeriod = useMemo(
    () => enrichedPeriods.find((p) => p.isActive) || enrichedPeriods[0] || null,
    [enrichedPeriods]
  );

  const filteredPeriods = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return enrichedPeriods;
    return enrichedPeriods.filter((p) =>
      [
        p.name,
        p.shortCode,
        formatShortDate(p.startDate),
        formatShortDate(p.endDate),
        p.isActive ? "aktif berjalan" : "arsip terkunci",
      ]
        .join(" ")
        .toLowerCase()
        .includes(q)
    );
  }, [enrichedPeriods, search]);

  function openCreateModal() {
    const latestYearMatch = String(activePeriod?.name || "2026/2027").match(/(\d{4})/);
    const nextStartYear = latestYearMatch ? Number(latestYearMatch[1]) + 1 : 2027;
    const nextEndYear = nextStartYear + 1;
    const startIso = `${nextStartYear}-07-01`;
    const endIso = `${nextEndYear}-06-30`;

    setFormError("");
    setModalPeriod(null);
    setPeriodForm({
      name: `${nextStartYear}/${nextEndYear}`,
      start_date: startIso,
      end_date: endIso,
      set_active: enrichedPeriods.length === 0,
      stages: buildDefaultStages(startIso, endIso),
    });
    setModalMode("create");
  }

  function openEditModal(period) {
    if (!period) return;
    setFormError("");
    setModalPeriod(period);
    setPeriodForm({
      name: period.name || "",
      start_date: String(period.startDate || "").slice(0, 10),
      end_date: String(period.endDate || "").slice(0, 10),
      set_active: Boolean(period.isActive),
      stages: period.stages.map((st) => ({ ...st })),
    });
    setModalMode("edit");
  }

  function openDetailModal(period) {
    if (!period) return;
    setFormError("");
    setModalPeriod(period);
    setModalMode("detail");
  }

  function handleStageDateChange(idx, field, value) {
    setPeriodForm((prev) => {
      const nextStages = prev.stages.map((st, i) =>
        i === idx ? { ...st, [field]: value } : st
      );
      return { ...prev, stages: nextStages };
    });
  }

  async function handleSavePeriod(e) {
    e.preventDefault();
    setFormError("");

    const trimmedName = periodForm.name.trim();
    if (!trimmedName) {
      setFormError("Nama tahun ajaran wajib diisi (contoh: 2026/2027).");
      return;
    }
    if (!periodForm.start_date || !periodForm.end_date) {
      setFormError("Tanggal mulai dan tanggal selesai periode wajib diisi.");
      return;
    }
    if (periodForm.end_date < periodForm.start_date) {
      setFormError("Tanggal selesai tidak boleh lebih awal dari tanggal mulai.");
      return;
    }

    setSubmitting(true);
    try {
      if (modalMode === "create") {
        let createdId = null;
        if (typeof adminApi.createPeriod === "function") {
          const res = await adminApi.createPeriod({
            name: trimmedName,
            start_date: periodForm.start_date,
            end_date: periodForm.end_date,
            is_active: periodForm.set_active ? 1 : 0,
          });
          if (res && !res.ok) {
            setFormError(res.data?.message || "Gagal menambahkan periode baru.");
            return;
          }
          createdId = res?.data?.data?.id || res?.data?.id || null;
        }

        await syncAdminFromApi();
        const latestPeriods = loadAdminState().periods || [];
        const targetId =
          createdId ||
          latestPeriods.find((p) => p.name === trimmedName)?.id ||
          latestPeriods[latestPeriods.length - 1]?.id;

        if (targetId) {
          const nextMap = {
            ...savedStagesMap,
            [String(targetId)]: periodForm.stages,
          };
          setSavedStagesMap(nextMap);
          saveStageMap(nextMap);
        }

        setModalMode(null);
        showToast(`Periode Tahun Ajaran ${trimmedName} berhasil ditambahkan.`);
      } else if (modalMode === "edit" && modalPeriod) {
        if (typeof adminApi.updatePeriod === "function") {
          const res = await adminApi.updatePeriod(modalPeriod.id, {
            name: trimmedName,
            start_date: periodForm.start_date,
            end_date: periodForm.end_date,
            is_active: periodForm.set_active ? 1 : 0,
          });
          if (res && !res.ok) {
            setFormError(res.data?.message || "Gagal memperbarui data periode.");
            return;
          }
        }

        const nextMap = {
          ...savedStagesMap,
          [String(modalPeriod.id)]: periodForm.stages,
        };
        setSavedStagesMap(nextMap);
        saveStageMap(nextMap);

        await syncAdminFromApi();
        setModalMode(null);
        showToast(`Perubahan pada Tahun Ajaran ${trimmedName} berhasil disimpan.`);
      }
    } finally {
      setSubmitting(false);
    }
  }

  function requestActivatePeriod(period) {
    if (!period || period.isActive) return;
    setConfirmDialog({
      title: `Aktifkan Tahun Ajaran ${period.name}?`,
      description: `Periode ${period.name} akan ditetapkan sebagai Periode Aktif berjalan. Periode aktif sebelumnya akan otomatis diarsipkan dan datanya dikunci.`,
      confirmLabel: "Ya, Aktifkan Periode",
      variant: "warning",
      action: async () => {
        setSubmitting(true);
        try {
          if (typeof adminApi.activatePeriod === "function") {
            await adminApi.activatePeriod(period.id);
          } else if (typeof adminApi.updatePeriod === "function") {
            await adminApi.updatePeriod(period.id, {
              name: period.name,
              start_date: period.startDate,
              end_date: period.endDate,
              is_active: 1,
            });
          }
          await syncAdminFromApi();
          setModalMode(null);
          showToast(`Tahun Ajaran ${period.name} kini menjadi Periode Aktif.`);
        } finally {
          setSubmitting(false);
        }
      },
    });
  }

  function requestArchivePeriod(period) {
    if (!period || !period.isActive) return;
    setConfirmDialog({
      title: `Arsipkan Tahun Ajaran ${period.name}?`,
      description: `Data penempatan dan penilaian pada Tahun Ajaran ${period.name} akan dikunci sebagai arsip permanen dan tetap tersimpan dalam riwayat.`,
      confirmLabel: "Ya, Arsipkan & Kunci",
      variant: "warning",
      action: async () => {
        setSubmitting(true);
        try {
          if (typeof adminApi.updatePeriod === "function") {
            await adminApi.updatePeriod(period.id, {
              name: period.name,
              start_date: period.startDate,
              end_date: period.endDate,
              is_active: 0,
            });
          }
          await syncAdminFromApi();
          showToast(`Tahun Ajaran ${period.name} telah diarsipkan.`);
        } finally {
          setSubmitting(false);
        }
      },
    });
  }

  const activeStage = activePeriod
    ? activePeriod.stages[activePeriod.activeStageIdx] || activePeriod.stages[0]
    : null;

  const progressTrackPercent = activePeriod
    ? Math.min(100, Math.max(0, ((activePeriod.activeStageIdx + 0.5) / 4) * 100))
    : 0;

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

      {/* SUBHEADER FOR MOBILE & TABLET (< xl) */}
      <div className="flex items-start justify-between gap-3 xl:hidden">
        <div>
          <h1 className="text-xl font-extrabold tracking-tight text-[#111827]">
            Periode PKL
          </h1>
          <p className="mt-0.5 text-xs text-gray-400">
            <span className="md:hidden">Tahun ajaran & riwayat</span>
            <span className="hidden md:inline">Tahun ajaran dan riwayat periode</span>
          </p>
        </div>

        {/* Mobile Square + Button */}
        <button
          type="button"
          onClick={openCreateModal}
          aria-label="Tambah periode baru"
          className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-xl bg-[#1B5E3A] text-white shadow-2xs transition hover:bg-[#154A2E] active:scale-95 md:hidden"
        >
          <Plus className="h-5 w-5" />
        </button>

        {/* Tablet + Tambah Button */}
        <button
          type="button"
          onClick={openCreateModal}
          className="hidden md:inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl bg-[#1B5E3A] px-4 py-2.5 text-xs font-bold text-white shadow-2xs transition hover:bg-[#154A2E]"
        >
          <Plus className="h-4 w-4" />
          <span>Tambah</span>
        </button>
      </div>

      {/* 1. ACTIVE PERIOD HERO CARD */}
      {activePeriod ? (
        <section className="rounded-2xl border border-gray-200/80 bg-white">
          <div className="p-5 sm:p-6">
            {/* Top Row */}
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#1B5E3A]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#1B5E3A]" />
                  <span>PERIODE AKTIF</span>
                </div>

                <h2 className="mt-1.5 text-xl sm:text-2xl font-extrabold tracking-tight text-[#111827]">
                  Tahun Ajaran {activePeriod.name}
                </h2>

                <p className="mt-1 text-xs text-gray-400">
                  <span className="xl:hidden">
                    {formatShortDate(activePeriod.startDate)} –{" "}
                    {formatShortDate(activePeriod.endDate)}
                  </span>
                  <span className="hidden xl:inline">
                    {formatFullDate(activePeriod.startDate)} –{" "}
                    {formatFullDate(activePeriod.endDate)} · {activePeriod.totalDays} hari
                  </span>
                </p>
              </div>

              {/* Action Buttons (Tablet & Desktop >= md) */}
              <div className="hidden md:flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => openEditModal(activePeriod)}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3.5 py-2 text-xs font-semibold text-gray-700 transition hover:bg-gray-50"
                >
                  <Pencil className="h-3.5 w-3.5 text-gray-500" />
                  <span>Ubah periode</span>
                </button>

                {/* Desktop overflow menu */}
                <div
                  className="relative hidden xl:block"
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    type="button"
                    onClick={() => setHeroMenuOpen((prev) => !prev)}
                    aria-label="Opsi periode aktif"
                    className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-gray-400 transition hover:bg-gray-100 hover:text-gray-700"
                  >
                    <MoreHorizontal className="h-4 w-4" />
                  </button>

                  {heroMenuOpen && (
                    <div className="absolute right-0 z-30 mt-1 w-48 rounded-xl border border-gray-200 bg-white p-1 text-left text-xs shadow-lg">
                      <button
                        type="button"
                        onClick={() => {
                          setHeroMenuOpen(false);
                          openEditModal(activePeriod);
                        }}
                        className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 font-semibold text-gray-700 hover:bg-gray-50"
                      >
                        <Pencil className="h-3.5 w-3.5 text-gray-500" />
                        <span>Atur Jadwal 5 Tahap</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setHeroMenuOpen(false);
                          requestArchivePeriod(activePeriod);
                        }}
                        className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 font-semibold text-amber-700 hover:bg-amber-50"
                      >
                        <Archive className="h-3.5 w-3.5" />
                        <span>Arsipkan Periode</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Mobile Segmented Progress (< md) */}
            {activeStage && (
              <div
                onClick={() => openEditModal(activePeriod)}
                className="mt-4 cursor-pointer md:hidden"
              >
                <div className="flex items-center justify-between text-[11px] text-gray-400">
                  <span>Tahap {activePeriod.activeStageIdx + 1} dari 5</span>
                  <span>Berakhir {formatShortDate(activeStage.end)}</span>
                </div>
                <p className="mt-1 text-xs font-bold text-[#111827]">{activeStage.label}</p>
                <div className="mt-2 grid grid-cols-5 gap-1.5">
                  {activePeriod.stages.map((st, idx) => (
                    <div
                      key={st.key}
                      className={`h-1.5 rounded-full transition-all ${
                        idx <= activePeriod.activeStageIdx ? "bg-[#1B5E3A]" : "bg-gray-200"
                      }`}
                    />
                  ))}
                </div>
              </div>
            )}

            {/* Tablet & Desktop 5-Stage Horizontal Timeline (>= md) */}
            <div className="relative mt-6 hidden md:block pt-1">
              {/* Connecting Track */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute top-[10px] right-[14%] left-[2.25rem] h-[2px] bg-gray-200"
              >
                <div
                  style={{ width: `${progressTrackPercent}%` }}
                  className="h-full bg-[#1B5E3A] transition-all duration-300"
                />
              </div>

              <div className="relative grid grid-cols-5 gap-3">
                {activePeriod.stages.map((stage, idx) => {
                  const isCompleted = idx < activePeriod.activeStageIdx;
                  const isCurrent = idx === activePeriod.activeStageIdx;

                  return (
                    <div key={stage.key} className="flex flex-col">
                      {/* Node */}
                      <div className="flex h-4 items-center pl-8">
                        {isCurrent ? (
                          <span className="h-3.5 w-3.5 rounded-full border-[2.5px] border-[#1B5E3A] bg-white shadow-2xs" />
                        ) : isCompleted ? (
                          <span className="h-2.5 w-2.5 rounded-full bg-[#1B5E3A]" />
                        ) : (
                          <span className="h-2.5 w-2.5 rounded-full bg-gray-200" />
                        )}
                      </div>

                      {/* Stage Title & Date */}
                      <p
                        className={`mt-2.5 text-xs leading-snug ${
                          isCurrent
                            ? "font-bold text-[#111827]"
                            : isCompleted
                            ? "font-semibold text-[#111827]"
                            : "font-medium text-gray-400"
                        }`}
                      >
                        <span className="xl:hidden">{stage.shortLabel}</span>
                        <span className="hidden xl:inline">{stage.label}</span>
                      </p>

                      <p
                        className={`mt-0.5 text-[11px] ${
                          isCurrent ? "text-gray-500" : "text-gray-400"
                        }`}
                      >
                        {formatStageRange(stage.start, stage.end)}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Bottom Metrics Strip */}
          {/* Mobile: 2x2 Grid (< md) */}
          <div className="grid grid-cols-2 border-t border-gray-100 md:hidden">
            <div className="border-r border-b border-gray-100 p-4">
              <p className="text-lg font-extrabold text-[#111827]">
                {formatNumberId(activePeriod.siswaCount)}
              </p>
              <p className="mt-0.5 text-[11px] text-gray-400">Siswa</p>
            </div>
            <div className="border-b border-gray-100 p-4">
              <p className="text-lg font-extrabold text-[#111827]">
                {formatNumberId(activePeriod.dudiCount)}
              </p>
              <p className="mt-0.5 text-[11px] text-gray-400">DUDI</p>
            </div>
            <div className="border-r border-gray-100 p-4">
              <p className="text-lg font-extrabold text-[#111827]">
                {formatNumberId(activePeriod.activePlacementsCount)}
              </p>
              <p className="mt-0.5 text-[11px] text-gray-400">Penempatan Aktif</p>
            </div>
            <div className="p-4">
              <p className="text-lg font-extrabold text-[#111827]">
                {formatNumberId(activePeriod.journalCount)}
              </p>
              <p className="mt-0.5 text-[11px] text-gray-400">Jurnal Terisi</p>
            </div>
          </div>

          {/* Tablet & Desktop: 4-Column Horizontal Strip (>= md) */}
          <div className="hidden md:grid grid-cols-4 divide-x divide-gray-100 border-t border-gray-100 px-5 py-4 sm:px-6">
            <div className="pr-4">
              <p className="text-lg font-extrabold text-[#111827]">
                {formatNumberId(activePeriod.siswaCount)}
              </p>
              <p className="mt-0.5 text-[11px] text-gray-400">Siswa</p>
            </div>
            <div className="px-5">
              <p className="text-lg font-extrabold text-[#111827]">
                {formatNumberId(activePeriod.dudiCount)}
              </p>
              <p className="mt-0.5 text-[11px] text-gray-400">DUDI</p>
            </div>
            <div className="px-5">
              <p className="text-lg font-extrabold text-[#111827]">
                {formatNumberId(activePeriod.activePlacementsCount)}
              </p>
              <p className="mt-0.5 text-[11px] text-gray-400">
                <span className="xl:hidden">Penempatan Aktif</span>
                <span className="hidden xl:inline">Penempatan aktif</span>
              </p>
            </div>
            <div className="pl-5">
              <p className="text-lg font-extrabold text-[#111827]">
                {formatNumberId(activePeriod.journalCount)}
              </p>
              <p className="mt-0.5 text-[11px] text-gray-400">
                <span className="xl:hidden">Jurnal Terisi</span>
                <span className="hidden xl:inline">Jurnal terisi</span>
              </p>
            </div>
          </div>
        </section>
      ) : (
        <section className="rounded-2xl border border-gray-200/80 bg-white p-8 text-center text-xs text-gray-400">
          Belum ada data periode PKL yang tercatat.
        </section>
      )}

      {/* 2. RIWAYAT PERIODE CARD */}
      <section className="rounded-2xl border border-gray-200/80 bg-white">
        {/* Card Header */}
        <div className="flex items-center justify-between gap-3 border-b border-gray-100 px-5 py-4 sm:px-6">
          <div>
            <h2 className="text-sm font-bold text-[#111827]">Riwayat Periode</h2>
            <p className="mt-0.5 text-xs text-gray-400">
              <span>{filteredPeriods.length} periode tercatat</span>
              <span className="hidden xl:inline"> · data lama tetap tersimpan</span>
            </p>
          </div>

          {/* Desktop + Tambah Periode Button */}
          <button
            type="button"
            onClick={openCreateModal}
            className="hidden xl:inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#1B5E3A] px-4 py-2 text-xs font-bold text-white shadow-2xs transition hover:bg-[#154A2E]"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Tambah Periode</span>
          </button>
        </div>

        {/* Mobile List (< md) */}
        <div className="divide-y divide-gray-100 md:hidden">
          {filteredPeriods.length === 0 ? (
            <div className="p-8 text-center text-xs text-gray-400">
              Tidak ada periode yang sesuai pencarian.
            </div>
          ) : (
            filteredPeriods.map((period) => (
              <div
                key={period.id}
                onClick={() =>
                  period.isActive ? openEditModal(period) : openDetailModal(period)
                }
                className="flex cursor-pointer items-start justify-between gap-3 px-4 py-3.5 transition hover:bg-gray-50/80"
              >
                <div>
                  <p className="text-xs font-bold text-[#111827]">{period.name}</p>
                  <p className="mt-0.5 text-[11px] text-gray-400">
                    {formatShortDate(period.startDate)} – {formatShortDate(period.endDate)}
                  </p>
                  <p className="mt-0.5 text-[11px] text-gray-400">
                    {formatNumberId(period.siswaCount)} siswa ·{" "}
                    {formatNumberId(period.dudiCount)} DUDI
                  </p>
                </div>

                <span className="inline-flex shrink-0 items-center gap-1.5 text-[11px] font-semibold text-gray-700">
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      period.isActive ? "bg-[#1B5E3A]" : "bg-gray-300"
                    }`}
                  />
                  {period.isActive ? "Aktif" : "Arsip"}
                </span>
              </div>
            ))
          )}
        </div>

        {/* Tablet & Desktop Table (>= md) */}
        <div className="hidden md:block overflow-visible px-5 sm:px-6">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-gray-100 text-[10px] font-bold uppercase tracking-wider text-gray-400">
                <th className="py-3.5 pr-4">TAHUN AJARAN</th>
                <th className="px-3 py-3.5">RENTANG</th>
                <th className="hidden xl:table-cell px-3 py-3.5">SISWA</th>
                <th className="hidden xl:table-cell px-3 py-3.5">DUDI</th>
                <th className="px-3 py-3.5">STATUS</th>
                <th className="py-3.5 pl-3 text-right" />
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filteredPeriods.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-xs text-gray-400">
                    Tidak ada riwayat periode yang sesuai pencarian.
                  </td>
                </tr>
              ) : (
                filteredPeriods.map((period) => (
                  <tr
                    key={period.id}
                    onClick={() =>
                      period.isActive ? openEditModal(period) : openDetailModal(period)
                    }
                    className="cursor-pointer transition hover:bg-gray-50/80"
                  >
                    {/* TAHUN AJARAN */}
                    <td className="py-4 pr-4">
                      <div className="flex items-center gap-3">
                        <div
                          className={`hidden xl:flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-[11px] font-extrabold ${
                            period.isActive
                              ? "bg-[#1B5E3A]/10 text-[#1B5E3A]"
                              : "bg-gray-100 text-gray-500"
                          }`}
                        >
                          {period.shortCode}
                        </div>

                        <div>
                          <p className="font-bold text-[#111827]">{period.name}</p>
                          <p className="mt-0.5 text-[11px] text-gray-400">
                            <span className="xl:hidden">
                              {formatNumberId(period.siswaCount)} siswa ·{" "}
                              {formatNumberId(period.dudiCount)} DUDI
                            </span>
                            <span className="hidden xl:inline">
                              {period.isActive
                                ? "Berjalan · 5 tahap"
                                : "Arsip · data terkunci"}
                            </span>
                          </p>
                        </div>
                      </div>
                    </td>

                    {/* RENTANG */}
                    <td className="px-3 py-4 text-gray-600">
                      {formatShortDate(period.startDate)} – {formatShortDate(period.endDate)}
                    </td>

                    {/* SISWA (Desktop) */}
                    <td className="hidden xl:table-cell px-3 py-4 font-semibold text-gray-700">
                      {formatNumberId(period.siswaCount)}
                    </td>

                    {/* DUDI (Desktop) */}
                    <td className="hidden xl:table-cell px-3 py-4 font-semibold text-gray-700">
                      {formatNumberId(period.dudiCount)}
                    </td>

                    {/* STATUS */}
                    <td className="px-3 py-4">
                      <span
                        className={`inline-flex items-center gap-1.5 text-[11px] font-semibold ${
                          period.isActive ? "text-[#111827]" : "text-gray-500"
                        }`}
                      >
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            period.isActive ? "bg-[#1B5E3A]" : "bg-gray-300"
                          }`}
                        />
                        {period.isActive ? "Aktif" : "Arsip"}
                      </span>
                    </td>

                    {/* ACTION MENU */}
                    <td
                      className="relative py-4 pl-3 text-right"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="relative inline-block">
                        <button
                          type="button"
                          onClick={() =>
                            setOpenMenuId((prev) =>
                              prev === period.id ? null : period.id
                            )
                          }
                          aria-label="Opsi periode"
                          className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-gray-400 transition hover:bg-gray-100 hover:text-gray-700"
                        >
                          <MoreHorizontal className="h-4 w-4" />
                        </button>

                        {openMenuId === period.id && (
                          <div className="absolute right-0 z-30 mt-1 w-48 rounded-xl border border-gray-200 bg-white p-1 text-left text-xs shadow-lg">
                            {period.isActive ? (
                              <>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setOpenMenuId(null);
                                    openEditModal(period);
                                  }}
                                  className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 font-semibold text-gray-700 hover:bg-gray-50"
                                >
                                  <Pencil className="h-3.5 w-3.5 text-gray-500" />
                                  <span>Ubah Periode & Tahapan</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setOpenMenuId(null);
                                    requestArchivePeriod(period);
                                  }}
                                  className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 font-semibold text-amber-700 hover:bg-amber-50"
                                >
                                  <Archive className="h-3.5 w-3.5" />
                                  <span>Arsipkan Periode</span>
                                </button>
                              </>
                            ) : (
                              <>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setOpenMenuId(null);
                                    openDetailModal(period);
                                  }}
                                  className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 font-semibold text-gray-700 hover:bg-gray-50"
                                >
                                  <Lock className="h-3.5 w-3.5 text-gray-500" />
                                  <span>Lihat Rincian Arsip</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setOpenMenuId(null);
                                    requestActivatePeriod(period);
                                  }}
                                  className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 font-semibold text-[#1B5E3A] hover:bg-[#1B5E3A]/8"
                                >
                                  <CheckCircle2 className="h-3.5 w-3.5" />
                                  <span>Jadikan Periode Aktif</span>
                                </button>
                              </>
                            )}
                          </div>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Mobile Bottom Full-Width CTA (< md) */}
      <button
        type="button"
        onClick={openCreateModal}
        className="w-full cursor-pointer rounded-2xl border border-gray-200 bg-white py-3 text-center text-xs font-bold text-[#111827] transition hover:bg-gray-50 md:hidden"
      >
        Tambah periode baru
      </button>

      {/* MODAL TAMBAH / EDIT PERIODE */}
      {(modalMode === "create" || modalMode === "edit") && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => !submitting && setModalMode(null)}
        >
          <div
            className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-gray-200 bg-white p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between border-b border-gray-100 pb-3">
              <div>
                <h2 className="text-base font-bold text-[#111827]">
                  {modalMode === "create" ? "Tambah Periode PKL Baru" : "Edit Periode PKL"}
                </h2>
                <p className="mt-0.5 text-xs text-gray-400">
                  Atur tahun ajaran, rentang waktu, dan jadwal 5 tahapan PKL.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalMode(null)}
                className="cursor-pointer rounded-lg p-1 text-gray-400 hover:bg-gray-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSavePeriod} className="mt-4 space-y-4 text-xs">
              {formError && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 font-medium text-rose-700">
                  {formError}
                </div>
              )}

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block font-semibold text-gray-700">
                    Tahun Ajaran *
                  </label>
                  <input
                    type="text"
                    value={periodForm.name}
                    onChange={(e) =>
                      setPeriodForm({ ...periodForm, name: e.target.value })
                    }
                    placeholder="2026/2027"
                    className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 font-semibold text-gray-800 focus:border-[#1B5E3A] focus:outline-none"
                    required
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-gray-700">
                    Tanggal Mulai *
                  </label>
                  <input
                    type="date"
                    value={periodForm.start_date}
                    onChange={(e) =>
                      setPeriodForm({ ...periodForm, start_date: e.target.value })
                    }
                    className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-gray-800 focus:border-[#1B5E3A] focus:outline-none"
                    required
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-gray-700">
                    Tanggal Selesai *
                  </label>
                  <input
                    type="date"
                    value={periodForm.end_date}
                    onChange={(e) =>
                      setPeriodForm({ ...periodForm, end_date: e.target.value })
                    }
                    className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-gray-800 focus:border-[#1B5E3A] focus:outline-none"
                    required
                  />
                </div>
              </div>

              {/* Jadwal 5 Tahapan */}
              <div className="space-y-2.5 rounded-xl border border-gray-200/80 bg-[#F6F7F5] p-3.5">
                <div className="flex items-center gap-1.5 font-bold text-[#111827]">
                  <Calendar className="h-3.5 w-3.5 text-[#1B5E3A]" />
                  <span>Jadwal 5 Tahapan PKL</span>
                </div>

                <div className="space-y-2">
                  {periodForm.stages.map((st, idx) => (
                    <div
                      key={st.key}
                      className="grid grid-cols-1 items-center gap-2 rounded-xl border border-gray-200/70 bg-white px-3 py-2 sm:grid-cols-12"
                    >
                      <div className="sm:col-span-5">
                        <span className="text-[10px] font-bold text-[#1B5E3A]">
                          Tahap {idx + 1}
                        </span>
                        <p className="font-semibold text-gray-800">{st.label}</p>
                      </div>
                      <div className="flex items-center gap-2 sm:col-span-7">
                        <input
                          type="date"
                          value={st.start}
                          onChange={(e) =>
                            handleStageDateChange(idx, "start", e.target.value)
                          }
                          className="w-full rounded-lg border border-gray-200 px-2.5 py-1.5 text-[11px] text-gray-700 focus:border-[#1B5E3A] focus:outline-none"
                        />
                        <span className="text-gray-400">–</span>
                        <input
                          type="date"
                          value={st.end}
                          onChange={(e) =>
                            handleStageDateChange(idx, "end", e.target.value)
                          }
                          className="w-full rounded-lg border border-gray-200 px-2.5 py-1.5 text-[11px] text-gray-700 focus:border-[#1B5E3A] focus:outline-none"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {modalMode === "create" && (
                <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-gray-200 px-3.5 py-2.5">
                  <input
                    type="checkbox"
                    checked={periodForm.set_active}
                    onChange={(e) =>
                      setPeriodForm({ ...periodForm, set_active: e.target.checked })
                    }
                    className="h-4 w-4 rounded border-gray-300 accent-[#1B5E3A]"
                  />
                  <span className="font-semibold text-gray-700">
                    Jadikan langsung sebagai Periode Aktif berjalan
                  </span>
                </label>
              )}

              <div className="flex justify-end gap-2 border-t border-gray-100 pt-3">
                <button
                  type="button"
                  onClick={() => setModalMode(null)}
                  className="cursor-pointer rounded-xl border border-gray-200 px-4 py-2 font-semibold text-gray-600 hover:bg-gray-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="cursor-pointer rounded-xl bg-[#1B5E3A] px-4 py-2 font-bold text-white hover:bg-[#154A2E] disabled:opacity-50"
                >
                  {submitting
                    ? "Menyimpan..."
                    : modalMode === "create"
                    ? "Simpan Periode"
                    : "Simpan Perubahan"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL DETAIL PERIODE ARSIP (TERKUNCI) */}
      {modalMode === "detail" && modalPeriod && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => setModalMode(null)}
        >
          <div
            className="w-full max-w-lg rounded-2xl border border-gray-200 bg-white p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between border-b border-gray-100 pb-3">
              <div>
                <h2 className="text-base font-bold text-[#111827]">
                  Tahun Ajaran {modalPeriod.name}
                </h2>
                <p className="mt-0.5 text-xs text-gray-400">
                  {formatFullDate(modalPeriod.startDate)} –{" "}
                  {formatFullDate(modalPeriod.endDate)} · {modalPeriod.totalDays} hari
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalMode(null)}
                className="cursor-pointer rounded-lg p-1 text-gray-400 hover:bg-gray-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-4 text-xs">
              <div className="flex items-start gap-2.5 rounded-xl border border-gray-200 bg-[#F6F7F5] p-3 text-gray-600">
                <Lock className="mt-0.5 h-4 w-4 shrink-0 text-gray-500" />
                <p>
                  Periode ini berstatus <strong>Arsip · data terkunci</strong>. Riwayat siswa,
                  DUDI, dan penilaian tetap tersimpan aman dan tidak dapat diubah.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl border border-gray-200/80 p-3">
                  <p className="text-[11px] text-gray-400">Total Siswa</p>
                  <p className="mt-1 text-lg font-extrabold text-[#111827]">
                    {formatNumberId(modalPeriod.siswaCount)}
                  </p>
                </div>
                <div className="rounded-xl border border-gray-200/80 p-3">
                  <p className="text-[11px] text-gray-400">Total DUDI Mitra</p>
                  <p className="mt-1 text-lg font-extrabold text-[#111827]">
                    {formatNumberId(modalPeriod.dudiCount)}
                  </p>
                </div>
              </div>

              <div className="space-y-1.5 rounded-xl border border-gray-200/80 bg-[#F6F7F5] p-3.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-gray-400">
                  Riwayat 5 Tahapan
                </p>
                {modalPeriod.stages.map((st) => (
                  <div
                    key={st.key}
                    className="flex items-center justify-between py-1 text-gray-700"
                  >
                    <span className="font-semibold">{st.label}</span>
                    <span className="text-gray-400">
                      {formatStageRange(st.start, st.end)}
                    </span>
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-between gap-2 border-t border-gray-100 pt-3">
                <button
                  type="button"
                  onClick={() => requestActivatePeriod(modalPeriod)}
                  className="cursor-pointer text-[11px] font-bold text-[#1B5E3A] hover:underline"
                >
                  Jadikan Periode Aktif
                </button>

                <button
                  type="button"
                  onClick={() => setModalMode(null)}
                  className="cursor-pointer rounded-xl border border-gray-200 px-4 py-2 font-semibold text-gray-600 hover:bg-gray-50"
                >
                  Tutup
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* DIALOG KONFIRMASI */}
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
