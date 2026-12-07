import ConfirmDialog from "../../component/ui/ConfirmDialog";
import { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  Building2,
  Calendar,
  CheckCheck,
  ChevronDown,
  ChevronRight,
  Download,
  Lock,
  MoreHorizontal,
  Search,
  ShieldAlert,
  X,
} from "lucide-react";
import {
  adminApi,
  loadAdminState,
  onAdminDataChange,
  syncAdminFromApi,
} from "../../utils/adminData";

const TP_DEFINITIONS = [
  {
    num: 1,
    key: "tp1",
    code: "TP 1",
    shortTitle: "Soft Skills",
    fullTitle: "Menerapkan soft skills yang dibutuhkan dalam dunia kerja (tempat PKL)",
  },
  {
    num: 2,
    key: "tp2",
    code: "TP 2",
    shortTitle: "Norma, POS & K3LH",
    fullTitle: "Menerapkan norma, POS, dan K3LH yang ada pada dunia kerja (tempat PKL)",
  },
  {
    num: 3,
    key: "tp3",
    code: "TP 3",
    shortTitle: "Kompetensi Teknis",
    fullTitle:
      "Menerapkan kompetensi teknis yang sudah dipelajari di sekolah dan/atau baru dipelajari pada dunia kerja (tempat PKL)",
  },
  {
    num: 4,
    key: "tp4",
    code: "TP 4",
    shortTitle: "Alur Bisnis & Wirausaha",
    fullTitle: "Memahami alur bisnis dunia kerja tempat PKL dan wawasan wirausaha",
  },
];

function todayIso() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(
    now.getDate()
  ).padStart(2, "0")}`;
}

function getInitial(name = "") {
  return (String(name).trim().charAt(0) || "S").toUpperCase();
}

function numOrNull(val) {
  if (val === null || val === undefined || val === "") return null;
  const n = Number(val);
  return Number.isNaN(n) ? null : Math.round(n);
}

function parseJsonObject(raw) {
  if (!raw) return {};
  if (typeof raw === "object") return raw;
  if (typeof raw === "string") {
    try {
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === "object" ? parsed : {};
    } catch {
      return {};
    }
  }
  return {};
}

function extractTpEntry(sourceObj, tpNum, fallbackScore = null) {
  if (Array.isArray(sourceObj)) {
    const item = sourceObj[tpNum - 1];
    if (item && typeof item === "object") {
      const sc = numOrNull(item.skor ?? item.nilai ?? item.score);
      return {
        score: sc !== null ? sc : fallbackScore,
        desc: item.deskripsi || item.deskripsi_capaian || "",
      };
    }
    const sc = numOrNull(item);
    return { score: sc !== null ? sc : fallbackScore, desc: "" };
  }

  const raw =
    sourceObj?.[`tp${tpNum}`] ??
    sourceObj?.[`tp_${tpNum}`] ??
    sourceObj?.[tpNum] ??
    sourceObj?.[String(tpNum)];

  if (raw && typeof raw === "object") {
    const sc = numOrNull(raw.skor ?? raw.nilai ?? raw.score);
    return {
      score: sc !== null ? sc : fallbackScore,
      desc: raw.deskripsi || raw.deskripsi_capaian || "",
    };
  }

  const sc = numOrNull(raw);
  return {
    score: sc !== null ? sc : fallbackScore,
    desc:
      sourceObj?.[`deskripsi_tp${tpNum}`] ||
      sourceObj?.[`desc_${tpNum}`] ||
      "",
  };
}

function resolveGradeDetail(assessment) {
  if (!assessment) {
    return {
      score: null,
      status: "Belum dinilai",
      tone: "none",
      idukaAvg: null,
      guruAvg: null,
      tps: TP_DEFINITIONS.map((tp) => ({
        ...tp,
        iduka: null,
        guru: null,
        avg: null,
        desc: "",
      })),
    };
  }

  const tpIdukaObj = parseJsonObject(assessment.tp_iduka);
  const tpSekolahObj = parseJsonObject(assessment.tp_sekolah);

  const nMentor = numOrNull(assessment.nilai_mentor);
  const nGuru = numOrNull(assessment.nilai_guru);

  const tps = TP_DEFINITIONS.map((tp) => {
    const idukaEntry = extractTpEntry(tpIdukaObj, tp.num, nMentor);
    const guruEntry = extractTpEntry(tpSekolahObj, tp.num, nGuru);
    const iduka = idukaEntry.score;
    const guru = guruEntry.score;

    let avg = null;
    if (iduka !== null && guru !== null) {
      avg = Math.round((iduka + guru) / 2);
    } else if (iduka !== null) {
      avg = iduka;
    } else if (guru !== null) {
      avg = guru;
    }

    return {
      ...tp,
      iduka,
      guru,
      avg,
      desc: idukaEntry.desc || guruEntry.desc || "",
    };
  });

  const validIduka = tps.filter((t) => t.iduka !== null);
  const validGuru = tps.filter((t) => t.guru !== null);

  const idukaAvg =
    nMentor !== null
      ? nMentor
      : validIduka.length > 0
      ? Math.round(validIduka.reduce((acc, t) => acc + t.iduka, 0) / validIduka.length)
      : null;

  const guruAvg =
    nGuru !== null
      ? nGuru
      : validGuru.length > 0
      ? Math.round(validGuru.reduce((acc, t) => acc + t.guru, 0) / validGuru.length)
      : null;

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
      return {
        score,
        status: "Menunggu",
        tone: "waiting",
        idukaAvg,
        guruAvg,
        tps,
      };
    }
    return {
      score,
      status: "Final",
      tone: "final",
      idukaAvg,
      guruAvg,
      tps,
    };
  }

  const validTpAvgs = tps.filter((t) => t.avg !== null);
  if (validTpAvgs.length > 0) {
    const score = Math.round(
      validTpAvgs.reduce((acc, t) => acc + t.avg, 0) / validTpAvgs.length
    );
    return {
      score,
      status: "Menunggu",
      tone: "waiting",
      idukaAvg,
      guruAvg,
      tps,
    };
  }

  return {
    score: null,
    status: "Belum dinilai",
    tone: "none",
    idukaAvg: null,
    guruAvg: null,
    tps,
  };
}

export default function AdminRekapPenilaian({ onBack }) {
  const [state, setState] = useState(() => loadAdminState());
  const [gradeTab, setGradeTab] = useState("all"); // all | final | waiting | none
  const [periodFilter, setPeriodFilter] = useState("all");
  const [companyFilter, setCompanyFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [showAllMobile, setShowAllMobile] = useState(false);

  const [selectedKeys, setSelectedKeys] = useState([]);
  const [openMenuId, setOpenMenuId] = useState(null);
  const [toastMsg, setToastMsg] = useState("");
  const [confirmDialog, setConfirmDialog] = useState(null);
  const [confirmLoading, setConfirmLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Modal Rincian & Finalisasi Nilai (Read-Only + Finalisasi Terkunci)
  const [detailRowKey, setDetailRowKey] = useState(null);
  const [emergencyMode, setEmergencyMode] = useState(false);
  const [emergencyForm, setEmergencyForm] = useState({
    nilai_dudi: "",
    nilai_guru: "",
    nilai_akhir: "",
    alasan_darurat: "",
  });
  const [detailError, setDetailError] = useState("");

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
    setSelectedKeys([]);
  }, [gradeTab, periodFilter, companyFilter, search]);

  const activePeriodLabel = useMemo(() => {
    const p =
      (state.periods || []).find((item) => String(item.id) === String(periodFilter)) ||
      (state.periods || [])[0];
    if (!p?.name) return "TA 2026/2027";
    return p.name.toUpperCase().startsWith("TA") ? p.name : `TA ${p.name}`;
  }, [state.periods, periodFilter]);

  useEffect(() => {
    window.dispatchEvent(
      new CustomEvent("sipkl:admin-header-override", {
        detail: {
          title: "Rekap Penilaian",
          subtitle: `Nilai akhir PKL (4 Tujuan Pembelajaran) · ${activePeriodLabel}`,
        },
      })
    );
    return () => {
      window.dispatchEvent(
        new CustomEvent("sipkl:admin-header-override", { detail: null })
      );
    };
  }, [activePeriodLabel]);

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

  const rows = useMemo(() => {
    const placements = state.penempatans || [];
    const placedStudentIds = new Set();

    const placedRows = placements.map((p) => {
      placedStudentIds.add(Number(p.siswa_id));
      const siswa = userMap[Number(p.siswa_id)] || null;
      const perusahaan = companyMap[Number(p.perusahaan_id)] || null;
      const guru = userMap[Number(p.guru_id)] || null;
      const picDudi = p.perusahaan_id ? picByCompany[Number(p.perusahaan_id)] || null : null;
      const assessment = assessmentByPlacementId[Number(p.id)] || null;
      const grade = resolveGradeDetail(assessment);

      return {
        rowKey: `pl-${p.id}`,
        isPlaced: true,
        placement: p,
        siswa,
        siswaId: Number(p.siswa_id),
        perusahaan,
        guru,
        pembimbingName: picDudi?.name || guru?.name || "Belum ada pembimbing",
        periodId: p.pkl_period_id || p.period_id || null,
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
        pembimbingName: "Belum ada mentor",
        periodId: null,
        assessment: null,
        grade: resolveGradeDetail(null),
      }));

    return [...placedRows, ...unplacedRows];
  }, [
    state.penempatans,
    state.users,
    userMap,
    companyMap,
    picByCompany,
    assessmentByPlacementId,
  ]);

  const detailRow = useMemo(
    () => (detailRowKey ? rows.find((r) => r.rowKey === detailRowKey) || null : null),
    [detailRowKey, rows]
  );

  const analytics = useMemo(() => {
    const finalRows = rows.filter((r) => r.grade.tone === "final");
    const waitingRows = rows.filter((r) => r.grade.tone === "waiting");
    const ungradedRows = rows.filter((r) => r.grade.tone === "none");
    const scoredRows = rows.filter((r) => r.grade.score !== null);

    const avgScore =
      scoredRows.length > 0
        ? Math.round(
            scoredRows.reduce((acc, r) => acc + Number(r.grade.score), 0) / scoredRows.length
          )
        : 0;

    // Sebaran Nilai Akhir (4 kategori)
    let b90 = 0;
    let b80 = 0;
    let b70 = 0;
    let bUnder70 = 0;
    scoredRows.forEach((r) => {
      const s = Number(r.grade.score);
      if (s >= 90) b90 += 1;
      else if (s >= 80) b80 += 1;
      else if (s >= 70) b70 += 1;
      else bUnder70 += 1;
    });

    const buckets = [
      { label: "90–100", count: b90, color: "bg-[#1B5E3A]" },
      { label: "80–89", count: b80, color: "bg-[#236B44]" },
      { label: "70–79", count: b70, color: "bg-[#7FA891]" },
      { label: "< 70", count: bUnder70, color: "bg-[#B7D1C2]" },
    ];
    const maxBucket = Math.max(1, ...buckets.map((b) => b.count));

    // Rata-rata per Tujuan Pembelajaran (TP 1 – TP 4)
    const tpAverages = TP_DEFINITIONS.map((tp, idx) => {
      const valid = scoredRows.filter((r) => r.grade.tps[idx]?.avg !== null);
      const value =
        valid.length > 0
          ? Math.round(
              valid.reduce((acc, r) => acc + Number(r.grade.tps[idx].avg), 0) / valid.length
            )
          : 0;
      return {
        ...tp,
        label: `${tp.code} · ${tp.shortTitle}`,
        value,
      };
    });

    return {
      total: rows.length,
      placedCount: rows.filter((r) => r.isPlaced).length,
      finalCount: finalRows.length,
      waitingCount: waitingRows.length,
      ungradedCount: ungradedRows.length,
      avgScore,
      buckets,
      maxBucket,
      tpAverages,
    };
  }, [rows]);

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((row) => {
      if (gradeTab !== "all" && row.grade.tone !== gradeTab) return false;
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
      return [
        row.siswa?.name,
        row.siswa?.nisn,
        row.siswa?.kelas,
        row.perusahaan?.nama,
        row.pembimbingName,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase()
        .includes(q);
    });
  }, [rows, gradeTab, periodFilter, companyFilter, search]);

  const selectableFilteredRows = useMemo(
    () => filteredRows.filter((r) => r.isPlaced && r.grade.tone === "waiting"),
    [filteredRows]
  );

  const allSelectableChecked =
    selectableFilteredRows.length > 0 &&
    selectableFilteredRows.every((r) => selectedKeys.includes(r.rowKey));

  const mobileDisplayedRows = showAllMobile ? filteredRows : filteredRows.slice(0, 4);

  function toggleRowCheck(row) {
    if (!row.isPlaced || row.grade.tone !== "waiting") return;
    setSelectedKeys((prev) =>
      prev.includes(row.rowKey)
        ? prev.filter((k) => k !== row.rowKey)
        : [...prev, row.rowKey]
    );
  }

  function toggleSelectAllWaiting() {
    const keys = selectableFilteredRows.map((r) => r.rowKey);
    if (allSelectableChecked) {
      setSelectedKeys((prev) => prev.filter((k) => !keys.includes(k)));
    } else {
      setSelectedKeys((prev) => Array.from(new Set([...prev, ...keys])));
    }
  }

  function openDetailModal(row) {
    if (!row.isPlaced) return;
    setDetailError("");
    setEmergencyMode(false);
    setEmergencyForm({
      nilai_dudi: "",
      nilai_guru: "",
      nilai_akhir: "",
      alasan_darurat: "",
    });
    setDetailRowKey(row.rowKey);
  }

  function handleBulkFinalizeSelected() {
    const targets = rows.filter(
      (r) => selectedKeys.includes(r.rowKey) && r.isPlaced && r.grade.tone === "waiting"
    );
    if (targets.length === 0) return;

    setConfirmDialog({
      title: `Finalisasi ${targets.length} Nilai Siswa Terpilih?`,
      description: `Sebanyak ${targets.length} nilai siswa akan disahkan secara resmi dan DIKUNCI PERMANEN. Setelah difinalisasi, nilai tidak dapat diubah kembali oleh siapa pun.`,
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
                nilai_mentor: row.assessment?.nilai_mentor ?? row.grade.idukaAvg ?? null,
                nilai_guru: row.assessment?.nilai_guru ?? row.grade.guruAvg ?? null,
                nilai_akhir: finalScore,
                nilai_rata_rata: finalScore,
                reason: "Pengesahan final nilai PKL melalui Rekap Penilaian oleh Admin Pokja.",
              });
            }
            if (res?.ok) successCount += 1;
          }

          await syncAdminFromApi();
          setSelectedKeys([]);
          showToast(
            `${successCount} nilai siswa berhasil difinalisasi dan dikunci permanen.`
          );
        } finally {
          setSubmitting(false);
        }
      },
    });
  }

  function requestSingleFinalize() {
    if (!detailRow || !detailRow.placement || detailRow.grade.tone !== "waiting") return;
    const studentName = detailRow.siswa?.name || "siswa ini";
    const finalScore = detailRow.grade.score;

    setConfirmDialog({
      title: `Finalisasi Nilai Akhir ${studentName}?`,
      description: `Nilai akhir (${finalScore ?? "-"}) akan disahkan secara resmi dan DIKUNCI PERMANEN. Setelah difinalisasi, nilai tidak dapat diubah kembali.`,
      confirmLabel: "Ya, Finalisasi & Kunci Nilai",
      variant: "warning",
      action: async () => {
        setSubmitting(true);
        setDetailError("");
        try {
          const assessmentId = detailRow.assessment?.id;
          const placementId = detailRow.placement.id;
          let res;

          if (assessmentId && typeof adminApi.releaseAssessment === "function") {
            res = await adminApi.releaseAssessment(assessmentId);
          } else if (typeof adminApi.emergencyFinalizeAssessment === "function") {
            res = await adminApi.emergencyFinalizeAssessment(placementId, {
              nilai_mentor: detailRow.assessment?.nilai_mentor ?? detailRow.grade.idukaAvg ?? null,
              nilai_guru: detailRow.assessment?.nilai_guru ?? detailRow.grade.guruAvg ?? null,
              nilai_akhir: finalScore,
              nilai_rata_rata: finalScore,
              reason: "Pengesahan final nilai PKL oleh Admin Pokja.",
            });
          }

          if (res && !res.ok) {
            setDetailError(res.data?.message || "Gagal memfinalisasi nilai siswa.");
            return;
          }

          await syncAdminFromApi();
          setDetailRowKey(null);
          showToast(`Nilai akhir ${studentName} telah difinalisasi dan dikunci permanen.`);
        } finally {
          setSubmitting(false);
        }
      },
    });
  }

  function requestEmergencyFinalize(e) {
    e.preventDefault();
    if (!detailRow || !detailRow.placement || detailRow.grade.tone === "final") return;
    setDetailError("");

    const nDudi = emergencyForm.nilai_dudi === "" ? null : Number(emergencyForm.nilai_dudi);
    const nGuru = emergencyForm.nilai_guru === "" ? null : Number(emergencyForm.nilai_guru);
    let nAkhir = emergencyForm.nilai_akhir === "" ? null : Number(emergencyForm.nilai_akhir);

    if (nAkhir === null && (nDudi !== null || nGuru !== null)) {
      nAkhir =
        nDudi !== null && nGuru !== null
          ? Math.round((nDudi + nGuru) / 2)
          : Math.round(nDudi ?? nGuru);
    }

    if (nAkhir === null || Number.isNaN(nAkhir) || nAkhir < 0 || nAkhir > 100) {
      setDetailError("Masukkan nilai akhir dari lembar nilai resmi perusahaan (0 – 100).");
      return;
    }

    const reason = emergencyForm.alasan_darurat.trim();
    if (reason.length < 10) {
      setDetailError("Alasan finalisasi darurat wajib diisi minimal 10 karakter untuk log audit.");
      return;
    }

    const studentName = detailRow.siswa?.name || "siswa ini";
    setConfirmDialog({
      title: `Sahkan Finalisasi Darurat (${studentName})?`,
      description: `Nilai akhir (${nAkhir}) berdasarkan lembar nilai manual perusahaan akan disahkan dan DIKUNCI PERMANEN. Setelah difinalisasi, nilai tidak dapat diubah kembali.`,
      confirmLabel: "Ya, Sahkan & Kunci Permanen",
      variant: "danger",
      action: async () => {
        setSubmitting(true);
        try {
          const res = await adminApi.emergencyFinalizeAssessment(detailRow.placement.id, {
            nilai_mentor: nDudi,
            nilai_guru: nGuru,
            nilai_akhir: nAkhir,
            nilai_rata_rata: nAkhir,
            reason,
          });

          if (res && !res.ok) {
            setDetailError(res.data?.message || "Gagal memproses finalisasi darurat.");
            return;
          }

          await syncAdminFromApi();
          setDetailRowKey(null);
          showToast(`Nilai darurat ${studentName} berhasil disahkan dan dikunci.`);
        } finally {
          setSubmitting(false);
        }
      },
    });
  }

  function handleExportCsv() {
    const header = [
      "Nama Siswa",
      "NISN",
      "Kelas",
      "Perusahaan DUDI",
      "Pembimbing",
      "TP 1 (Soft Skills)",
      "TP 2 (Norma, POS & K3LH)",
      "TP 3 (Kompetensi Teknis)",
      "TP 4 (Alur Bisnis & Wirausaha)",
      "Rata-rata IDUKA",
      "Rata-rata Guru",
      "Nilai Akhir",
      "Status Nilai",
    ];
    const lines = filteredRows.map((r) => [
      `"${(r.siswa?.name || "").replace(/"/g, '""')}"`,
      `"${r.siswa?.nisn || ""}"`,
      `"${r.siswa?.kelas || ""}"`,
      `"${(r.perusahaan?.nama || "Belum ditempatkan").replace(/"/g, '""')}"`,
      `"${(r.pembimbingName || "").replace(/"/g, '""')}"`,
      r.grade.tps[0]?.avg ?? "-",
      r.grade.tps[1]?.avg ?? "-",
      r.grade.tps[2]?.avg ?? "-",
      r.grade.tps[3]?.avg ?? "-",
      r.grade.idukaAvg ?? "-",
      r.grade.guruAvg ?? "-",
      r.grade.score ?? "-",
      `"${r.grade.status}"`,
    ]);
    const csv = [header.join(","), ...lines.map((l) => l.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `rekap-penilaian-tp-pkl-${todayIso()}.csv`;
    link.click();
    URL.revokeObjectURL(url);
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

      {/* TOP NAVIGATION BAR */}
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-bold text-gray-500 transition hover:text-[#1B5E3A]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Kembali ke Penempatan & Penilaian</span>
        </button>

        <button
          type="button"
          onClick={handleExportCsv}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3.5 py-2 text-xs font-bold text-gray-700 transition hover:bg-gray-50"
        >
          <Download className="h-3.5 w-3.5 text-gray-500" />
          <span>Unduh CSV</span>
        </button>
      </div>

      {/* MOBILE SUBHEADER & SEARCH (< md) */}
      <div className="space-y-3 md:hidden">
        <div>
          <h1 className="text-xl font-extrabold tracking-tight text-[#111827]">
            Rekap Penilaian
          </h1>
          <p className="mt-0.5 text-xs text-gray-400">
            Nilai akhir PKL (4 TP) · {activePeriodLabel}
          </p>
        </div>

        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari siswa atau DUDI"
            className="w-full rounded-xl border border-gray-200/90 bg-white py-2.5 pr-4 pl-10 text-xs text-gray-700 placeholder:text-gray-400 focus:border-[#1B5E3A] focus:outline-none"
          />
        </div>
      </div>

      {/* TABLET SUBHEADER (md .. < xl) */}
      <div className="hidden md:flex xl:hidden items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-extrabold tracking-tight text-[#111827]">
            Rekap Penilaian
          </h1>
          <p className="mt-0.5 text-xs text-gray-400">
            Nilai akhir PKL (4 Tujuan Pembelajaran) · {activePeriodLabel}
          </p>
        </div>
      </div>

      {/* 1. KPI SUMMARY STRIP */}
      <section className="grid grid-cols-2 gap-3 md:hidden">
        <div className="rounded-2xl border border-gray-200/80 bg-white p-4">
          <p className="text-[11px] font-medium text-gray-500">Rata-rata Nilai</p>
          <p className="mt-1.5 text-2xl font-extrabold text-[#111827]">
            {analytics.avgScore || "—"}
          </p>
        </div>
        <div className="rounded-2xl border border-gray-200/80 bg-white p-4">
          <p className="text-[11px] font-medium text-gray-500">Sudah Final</p>
          <p className="mt-1.5 text-2xl font-extrabold text-[#111827]">
            {analytics.finalCount}
          </p>
        </div>
        <div className="rounded-2xl border border-gray-200/80 bg-white p-4">
          <p className="text-[11px] font-medium text-gray-500">Menunggu</p>
          <p
            className={`mt-1.5 text-2xl font-extrabold ${
              analytics.waitingCount > 0 ? "text-amber-600" : "text-[#111827]"
            }`}
          >
            {analytics.waitingCount}
          </p>
        </div>
        <div className="rounded-2xl border border-gray-200/80 bg-white p-4">
          <p className="text-[11px] font-medium text-gray-500">Belum Dinilai</p>
          <p
            className={`mt-1.5 text-2xl font-extrabold ${
              analytics.ungradedCount > 0 ? "text-amber-600" : "text-[#111827]"
            }`}
          >
            {analytics.ungradedCount}
          </p>
        </div>
      </section>

      <section className="hidden md:grid grid-cols-4 divide-x divide-gray-100 rounded-2xl border border-gray-200/80 bg-white px-5 py-4">
        <div className="pr-4">
          <p className="text-xs font-medium text-gray-500">
            <span className="xl:hidden">Rata-rata</span>
            <span className="hidden xl:inline">Rata-rata Nilai</span>
          </p>
          <p className="mt-1 text-2xl font-extrabold text-[#111827]">
            {analytics.avgScore || "—"}
          </p>
        </div>
        <div className="px-5">
          <p className="text-xs font-medium text-gray-500">
            <span className="xl:hidden">Final</span>
            <span className="hidden xl:inline">Sudah Final</span>
          </p>
          <p className="mt-1 text-2xl font-extrabold text-[#111827]">
            {analytics.finalCount}
          </p>
        </div>
        <div className="px-5">
          <p className="text-xs font-medium text-gray-500">
            <span className="xl:hidden">Menunggu</span>
            <span className="hidden xl:inline">Menunggu Finalisasi</span>
          </p>
          <p
            className={`mt-1 text-2xl font-extrabold ${
              analytics.waitingCount > 0 ? "text-amber-600" : "text-[#111827]"
            }`}
          >
            {analytics.waitingCount}
          </p>
        </div>
        <div className="pl-5">
          <p className="text-xs font-medium text-gray-500">Belum Dinilai</p>
          <p
            className={`mt-1 text-2xl font-extrabold ${
              analytics.ungradedCount > 0 ? "text-amber-600" : "text-[#111827]"
            }`}
          >
            {analytics.ungradedCount}
          </p>
        </div>
      </section>

      {/* 2. ANALYTICS CHARTS BENTO (Tablet & Desktop >= md) */}
      <section className="hidden md:grid grid-cols-12 gap-4">
        {/* Sebaran Nilai Akhir */}
        <div className="col-span-6 xl:col-span-6 flex flex-col justify-between rounded-2xl border border-gray-200/80 bg-white p-5 sm:p-6">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-[#111827]">Sebaran Nilai Akhir</h2>
              <p className="mt-0.5 text-xs text-gray-400">
                {analytics.placedCount} siswa dengan penempatan
                <span className="hidden xl:inline"> PKL</span>
              </p>
            </div>
            <span className="hidden xl:inline text-xs font-medium text-gray-400">
              Rata-rata {analytics.avgScore || "—"}
            </span>
          </div>

          <div className="mt-6 grid grid-cols-4 items-end gap-4 pt-2">
            {analytics.buckets.map((bucket) => {
              const barPx =
                bucket.count === 0
                  ? 3
                  : Math.max(22, Math.round((bucket.count / analytics.maxBucket) * 96));
              return (
                <div key={bucket.label} className="flex flex-col items-center">
                  <span className="mb-2 text-[11px] font-semibold text-gray-600">
                    {bucket.count} siswa
                  </span>
                  <div className="flex h-24 w-full max-w-[44px] items-end justify-center">
                    <div
                      style={{ height: `${barPx}px` }}
                      className={`w-full rounded-t-md transition-all ${
                        bucket.count === 0 ? "bg-gray-200" : bucket.color
                      }`}
                    />
                  </div>
                  <span className="mt-2.5 text-[11px] font-medium text-gray-400">
                    {bucket.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Rata-rata per Tujuan Pembelajaran (TP 1 – TP 4) */}
        <div className="col-span-6 xl:col-span-6 flex flex-col justify-between rounded-2xl border border-gray-200/80 bg-white p-5 sm:p-6">
          <div>
            <h2 className="text-sm font-bold text-[#111827]">
              <span className="xl:hidden">Rata-rata per TP</span>
              <span className="hidden xl:inline">Rata-rata per Tujuan Pembelajaran</span>
            </h2>
            <p className="mt-0.5 text-xs text-gray-400">
              Skala 0–100 · Gabungan skor IDUKA & Guru Pembimbing
            </p>
          </div>

          <div className="mt-5 space-y-3.5">
            {analytics.tpAverages.map((tp) => (
              <div
                key={tp.key}
                title={tp.fullTitle}
                className="flex items-center gap-3 text-xs"
              >
                <span className="w-44 shrink-0 truncate font-medium text-gray-600">
                  <strong className="font-bold text-[#1B5E3A]">{tp.code}</strong> ·{" "}
                  {tp.shortTitle}
                </span>
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-gray-100">
                  <div
                    style={{ width: `${Math.min(100, Math.max(0, tp.value))}%` }}
                    className="h-full rounded-full bg-[#1B5E3A] transition-all"
                  />
                </div>
                <span className="w-7 shrink-0 text-right font-extrabold text-[#111827]">
                  {tp.value || "—"}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 3. MOBILE TABS & CARDS (< md) */}
      <div className="flex items-center justify-between border-b border-gray-200/80 md:hidden">
        <div className="flex items-center gap-5 overflow-x-auto">
          {[
            { key: "all", label: "Semua", count: analytics.total },
            { key: "final", label: "Final", count: analytics.finalCount },
            { key: "waiting", label: "Menunggu", count: analytics.waitingCount },
            { key: "none", label: "Belum", count: analytics.ungradedCount },
          ].map((tab) => {
            const active = gradeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setGradeTab(tab.key)}
                className={`shrink-0 border-b-2 pb-2.5 text-xs font-bold transition ${
                  active
                    ? "border-[#1B5E3A] text-[#1B5E3A]"
                    : "border-transparent text-gray-500 hover:text-gray-800"
                }`}
              >
                <span>{tab.label}</span>
                <span className="ml-1.5 text-[11px] font-medium text-gray-400">
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        {selectableFilteredRows.length > 0 && (
          <button
            type="button"
            onClick={toggleSelectAllWaiting}
            className="shrink-0 pb-2 text-[11px] font-bold text-[#1B5E3A]"
          >
            {allSelectableChecked ? "Batal pilih" : `Pilih (${selectableFilteredRows.length})`}
          </button>
        )}
      </div>

      <section className="space-y-3 md:hidden">
        {mobileDisplayedRows.length === 0 ? (
          <div className="rounded-2xl border border-gray-200/80 bg-white p-8 text-center text-xs text-gray-400">
            Tidak ada data nilai siswa yang sesuai filter.
          </div>
        ) : (
          mobileDisplayedRows.map((row) => {
            const isWaiting = row.isPlaced && row.grade.tone === "waiting";
            const isChecked = selectedKeys.includes(row.rowKey);

            return (
              <div
                key={row.rowKey}
                onClick={() => openDetailModal(row)}
                className={`rounded-2xl border bg-white p-4 shadow-2xs transition ${
                  row.isPlaced ? "cursor-pointer" : ""
                } ${
                  isChecked
                    ? "border-[#1B5E3A] ring-1 ring-[#1B5E3A]/30"
                    : "border-gray-200/80 hover:border-[#1B5E3A]/40"
                }`}
              >
                <div className="flex items-start justify-between gap-2.5">
                  <div className="flex items-start gap-2.5">
                    {isWaiting && (
                      <input
                        type="checkbox"
                        checked={isChecked}
                        aria-label={`Pilih ${row.siswa?.name || "siswa"}`}
                        onClick={(e) => e.stopPropagation()}
                        onChange={() => toggleRowCheck(row)}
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
                        {row.siswa?.nisn || "-"}
                      </p>
                    </div>
                  </div>

                  <span className="inline-flex shrink-0 items-center gap-1.5 text-[11px] font-semibold text-gray-600">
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

                  <div className="flex items-center justify-between text-gray-400">
                    <span>TP 1 · TP 2 · TP 3 · TP 4</span>
                    <span className="font-semibold text-gray-600">
                      {row.grade.tps[0]?.avg ?? "—"} · {row.grade.tps[1]?.avg ?? "—"} ·{" "}
                      {row.grade.tps[2]?.avg ?? "—"} · {row.grade.tps[3]?.avg ?? "—"}
                    </span>
                  </div>
                </div>

                <div className="mt-3 flex items-center justify-between border-t border-gray-100 pt-2.5 text-[11px]">
                  <div className="flex items-center gap-2.5">
                    <span className="text-gray-400">Nilai Akhir</span>
                    <span className="font-extrabold text-[#111827]">
                      {row.grade.score !== null ? row.grade.score : "—"}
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
            Lihat semua {filteredRows.length} nilai siswa
          </button>
        )}

        {selectedKeys.length > 0 && (
          <div className="sticky bottom-3 z-20 flex items-center justify-between gap-3 rounded-2xl border border-[#1B5E3A]/30 bg-white px-4 py-3 text-xs shadow-lg">
            <span className="font-bold text-gray-700">
              {selectedKeys.length} dari {filteredRows.length} siswa dipilih
            </span>
            <button
              type="button"
              disabled={submitting}
              onClick={handleBulkFinalizeSelected}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#1B5E3A] px-3.5 py-2 font-bold text-white hover:bg-[#154A2E] disabled:opacity-50"
            >
              <CheckCheck className="h-3.5 w-3.5" />
              <span>Finalisasi terpilih</span>
            </button>
          </div>
        )}
      </section>

      {/* 4. TABLET & DESKTOP MAIN TABLE CARD (>= md) */}
      <section className="hidden md:block rounded-2xl border border-gray-200/80 bg-white">
        {/* Toolbar */}
        <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-3.5 border-b border-gray-100 px-5 py-4 sm:px-6">
          <div className="flex items-center gap-6">
            {[
              { key: "all", label: "Semua", shortLabel: "Semua", count: analytics.total },
              { key: "final", label: "Final", shortLabel: "Final", count: analytics.finalCount },
              {
                key: "waiting",
                label: "Menunggu",
                shortLabel: "Menunggu",
                count: analytics.waitingCount,
              },
              {
                key: "none",
                label: "Belum Dinilai",
                shortLabel: "Belum",
                count: analytics.ungradedCount,
              },
            ].map((tab) => {
              const active = gradeTab === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setGradeTab(tab.key)}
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
                placeholder="Cari siswa"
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
                placeholder="Cari siswa"
                className="w-48 rounded-xl border border-gray-200 bg-[#F6F7F5] py-2 pr-3 pl-9 text-xs text-gray-700 placeholder:text-gray-400 focus:border-[#1B5E3A] focus:bg-white focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-visible px-5 sm:px-6">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-gray-100 text-[10px] font-bold uppercase tracking-wider text-gray-400">
                <th className="w-9 py-3.5 pr-2">
                  <input
                    type="checkbox"
                    checked={allSelectableChecked}
                    disabled={selectableFilteredRows.length === 0}
                    onChange={toggleSelectAllWaiting}
                    title={
                      selectableFilteredRows.length > 0
                        ? "Pilih semua siswa berstatus Menunggu"
                        : "Tidak ada nilai berstatus Menunggu"
                    }
                    aria-label="Pilih semua nilai menunggu finalisasi"
                    className="h-4 w-4 cursor-pointer rounded border-gray-300 accent-[#1B5E3A] disabled:cursor-not-allowed disabled:opacity-40"
                  />
                </th>
                <th className="py-3.5 pr-4">SISWA</th>
                <th className="px-3 py-3.5">PERUSAHAAN / MENTOR</th>
                {TP_DEFINITIONS.map((tp) => (
                  <th
                    key={tp.key}
                    title={`${tp.code}: ${tp.fullTitle}`}
                    className="hidden xl:table-cell px-2.5 py-3.5 text-center"
                  >
                    {tp.code}
                  </th>
                ))}
                <th className="px-3 py-3.5 text-center">
                  <span className="xl:hidden">NILAI</span>
                  <span className="hidden xl:inline">NILAI AKHIR</span>
                </th>
                <th className="px-3 py-3.5">STATUS</th>
                <th className="py-3.5 pl-3 text-right" />
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filteredRows.length === 0 ? (
                <tr>
                  <td colSpan={10} className="py-12 text-center text-xs text-gray-400">
                    Tidak ada data rekap penilaian yang sesuai filter saat ini.
                  </td>
                </tr>
              ) : (
                filteredRows.map((row) => {
                  const isWaiting = row.isPlaced && row.grade.tone === "waiting";
                  const isChecked = selectedKeys.includes(row.rowKey);

                  return (
                    <tr
                      key={row.rowKey}
                      onClick={() => openDetailModal(row)}
                      className={`transition ${row.isPlaced ? "cursor-pointer" : ""} ${
                        isChecked ? "bg-[#1B5E3A]/[0.04]" : "hover:bg-gray-50/80"
                      }`}
                    >
                      {/* CHECKBOX */}
                      <td
                        className="w-9 py-4 pr-2"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <input
                          type="checkbox"
                          checked={isChecked}
                          disabled={!isWaiting}
                          onChange={() => toggleRowCheck(row)}
                          title={
                            isWaiting
                              ? "Pilih untuk finalisasi"
                              : row.grade.tone === "final"
                              ? "Nilai sudah final dan terkunci"
                              : "Nilai belum masuk"
                          }
                          aria-label={`Pilih ${row.siswa?.name || "siswa"}`}
                          className="h-4 w-4 cursor-pointer rounded border-gray-300 accent-[#1B5E3A] disabled:cursor-not-allowed disabled:opacity-35"
                        />
                      </td>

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
                              {row.siswa?.nisn || "-"}
                              <span className="hidden xl:inline">
                                {" "}
                                {row.siswa?.kelas ? ` · ${row.siswa.kelas}` : ""}
                              </span>
                            </p>
                          </div>
                        </div>
                      </td>

                      {/* PERUSAHAAN / MENTOR */}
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
                              Belum ada mentor
                            </p>
                          </>
                        )}
                      </td>

                      {/* TP 1 – TP 4 (Desktop xl) */}
                      {row.grade.tps.map((tp) => (
                        <td
                          key={tp.key}
                          className="hidden xl:table-cell px-2.5 py-4 text-center text-gray-600"
                        >
                          {tp.avg ?? "—"}
                        </td>
                      ))}

                      {/* NILAI AKHIR */}
                      <td className="px-3 py-4 text-center font-extrabold text-[#111827]">
                        {row.grade.score !== null ? row.grade.score : "—"}
                      </td>

                      {/* STATUS */}
                      <td className="px-3 py-4">
                        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-gray-700">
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
                      </td>

                      {/* ACTION MENU */}
                      <td
                        className="relative py-4 pl-3 text-right"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="relative inline-block">
                          <button
                            type="button"
                            disabled={!row.isPlaced}
                            onClick={() =>
                              setOpenMenuId((prev) =>
                                prev === row.rowKey ? null : row.rowKey
                              )
                            }
                            aria-label="Menu rincian nilai"
                            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-gray-400 transition hover:bg-gray-100 hover:text-gray-700 disabled:cursor-default disabled:opacity-40"
                          >
                            <MoreHorizontal className="h-4 w-4" />
                          </button>

                          {openMenuId === row.rowKey && row.isPlaced && (
                            <div className="absolute right-0 z-30 mt-1 w-48 rounded-xl border border-gray-200 bg-white p-1 text-left text-xs shadow-lg">
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenMenuId(null);
                                  openDetailModal(row);
                                }}
                                className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 font-semibold text-[#1B5E3A] hover:bg-[#1B5E3A]/8"
                              >
                                <Lock className="h-3.5 w-3.5" />
                                <span>
                                  {row.grade.tone === "final"
                                    ? "Rincian Nilai (Final)"
                                    : row.grade.tone === "waiting"
                                    ? "Verifikasi & Finalisasi"
                                    : "Status Penilaian"}
                                </span>
                              </button>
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
            {selectedKeys.length > 0 ? (
              <>
                <span className="xl:hidden">
                  {filteredRows.length} siswa · {selectedKeys.length} dipilih
                </span>
                <span className="hidden xl:inline">
                  {selectedKeys.length} dari {filteredRows.length} siswa dipilih
                </span>
              </>
            ) : (
              <span>
                {filteredRows.length} siswa · rata-rata nilai {analytics.avgScore || "—"}
              </span>
            )}
          </p>

          <button
            type="button"
            disabled={selectedKeys.length === 0 || submitting}
            onClick={handleBulkFinalizeSelected}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#1B5E3A] px-4 py-2 font-bold text-white shadow-2xs transition hover:bg-[#154A2E] disabled:cursor-not-allowed disabled:opacity-45"
          >
            <CheckCheck className="h-3.5 w-3.5" />
            <span>Finalisasi terpilih</span>
          </button>
        </div>
      </section>

      {/* MODAL RINCIAN & FINALISASI NILAI (4 TUJUAN PEMBELAJARAN) */}
      {detailRow && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-gray-200 bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between border-b border-gray-100 pb-3">
              <div>
                <h2 className="text-base font-bold text-[#111827]">
                  {detailRow.grade.tone === "final"
                    ? "Rincian Nilai Akhir (Terkunci)"
                    : "Verifikasi & Finalisasi Nilai (4 Tujuan Pembelajaran)"}
                </h2>
                <p className="mt-0.5 text-xs text-gray-500">
                  {detailRow.siswa?.name} · {detailRow.perusahaan?.nama || "-"}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDetailRowKey(null)}
                className="cursor-pointer rounded-lg p-1 text-gray-400 hover:bg-gray-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-4 text-xs">
              {detailError && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 font-medium text-rose-700">
                  {detailError}
                </div>
              )}

              {detailRow.grade.tone === "final" ? (
                <div className="flex items-start gap-2.5 rounded-xl border border-[#1B5E3A]/25 bg-[#1B5E3A]/8 p-3 text-[#0D3B22]">
                  <Lock className="mt-0.5 h-4 w-4 shrink-0 text-[#1B5E3A]" />
                  <p>
                    Nilai akhir telah <strong>difinalisasi dan dikunci permanen</strong>. Nilai
                    tidak dapat diubah kembali.
                  </p>
                </div>
              ) : detailRow.grade.tone === "waiting" ? (
                <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3 text-amber-900">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                  <p>
                    Skor 4 Tujuan Pembelajaran sudah masuk dan menunggu pengesahan. Pastikan
                    seluruh capaian sudah sesuai sebelum dikunci permanen.
                  </p>
                </div>
              ) : (
                <div className="flex items-start gap-2.5 rounded-xl border border-gray-200 bg-[#F6F7F5] p-3 text-gray-600">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-gray-400" />
                  <p>
                    Menunggu input skor 4 Tujuan Pembelajaran dari Pembimbing IDUKA dan Guru
                    Pembimbing. Admin tidak mengubah nilai secara langsung.
                  </p>
                </div>
              )}

              {/* Daftar 4 Tujuan Pembelajaran (IDUKA, Guru, Rata-rata) */}
              <div className="overflow-hidden rounded-xl border border-gray-200/80">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-gray-100 bg-[#F6F7F5] text-[10px] font-bold uppercase tracking-wider text-gray-500">
                      <th className="py-2.5 pr-2 pl-3">Tujuan Pembelajaran</th>
                      <th className="px-2 py-2.5 text-center">IDUKA</th>
                      <th className="px-2 py-2.5 text-center">Guru</th>
                      <th className="py-2.5 pr-3 pl-2 text-center">Rata-rata</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {detailRow.grade.tps.map((tp) => (
                      <tr key={tp.key}>
                        <td className="py-2.5 pr-2 pl-3">
                          <span className="inline-block rounded-md bg-[#1B5E3A]/10 px-1.5 py-0.5 text-[10px] font-bold text-[#1B5E3A]">
                            {tp.code}
                          </span>
                          <p className="mt-1 font-semibold text-gray-800">{tp.fullTitle}</p>
                        </td>
                        <td className="px-2 py-2.5 text-center font-semibold text-gray-700">
                          {tp.iduka ?? "—"}
                        </td>
                        <td className="px-2 py-2.5 text-center font-semibold text-gray-700">
                          {tp.guru ?? "—"}
                        </td>
                        <td className="py-2.5 pr-3 pl-2 text-center font-extrabold text-[#111827]">
                          {tp.avg ?? "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="border-t border-gray-200 bg-[#1B5E3A]/8 font-bold text-[#0D3B22]">
                      <td className="py-2.5 pr-2 pl-3">Nilai Rata-rata Keseluruhan</td>
                      <td className="px-2 py-2.5 text-center">
                        {detailRow.grade.idukaAvg ?? "—"}
                      </td>
                      <td className="px-2 py-2.5 text-center">
                        {detailRow.grade.guruAvg ?? "—"}
                      </td>
                      <td className="py-2.5 pr-3 pl-2 text-center text-sm font-extrabold">
                        {detailRow.grade.score ?? "—"}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>

              {/* Panel Finalisasi Darurat (Khusus kendala mentor) */}
              {detailRow.grade.tone === "none" && emergencyMode && (
                <form
                  onSubmit={requestEmergencyFinalize}
                  className="space-y-3 rounded-xl border border-amber-200 bg-amber-50/60 p-3.5"
                >
                  <div className="flex items-center gap-1.5 font-bold text-amber-900">
                    <ShieldAlert className="h-4 w-4 text-amber-600" />
                    <span>Finalisasi Darurat (Lembar Nilai Manual)</span>
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <label className="mb-1 block font-semibold text-gray-700">Rata-rata IDUKA</label>
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={emergencyForm.nilai_dudi}
                        onChange={(e) => {
                          const val = e.target.value;
                          const g = emergencyForm.nilai_guru;
                          const autoAkhir =
                            val !== "" && g !== ""
                              ? String(Math.round((Number(val) + Number(g)) / 2))
                              : val !== ""
                              ? val
                              : g;
                          setEmergencyForm({
                            ...emergencyForm,
                            nilai_dudi: val,
                            nilai_akhir: autoAkhir,
                          });
                        }}
                        placeholder="0-100"
                        className="w-full rounded-xl border border-gray-200 bg-white px-2.5 py-1.5 text-gray-800"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block font-semibold text-gray-700">Rata-rata Guru</label>
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={emergencyForm.nilai_guru}
                        onChange={(e) => {
                          const val = e.target.value;
                          const d = emergencyForm.nilai_dudi;
                          const autoAkhir =
                            val !== "" && d !== ""
                              ? String(Math.round((Number(val) + Number(d)) / 2))
                              : val !== ""
                              ? val
                              : d;
                          setEmergencyForm({
                            ...emergencyForm,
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
                        value={emergencyForm.nilai_akhir}
                        onChange={(e) =>
                          setEmergencyForm({ ...emergencyForm, nilai_akhir: e.target.value })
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
                      value={emergencyForm.alasan_darurat}
                      onChange={(e) =>
                        setEmergencyForm({ ...emergencyForm, alasan_darurat: e.target.value })
                      }
                      placeholder="Contoh: Mentor DUDI nonaktif, nilai disahkan dari lembar resmi HRD..."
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

              <div className="flex items-center justify-between gap-2 border-t border-gray-100 pt-3">
                {detailRow.grade.tone === "none" && !emergencyMode ? (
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
                    onClick={() => setDetailRowKey(null)}
                    className="cursor-pointer rounded-xl border border-gray-200 px-4 py-2 font-semibold text-gray-600 hover:bg-gray-50"
                  >
                    Tutup
                  </button>

                  {detailRow.grade.tone === "waiting" && (
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={requestSingleFinalize}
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

      {/* DIALOG KONFIRMASI PENGUNCIAN NILAI */}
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
