import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  Award,
  Building2,
  CheckCircle2,
  Clock,
  FileCheck,
  FileText,
  History,
  Lock,
  MapPin,
  Search,
  Send,
  ShieldAlert,
  Upload,
  X,
} from "lucide-react";
import { getAdminSession } from "../../utils/adminAuth";
import {
  adminApi,
  appendAuditLog,
  loadAdminState,
  onAdminDataChange,
  saveAdminState,
} from "../../utils/adminData";

function nowStamp() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(
    now.getDate()
  ).padStart(2, "0")} ${String(now.getHours()).padStart(2, "0")}:${String(
    now.getMinutes()
  ).padStart(2, "0")}`;
}

const FLAG_META = {
  Normal: "border-emerald-200 bg-emerald-50 text-emerald-700",
  "Di Luar Radius": "border-amber-200 bg-amber-50 text-amber-800",
  Terlambat: "border-orange-200 bg-orange-50 text-orange-700",
  "Pulang Cepat": "border-sky-200 bg-sky-50 text-sky-700",
  "Lupa Absen Pulang": "border-indigo-200 bg-indigo-50 text-indigo-700",
  Alpa: "border-rose-200 bg-rose-50 text-rose-700",
};

export default function AdminMonitoring() {
  const [admin] = useState(() => getAdminSession());
  const [state, setState] = useState(() => loadAdminState());
  const [activeTab, setActiveTab] = useState("penilaian");
  const [companyFilter, setCompanyFilter] = useState("all");
  const [search, setSearch] = useState("");

  const [overrideModal, setOverrideModal] = useState(null);
  const [overrideForm, setOverrideForm] = useState({
    technical_score: "",
    attitude_score: "",
    reason: "",
    bukti_file: null,
    bukti_nama: "",
  });
  const [overrideError, setOverrideError] = useState("");
  const [submitting, setSubmitting] = useState(false);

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

  const evaluationRows = useMemo(() => {
    const existingByPlacement = {};
    (state.penilaianAkhirs || []).forEach((n) => {
      existingByPlacement[Number(n.penempatan_id)] = n;
    });

    return (state.penempatans || [])
      .filter((p) => p.status === "Aktif" || p.status === "Selesai" || p.status === "Diputus")
      .map((p) => {
        const evalItem = existingByPlacement[Number(p.id)] || {
          id: `virtual-${p.id}`,
          penempatan_id: p.id,
          siswa_id: p.siswa_id,
          nilai_technical: null,
          nilai_attitude: null,
          nilai_academic: null,
          nilai_report: null,
          nilai_mentor: null,
          nilai_guru: null,
          nilai_akhir: null,
          status: "draft",
          catatan_mentor: null,
          catatan_guru: null,
          is_override_admin: false,
          bukti_override_nama: null,
          finalized_at: null,
        };
        const activeMentors = activeMentorsByCompany[Number(p.perusahaan_id)] || [];
        const mentorUnavailable = activeMentors.length === 0 || p.status === "Diputus";

        return {
          ...evalItem,
          penempatan: p,
          siswa: userMap[Number(p.siswa_id)] || null,
          guru: userMap[Number(p.guru_id)] || null,
          perusahaan: companyMap[Number(p.perusahaan_id)] || null,
          activeMentors,
          mentorUnavailable,
        };
      });
  }, [state.penempatans, state.penilaianAkhirs, userMap, companyMap, activeMentorsByCompany]);

  const attendanceMonitoringRows = useMemo(() => {
    const presets = [
      {
        hadir: 42,
        terlambat: 1,
        alpa: 0,
        jurnalDisetujui: 40,
        jurnalPending: 2,
        flagTerbaru: "Normal",
        keteranganFlag: "Dalam radius GPS kantor (18m)",
      },
      {
        hadir: 39,
        terlambat: 2,
        alpa: 0,
        jurnalDisetujui: 35,
        jurnalPending: 4,
        flagTerbaru: "Di Luar Radius",
        keteranganFlag: "Tugas luar on-site instalasi jaringan klien (menunggu validasi mentor)",
      },
      {
        hadir: 37,
        terlambat: 3,
        alpa: 1,
        jurnalDisetujui: 30,
        jurnalPending: 7,
        flagTerbaru: "Lupa Absen Pulang",
        keteranganFlag: "Auto-close sistem pukul 23:59; hadir pagi tetap sah",
      },
    ];

    return (state.penempatans || [])
      .filter((p) => p.status === "Aktif")
      .map((p, idx) => {
        const preset = presets[idx % presets.length];
        const totalHari = preset.hadir + preset.alpa;
        const persentase = totalHari > 0 ? Math.round((preset.hadir / totalHari) * 100) : 100;
        return {
          id: p.id,
          penempatan: p,
          siswa: userMap[Number(p.siswa_id)] || null,
          perusahaan: companyMap[Number(p.perusahaan_id)] || null,
          guru: userMap[Number(p.guru_id)] || null,
          ...preset,
          persentase,
        };
      });
  }, [state.penempatans, userMap, companyMap]);

  const stats = useMemo(() => {
    const belumFinal = evaluationRows.filter((r) => r.nilai_akhir === null).length;
    const daruratReady = evaluationRows.filter(
      (r) => r.nilai_akhir === null && r.mentorUnavailable
    ).length;
    const avgHadir =
      attendanceMonitoringRows.length > 0
        ? (
            attendanceMonitoringRows.reduce((acc, r) => acc + r.persentase, 0) /
            attendanceMonitoringRows.length
          ).toFixed(1)
        : "100.0";

    return {
      belumFinal,
      daruratReady,
      avgHadir,
      totalAudit: (state.auditLogs || []).length,
    };
  }, [evaluationRows, attendanceMonitoringRows, state.auditLogs]);

  const filteredEvaluations = useMemo(() => {
    const q = search.trim().toLowerCase();
    return evaluationRows.filter((row) => {
      if (
        companyFilter !== "all" &&
        Number(row.penempatan?.perusahaan_id) !== Number(companyFilter)
      ) {
        return false;
      }
      if (!q) return true;
      const haystack = [
        row.siswa?.name,
        row.siswa?.nisn,
        row.perusahaan?.nama,
        row.guru?.name,
        row.bukti_override_nama,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [evaluationRows, companyFilter, search]);

  const filteredAttendance = useMemo(() => {
    const q = search.trim().toLowerCase();
    return attendanceMonitoringRows.filter((row) => {
      if (
        companyFilter !== "all" &&
        Number(row.penempatan?.perusahaan_id) !== Number(companyFilter)
      ) {
        return false;
      }
      if (!q) return true;
      const haystack = [
        row.siswa?.name,
        row.siswa?.nisn,
        row.perusahaan?.nama,
        row.flagTerbaru,
        row.keteranganFlag,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [attendanceMonitoringRows, companyFilter, search]);

  const filteredAudits = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (state.auditLogs || []).filter((log) => {
      if (!q) return true;
      const haystack = [
        log.actor_name,
        log.action,
        log.target_label || log.target,
        log.summary || log.detail,
        log.created_at,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [state.auditLogs, search]);

  function openOverrideModal(row) {
    setOverrideError("");
    setOverrideForm({
      technical_score:
        row.nilai_technical !== null && row.nilai_technical !== undefined
          ? String(row.nilai_technical)
          : row.nilai_mentor !== null && row.nilai_mentor !== undefined
          ? String(row.nilai_mentor)
          : "",
      attitude_score:
        row.nilai_attitude !== null && row.nilai_attitude !== undefined
          ? String(row.nilai_attitude)
          : row.nilai_mentor !== null && row.nilai_mentor !== undefined
          ? String(row.nilai_mentor)
          : "",
      reason:
        row.catatan_mentor ||
        "Finalisasi darurat oleh Pokja PKL berdasarkan lembar penilaian resmi berstempel perusahaan karena mentor industri tidak aktif.",
      bukti_file: null,
      bukti_nama: row.bukti_override_nama || "",
    });
    setOverrideModal(row);
  }

  const previewNilaiAkhir = useMemo(() => {
    const tech = Number(overrideForm.technical_score);
    const att = Number(overrideForm.attitude_score);
    const guruScore = Number(overrideModal?.nilai_guru ?? 85);
    if (
      overrideForm.technical_score === "" ||
      overrideForm.attitude_score === "" ||
      Number.isNaN(tech) ||
      Number.isNaN(att)
    ) {
      return null;
    }
    const industryAvg = (tech + att) / 2;
    return Math.round(industryAvg * 0.6 + guruScore * 0.4);
  }, [overrideForm.technical_score, overrideForm.attitude_score, overrideModal]);

  async function handleSubmitOverride(e) {
    e.preventDefault();
    setOverrideError("");
    if (!overrideModal) return;

    const techScore = Number(overrideForm.technical_score);
    const attScore = Number(overrideForm.attitude_score);

    if (
      overrideForm.technical_score === "" ||
      Number.isNaN(techScore) ||
      techScore < 0 ||
      techScore > 100
    ) {
      setOverrideError("Nilai Teknis Industri wajib diisi antara 0 hingga 100.");
      return;
    }

    if (
      overrideForm.attitude_score === "" ||
      Number.isNaN(attScore) ||
      attScore < 0 ||
      attScore > 100
    ) {
      setOverrideError("Nilai Sikap Kerja Industri wajib diisi antara 0 hingga 100.");
      return;
    }

    if (overrideForm.reason.trim().length < 20) {
      setOverrideError("Alasan berita acara finalisasi darurat wajib diisi minimal 20 karakter.");
      return;
    }

    const fileName = overrideForm.bukti_file?.name || overrideForm.bukti_nama.trim();
    if (!fileName) {
      setOverrideError(
        "Wajib mengunggah bukti scan/PDF lembar penilaian resmi berstempel perusahaan."
      );
      return;
    }

    setSubmitting(true);
    try {
      const res = await adminApi.emergencyFinalizeAssessment(overrideModal.penempatan_id, {
        reason: overrideForm.reason.trim(),
        evidence: overrideForm.bukti_file,
        technical_score: techScore,
        technical_comment: "Diinput admin melalui finalisasi darurat",
        attitude_score: attScore,
        attitude_comment: "Diinput admin melalui finalisasi darurat",
      });

      if (res && !res.ok && (res.status === 422 || res.status === 409)) {
        setOverrideError(res.data?.message || "Gagal memproses finalisasi darurat.");
        return;
      }

      const nilaiGuru = Number(overrideModal.nilai_guru ?? 85);
      const industryAvg = Math.round((techScore + attScore) / 2);
      const nilaiAkhir = Math.round(industryAvg * 0.6 + nilaiGuru * 0.4);
      const stamp = nowStamp();
      const current = loadAdminState();

      const exists = (current.penilaianAkhirs || []).some(
        (n) => Number(n.penempatan_id) === Number(overrideModal.penempatan_id)
      );

      const updatedRecord = {
        id: typeof overrideModal.id === "number" ? overrideModal.id : Date.now(),
        penempatan_id: Number(overrideModal.penempatan_id),
        siswa_id: Number(overrideModal.siswa_id),
        nilai_technical: techScore,
        nilai_attitude: attScore,
        nilai_academic: overrideModal.nilai_academic ?? nilaiGuru,
        nilai_report: overrideModal.nilai_report ?? nilaiGuru,
        nilai_mentor: industryAvg,
        nilai_guru: nilaiGuru,
        nilai_akhir: nilaiAkhir,
        status: "finalized",
        catatan_mentor: overrideForm.reason.trim(),
        catatan_guru: overrideModal.catatan_guru || "Terverifikasi Guru Pembimbing.",
        is_override_admin: true,
        bukti_override_nama: fileName,
        finalized_at: stamp,
      };

      const nextPenilaians = exists
        ? (current.penilaianAkhirs || []).map((n) =>
            Number(n.penempatan_id) === Number(overrideModal.penempatan_id) ? updatedRecord : n
          )
        : [updatedRecord, ...(current.penilaianAkhirs || [])];

      const stillHasPendingInactiveMentor = (current.penempatans || []).some((p) => {
        if (p.status !== "Aktif" && p.status !== "Selesai") return false;
        const rec = nextPenilaians.find((n) => Number(n.penempatan_id) === Number(p.id));
        if (rec && rec.nilai_akhir !== null) return false;
        const activeMentors = (current.users || []).filter(
          (u) => u.role === "mentor" && u.is_active && Number(u.perusahaan_id) === Number(p.perusahaan_id)
        );
        return activeMentors.length === 0;
      });

      const nextWarnings = stillHasPendingInactiveMentor
        ? current.peringatanDini || []
        : (current.peringatanDini || []).filter((w) => w.id !== "warn-1");

      const siswaLabel = `${overrideModal.siswa?.name || "Siswa"} (NISN ${
        overrideModal.siswa?.nisn || "-"
      })`;
      const nextAudit = appendAuditLog(current, {
        actor_name: admin?.name || "Admin Pokja PKL",
        action: "assessment.emergency_finalized",
        target_label: siswaLabel,
        summary: `Finalisasi darurat nilai akhir (${nilaiAkhir}) berdasarkan bukti resmi "${fileName}".`,
      });

      saveAdminState({
        ...current,
        penilaianAkhirs: nextPenilaians,
        peringatanDini: nextWarnings,
        auditLogs: nextAudit,
      });
      setOverrideModal(null);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleReleaseAssessment(row) {
    if (typeof row.id === "number") {
      await adminApi.releaseAssessment(row.id);
    }
    const current = loadAdminState();
    const nextPenilaians = (current.penilaianAkhirs || []).map((n) =>
      Number(n.penempatan_id) === Number(row.penempatan_id)
        ? { ...n, status: "released", released_at: nowStamp() }
        : n
    );
    const nextAudit = appendAuditLog(current, {
      actor_name: admin?.name || "Admin Pokja PKL",
      action: "assessment.released",
      target_label: `${row.siswa?.name || "Siswa"}`,
      summary: `Merilis hasil penilaian akhir (${row.nilai_akhir}) ke akun siswa.`,
    });
    saveAdminState({
      ...current,
      penilaianAkhirs: nextPenilaians,
      auditLogs: nextAudit,
    });
  }

  return (
    <div className="space-y-6">
      <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xs">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-[11px] font-semibold text-indigo-700">
              <ShieldAlert className="h-3.5 w-3.5" />
              Monitoring Lintas DUDI • Hak Finalisasi Darurat Sekolah
            </div>
            <h1 className="mt-2.5 text-xl font-bold text-slate-900">
              Monitoring & Rekapitulasi PKL Global
            </h1>
            <p className="mt-1 text-xs text-slate-500">
              Pantau rekap kehadiran, flag lokasi GPS, status penilaian akhir, serta jalankan override darurat apabila mentor industri tidak aktif.
            </p>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3 border-t border-slate-100 pt-4 sm:grid-cols-4">
          <div className="rounded-2xl border border-slate-200/70 bg-slate-50/70 p-3.5">
            <p className="text-[11px] font-medium text-slate-500">Rata-rata Kehadiran</p>
            <p className="mt-1 text-lg font-bold text-emerald-700">{stats.avgHadir}%</p>
          </div>
          <div className="rounded-2xl border border-slate-200/70 bg-slate-50/70 p-3.5">
            <p className="text-[11px] font-medium text-slate-500">Nilai Belum Final</p>
            <p className="mt-1 text-lg font-bold text-amber-700">{stats.belumFinal} Siswa</p>
          </div>
          <div className="rounded-2xl border border-slate-200/70 bg-slate-50/70 p-3.5">
            <p className="text-[11px] font-medium text-slate-500">Perlu Override Darurat</p>
            <p className="mt-1 text-lg font-bold text-rose-700">{stats.daruratReady} Kasus</p>
          </div>
          <div className="rounded-2xl border border-slate-200/70 bg-slate-50/70 p-3.5">
            <p className="text-[11px] font-medium text-slate-500">Tercatat di Log Audit</p>
            <p className="mt-1 text-lg font-bold text-slate-900">{stats.totalAudit} Aktivitas</p>
          </div>
        </div>
      </div>

      <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xs">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap gap-1.5">
            {[
              {
                key: "penilaian",
                label: "Penilaian & Finalisasi Darurat",
                icon: Award,
              },
              {
                key: "absensi",
                label: "Pantauan Absensi & Flag GPS",
                icon: MapPin,
              },
              {
                key: "audit",
                label: `Log Audit Sistem (${stats.totalAudit})`,
                icon: History,
              },
            ].map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setActiveTab(tab.key)}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                    activeTab === tab.key
                      ? "bg-slate-900 text-white"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200/70"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="flex flex-col gap-2 sm:flex-row">
            {activeTab !== "audit" && (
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
            )}

            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari siswa, perusahaan, atau aktivitas..."
                className="w-full rounded-xl border border-slate-200 py-2 pr-3 pl-8 text-xs text-slate-700 placeholder:text-slate-400 focus:border-slate-400 focus:outline-none sm:w-64"
              />
            </div>
          </div>
        </div>

        {activeTab === "penilaian" && (
          <div className="mt-5 overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-[11px] font-semibold tracking-wide text-slate-500 uppercase">
                  <th className="py-3 pr-4">Siswa & Perusahaan</th>
                  <th className="px-3 py-3">Nilai Industri (60%)</th>
                  <th className="px-3 py-3">Nilai Guru (40%)</th>
                  <th className="px-3 py-3">Nilai Akhir & Status</th>
                  <th className="py-3 pl-3 text-right">Wewenang Sekolah</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredEvaluations.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-10 text-center text-xs text-slate-400">
                      Tidak ada data penilaian yang sesuai dengan filter saat ini.
                    </td>
                  </tr>
                ) : (
                  filteredEvaluations.map((row) => (
                    <tr key={row.id} className="hover:bg-slate-50/70">
                      <td className="py-3.5 pr-4">
                        <p className="font-semibold text-slate-900">
                          {row.siswa?.name || `Siswa #${row.siswa_id}`}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          NISN: {row.siswa?.nisn || "-"} • {row.perusahaan?.nama || "-"}
                        </p>
                        {row.mentorUnavailable && (
                          <span className="mt-1 inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-2 py-0.5 text-[10px] font-semibold text-rose-700">
                            <AlertTriangle className="h-3 w-3" />
                            Mentor Nonaktif / Penempatan Diputus
                          </span>
                        )}
                      </td>

                      <td className="px-3 py-3.5">
                        {row.nilai_mentor !== null && row.nilai_mentor !== undefined ? (
                          <div>
                            <span className="font-bold text-slate-900">{row.nilai_mentor}</span>
                            {row.nilai_technical !== null && row.nilai_attitude !== null && (
                              <p className="text-[11px] text-slate-400">
                                Teknis: {row.nilai_technical} • Sikap: {row.nilai_attitude}
                              </p>
                            )}
                          </div>
                        ) : (
                          <span className="rounded-lg bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-700">
                            Belum Diinput
                          </span>
                        )}
                      </td>

                      <td className="px-3 py-3.5">
                        {row.nilai_guru !== null && row.nilai_guru !== undefined ? (
                          <div>
                            <span className="font-bold text-slate-900">{row.nilai_guru}</span>
                            <p className="text-[11px] text-slate-400">{row.guru?.name || "-"}</p>
                          </div>
                        ) : (
                          <span className="text-slate-400">Belum Diinput</span>
                        )}
                      </td>

                      <td className="px-3 py-3.5">
                        {row.nilai_akhir !== null && row.nilai_akhir !== undefined ? (
                          <div className="space-y-1">
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-extrabold text-emerald-700">
                                {row.nilai_akhir}
                              </span>
                              {row.is_override_admin ? (
                                <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-800">
                                  <ShieldAlert className="h-3 w-3" />
                                  Override Pokja PKL
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                                  <CheckCircle2 className="h-3 w-3" />
                                  Final Normal
                                </span>
                              )}
                            </div>
                            {row.bukti_override_nama && (
                              <p className="flex items-center gap-1 text-[11px] text-slate-500">
                                <FileCheck className="h-3 w-3 text-emerald-600" />
                                Bukti: {row.bukti_override_nama}
                              </p>
                            )}
                            {row.status === "released" && (
                              <span className="inline-block rounded bg-sky-50 px-1.5 py-0.5 text-[10px] font-semibold text-sky-700">
                                Dirilis ke Siswa
                              </span>
                            )}
                          </div>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-600">
                            <Clock className="h-3 w-3" />
                            Menunggu Finalisasi
                          </span>
                        )}
                      </td>

                      <td className="py-3.5 pl-3 text-right">
                        {row.nilai_akhir === null ? (
                          <button
                            type="button"
                            onClick={() => openOverrideModal(row)}
                            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-[11px] font-semibold transition ${
                              row.mentorUnavailable
                                ? "bg-rose-600 text-white hover:bg-rose-700"
                                : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                            }`}
                          >
                            <Upload className="h-3.5 w-3.5" />
                            Finalisasi Darurat
                          </button>
                        ) : row.status !== "released" ? (
                          <button
                            type="button"
                            onClick={() => handleReleaseAssessment(row)}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-emerald-700"
                          >
                            <Send className="h-3.5 w-3.5" />
                            Rilis ke Siswa
                          </button>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-500">
                            Terkunci
                          </span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        {activeTab === "absensi" && (
          <div className="mt-5 overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-[11px] font-semibold tracking-wide text-slate-500 uppercase">
                  <th className="py-3 pr-4">Siswa & DUDI</th>
                  <th className="px-3 py-3">Rekap Kehadiran</th>
                  <th className="px-3 py-3">Progres Jurnal</th>
                  <th className="px-3 py-3">Status / Flag Terakhir</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredAttendance.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-10 text-center text-xs text-slate-400">
                      Tidak ada data pantauan kehadiran yang sesuai filter.
                    </td>
                  </tr>
                ) : (
                  filteredAttendance.map((row) => (
                    <tr key={row.id} className="hover:bg-slate-50/70">
                      <td className="py-3.5 pr-4">
                        <p className="font-semibold text-slate-900">
                          {row.siswa?.name || `Siswa #${row.penempatan?.siswa_id}`}
                        </p>
                        <p className="flex items-center gap-1 text-[11px] text-slate-500">
                          <Building2 className="h-3 w-3 text-sky-600" />
                          {row.perusahaan?.nama || "-"} ({row.perusahaan?.mode_kerja || "WFO"})
                        </p>
                      </td>

                      <td className="px-3 py-3.5">
                        <p className="font-bold text-slate-900">
                          {row.persentase}% Hadir{" "}
                          <span className="font-normal text-slate-500">
                            ({row.hadir} hari • {row.terlambat} telat • {row.alpa} alpa)
                          </span>
                        </p>
                      </td>

                      <td className="px-3 py-3.5">
                        <p className="font-semibold text-emerald-700">
                          {row.jurnalDisetujui} Disetujui
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {row.jurnalPending} menunggu verifikasi mentor
                        </p>
                      </td>

                      <td className="px-3 py-3.5">
                        <span
                          className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                            FLAG_META[row.flagTerbaru] || FLAG_META.Normal
                          }`}
                        >
                          {row.flagTerbaru}
                        </span>
                        <p className="mt-1 text-[11px] text-slate-500">{row.keteranganFlag}</p>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        {activeTab === "audit" && (
          <div className="mt-5 overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-[11px] font-semibold tracking-wide text-slate-500 uppercase">
                  <th className="py-3 pr-4">Waktu</th>
                  <th className="px-3 py-3">Aktor</th>
                  <th className="px-3 py-3">Aksi & Target</th>
                  <th className="py-3 pl-3">Ringkasan Perubahan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredAudits.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-10 text-center text-xs text-slate-400">
                      Belum ada log audit yang sesuai dengan kata kunci pencarian.
                    </td>
                  </tr>
                ) : (
                  filteredAudits.map((log) => (
                    <tr key={log.id} className="hover:bg-slate-50/70">
                      <td className="py-3 pr-4 font-mono text-[11px] text-slate-500">
                        {log.created_at}
                      </td>
                      <td className="px-3 py-3 font-semibold text-slate-800">
                        {log.actor_name}
                      </td>
                      <td className="px-3 py-3">
                        <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-[10px] font-semibold text-slate-700">
                          {log.action}
                        </span>
                        <p className="mt-1 font-medium text-slate-900">
                          {log.target_label || log.target}
                        </p>
                      </td>
                      <td className="py-3 pl-3 text-slate-600">
                        {log.summary || log.detail}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {overrideModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between border-b border-slate-100 pb-4">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Hak Finalisasi Darurat Sekolah (Override)
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Siswa: <strong>{overrideModal.siswa?.name}</strong> •{" "}
                  <strong>{overrideModal.perusahaan?.nama}</strong>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOverrideModal(null)}
                className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitOverride} className="mt-4 space-y-4 text-xs">
              {overrideError && (
                <div className="rounded-2xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 font-medium text-rose-700">
                  {overrideError}
                </div>
              )}

              <div className="rounded-2xl border border-amber-200 bg-amber-50/80 p-3 text-[11px] text-amber-900">
                <strong>Aturan Wewenang Penilaian:</strong> Admin hanya dapat menginput komponen nilai industri (<strong>Teknis</strong> & <strong>Sikap</strong>) berdasarkan lembar nilai fisik/PDF perusahaan. Komponen <strong>Akademik & Laporan Guru</strong> terkunci sesuai input guru pembimbing.
              </div>

              <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2.5">
                <div className="flex items-center gap-2 text-slate-700">
                  <Lock className="h-3.5 w-3.5 text-slate-500" />
                  <span>Nilai Akademik & Laporan Guru ({overrideModal.guru?.name || "Guru"}):</span>
                </div>
                <span className="font-bold text-slate-900">
                  {overrideModal.nilai_guru !== null && overrideModal.nilai_guru !== undefined
                    ? `${overrideModal.nilai_guru} / 100`
                    : "Belum diinput guru"}
                </span>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">
                    Nilai Teknis Industri (0–100) *
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={overrideForm.technical_score}
                    onChange={(e) =>
                      setOverrideForm({ ...overrideForm, technical_score: e.target.value })
                    }
                    placeholder="Contoh: 88"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-slate-800"
                    required
                  />
                </div>

                <div>
                  <label className="mb-1 block font-semibold text-slate-700">
                    Nilai Sikap Kerja Industri (0–100) *
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={overrideForm.attitude_score}
                    onChange={(e) =>
                      setOverrideForm({ ...overrideForm, attitude_score: e.target.value })
                    }
                    placeholder="Contoh: 90"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-slate-800"
                    required
                  />
                </div>
              </div>

              {previewNilaiAkhir !== null && (
                <div className="flex items-center justify-between rounded-2xl border border-emerald-200 bg-emerald-50/70 px-4 py-2.5">
                  <span className="font-semibold text-emerald-900">
                    Estimasi Nilai Akhir Gabungan:
                  </span>
                  <span className="text-base font-extrabold text-emerald-700">
                    {previewNilaiAkhir} / 100
                  </span>
                </div>
              )}

              <div>
                <label className="mb-1 block font-semibold text-slate-700">
                  Unggah Bukti Lembar Penilaian Fisik / PDF Resmi *
                </label>
                <input
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png"
                  onChange={(e) => {
                    const file = e.target.files?.[0] || null;
                    setOverrideForm({
                      ...overrideForm,
                      bukti_file: file,
                      bukti_nama: file ? file.name : overrideForm.bukti_nama,
                    });
                  }}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-slate-700 file:mr-3 file:rounded-lg file:border-0 file:bg-slate-900 file:px-3 file:py-1 file:text-[11px] file:font-semibold file:text-white"
                  required
                />
                {overrideForm.bukti_nama && (
                  <p className="mt-1 flex items-center gap-1 text-[11px] font-medium text-emerald-700">
                    <FileText className="h-3.5 w-3.5" />
                    Dokumen terlampir: {overrideForm.bukti_nama}
                  </p>
                )}
              </div>

              <div>
                <label className="mb-1 block font-semibold text-slate-700">
                  Berita Acara / Alasan Finalisasi Darurat (Min. 20 karakter) *
                </label>
                <textarea
                  rows={3}
                  value={overrideForm.reason}
                  onChange={(e) =>
                    setOverrideForm({ ...overrideForm, reason: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-slate-800"
                  required
                />
              </div>

              <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => setOverrideModal(null)}
                  className="rounded-xl border border-slate-200 bg-white px-4 py-2 font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-xl bg-rose-600 px-4 py-2 font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
                >
                  {submitting ? "Memproses..." : "Sahkan Nilai Akhir Darurat"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
