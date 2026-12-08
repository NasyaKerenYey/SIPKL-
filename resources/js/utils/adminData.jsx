import { api } from "./api";

const SESSION_CACHE_KEY = "sipkl_admin_snapshot_v1";
const EVENT_NAME = "admin-data-changed";

const DAY_INDEX_TO_NAME = [
  "Minggu",
  "Senin",
  "Selasa",
  "Rabu",
  "Kamis",
  "Jumat",
  "Sabtu",
];

export const DAY_NAME_TO_INDEX = {
  Minggu: 0,
  Senin: 1,
  Selasa: 2,
  Rabu: 3,
  Kamis: 4,
  Jumat: 5,
  Sabtu: 6,
};

const EMPTY_STATE = {
  loaded: false,
  tahunAjaranAktif: "2026/2027",
  activePeriodId: null,
  periods: [],
  users: [],
  perusahaans: [],
  hariLiburs: [],
  penempatans: [],
  penilaianAkhirs: [],
  peringatanDini: [],
  auditLogs: [],
};

function loadInitialState() {
  try {
    const raw = sessionStorage.getItem(SESSION_CACHE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object" && parsed.loaded) {
        return { ...EMPTY_STATE, ...parsed };
      }
    }
  } catch {
    // ignore storage errors
  }
  return { ...EMPTY_STATE };
}

let memoryState = loadInitialState();
let inflightSyncPromise = null;
let lastSyncedAt = 0;
const SYNC_TTL_MS = 30000;

function normalizeUserRecord(u) {
  if (!u || typeof u !== "object") return u;
  const p = u.profile || {};
  return {
    ...u,
    nisn: u.nisn ?? p.nisn ?? p.nis ?? "",
    kelas: u.kelas ?? p.kelas ?? "",
    jurusan: u.jurusan ?? p.jurusan ?? "",
    nip: u.nip ?? p.nip ?? "",
    nuptk: u.nuptk ?? p.nuptk ?? "",
    bidang_keahlian: u.bidang_keahlian ?? p.bidang_keahlian ?? "",
    perusahaan_id: u.perusahaan_id ?? p.perusahaan_id ?? null,
    nomor_surat_balasan:
      u.nomor_surat_balasan ?? p.nomor_surat_balasan ?? u.surat_balasan_ref ?? "",
    jabatan: u.jabatan ?? p.jabatan ?? "",
    no_telp: u.no_telp ?? p.no_telp ?? "",
    alamat: u.alamat ?? p.alamat ?? "",
    avatar: u.avatar_url ?? u.avatar ?? p.avatar_url ?? p.avatar ?? "",
    foto: u.foto ?? p.foto ?? "",
    is_activated: u.is_activated !== undefined ? Boolean(u.is_activated) : true,
    activated_at: u.activated_at ?? null,
    activation_expires_at: u.activation_expires_at ?? null,
  };
}

function normalizePlacementRecord(p) {
  if (!p || typeof p !== "object") return p;
  const statusMap = {
    active: "Aktif",
    moved: "Pindah",
    terminated: "Diputus",
    completed: "Selesai",
  };
  return {
    ...p,
    siswa_id: p.siswa?.user_id ?? p.siswa_id,
    guru_id: p.teacher?.user_id ?? p.guru_id,
    mentor_id: p.mentor?.user_id ?? p.mentor_id,
    tanggal_mulai: p.tanggal_mulai ?? p.start_date,
    tanggal_selesai: p.tanggal_selesai ?? p.end_date ?? null,
    status: statusMap[p.status] || p.status || "Aktif",
    alasan_perubahan: p.alasan_perubahan ?? p.reason ?? null,
    tahun_ajaran: p.tahun_ajaran ?? p.pkl_period?.name ?? "2026/2027",
  };
}

function normalizeAssessmentRecord(a) {
  if (!a || typeof a !== "object") return a;
  const scores = Array.isArray(a.scores) ? a.scores : [];
  const tpKeys = ["tp1", "tp2", "tp3", "tp4"];
  const tpIduka = {};
  const tpGuru = {};
  for (const k of tpKeys) {
    const mRow = scores.find(
      (s) => s.category === k && ["mentor", "admin"].includes(s.evaluator_role || s.evaluator?.role || "mentor")
    );
    const gRow = scores.find(
      (s) => s.category === k && (s.evaluator_role || s.evaluator?.role) === "guru"
    );
    tpIduka[k] = mRow ? Number(mRow.score) : null;
    tpGuru[k] = gRow ? Number(gRow.score) : null;
  }

  const finalizations = Array.isArray(a.finalizations) ? a.finalizations : [];
  const emergencyEntry = finalizations.find((f) => f.source === "emergency");
  const latestFinalization = finalizations[finalizations.length - 1] || null;

  const nilaiMentor =
    a.rata_iduka !== null && a.rata_iduka !== undefined ? Number(a.rata_iduka) : null;
  const nilaiGuru =
    a.rata_guru !== null && a.rata_guru !== undefined ? Number(a.rata_guru) : null;
  const nilaiAkhir =
    a.nilai_rata_rata !== null && a.nilai_rata_rata !== undefined
      ? Number(a.nilai_rata_rata)
      : a.calculated_total !== null && a.calculated_total !== undefined
      ? Number(a.calculated_total)
      : null;

  return {
    ...a,
    penempatan_id: a.placement_id ?? a.penempatan_id,
    siswa_id: a.placement?.siswa?.user_id ?? a.siswa_id ?? null,
    tp_iduka: tpIduka,
    tp_guru: tpGuru,
    rekap_tp: Array.isArray(a.rekap_tp) ? a.rekap_tp : [],
    nilai_technical: tpIduka.tp3 ?? null,
    nilai_attitude: tpIduka.tp1 ?? null,
    nilai_mentor: nilaiMentor,
    nilai_guru: nilaiGuru,
    nilai_akhir: nilaiAkhir,
    catatan_mentor: emergencyEntry?.reason || null,
    is_override_admin: Boolean(emergencyEntry),
    bukti_override_nama: emergencyEntry ? "Dokumen Bukti Terverifikasi" : null,
    finalized_at: a.finalized_at ?? latestFinalization?.created_at ?? null,
  };
}

function normalizeCompanyWithSchedules(company, schedules = []) {
  const modeLabelMap = { wfo: "WFO", wfh: "WFH", hybrid: "Hybrid" };
  const activeSchedule = Array.isArray(schedules) && schedules.length > 0 ? schedules[0] : null;
  const days = Array.isArray(activeSchedule?.days) ? activeSchedule.days : [];
  const workdays = days.filter((d) => d.is_workday);
  const firstWorkday = workdays[0] || days[0] || null;

  const hariKerja =
    workdays.length > 0
      ? workdays
          .sort((a, b) => Number(a.day_of_week) - Number(b.day_of_week))
          .map((d) => DAY_INDEX_TO_NAME[Number(d.day_of_week)])
          .filter(Boolean)
      : ["Senin", "Selasa", "Rabu", "Kamis", "Jumat"];

  return {
    ...company,
    schedule_id: activeSchedule?.id ?? null,
    mode_kerja:
      modeLabelMap[String(activeSchedule?.mode || "").toLowerCase()] ||
      company.mode_kerja ||
      "WFO",
    jam_masuk: firstWorkday?.start_time ? String(firstWorkday.start_time).slice(0, 5) : "08:00",
    jam_pulang: firstWorkday?.end_time ? String(firstWorkday.end_time).slice(0, 5) : "17:00",
    toleransi_telat: Number(activeSchedule?.grace_minutes ?? 15),
    hari_kerja: hariKerja,
    is_active: Boolean(company.is_active),
  };
}

function buildSystemWarnings(state) {
  const warnings = [];
  const pendingNoMentor = (state.penempatans || []).filter((p) => {
    if (p.status !== "Aktif" && p.status !== "Selesai" && p.status !== "Diputus") return false;
    const evalRec = (state.penilaianAkhirs || []).find(
      (n) => Number(n.penempatan_id) === Number(p.id)
    );
    if (evalRec && evalRec.nilai_akhir !== null) return false;
    const activeMentors = (state.users || []).filter(
      (u) =>
        u.role === "mentor" &&
        u.is_active &&
        Number(u.perusahaan_id) === Number(p.perusahaan_id)
    );
    return activeMentors.length === 0 || p.status === "Diputus";
  });

  if (pendingNoMentor.length > 0) {
    warnings.push({
      id: "warn-mentor",
      tingkat: "tinggi",
      judul: `${pendingNoMentor.length} Siswa Membutuhkan Finalisasi Darurat Nilai`,
      deskripsi:
        "Mentor industri tidak aktif atau penempatan berstatus diputus sehingga nilai akhir perlu disahkan admin berdasarkan lembar nilai perusahaan.",
      tautan: "/admin/monitoring",
      labelAksi: "Tinjau Finalisasi Darurat",
    });
  }

  const tempPwdUsers = (state.users || []).filter(
    (u) => u.role !== "admin" && u.must_change_password && u.is_active
  );
  if (tempPwdUsers.length > 0) {
    warnings.push({
      id: "warn-pwd",
      tingkat: "sedang",
      judul: `${tempPwdUsers.length} Akun Masih Menggunakan Kata Sandi Sementara`,
      deskripsi: `${tempPwdUsers
        .slice(0, 2)
        .map((u) => u.name)
        .join(", ")} belum mengganti kata sandi awal.`,
      tautan: "/admin/akun",
      labelAksi: "Cek Status Akun",
    });
  }

  return warnings;
}

export function loadAdminState() {
  return memoryState;
}

export function saveAdminState(nextState) {
  memoryState = {
    ...memoryState,
    ...nextState,
  };
  try {
    if (memoryState.loaded) {
      sessionStorage.setItem(SESSION_CACHE_KEY, JSON.stringify(memoryState));
    }
  } catch {
    // ignore storage quota errors
  }
  window.dispatchEvent(new Event(EVENT_NAME));
}

export function appendAuditLog(state) {
  return state.auditLogs || [];
}

export function onAdminDataChange(fn) {
  window.addEventListener(EVENT_NAME, fn);
  return () => window.removeEventListener(EVENT_NAME, fn);
}

export function getAdminSummary() {
  const s = loadAdminState();
  const penempatanAktif = s.penempatans.filter((p) => p.status === "Aktif");
  const penempatanHistori = s.penempatans.filter(
    (p) => p.status === "Pindah" || p.status === "Diputus"
  );
  const dudiAktif = s.perusahaans.filter((d) => d.is_active);
  const guruAktif = s.users.filter((u) => u.role === "guru" && u.is_active);
  const mentorAktif = s.users.filter((u) => u.role === "mentor" && u.is_active);
  const nilaiBelumFinal = penempatanAktif.filter((p) => {
    const rec = s.penilaianAkhirs.find((n) => Number(n.penempatan_id) === Number(p.id));
    return !rec || rec.nilai_akhir === null;
  });

  return {
    loaded: s.loaded,
    tahunAjaranAktif: s.tahunAjaranAktif,
    totalSiswaAktif: penempatanAktif.length,
    totalMutasiHistoris: penempatanHistori.length,
    totalDudiAktif: dudiAktif.length,
    totalGuruAktif: guruAktif.length,
    totalMentorAktif: mentorAktif.length,
    totalNilaiBelumFinal: nilaiBelumFinal.length,
    peringatanDini: s.peringatanDini,
    auditLogs: s.auditLogs.slice(0, 5),
    penempatanTerbaru: s.penempatans.map((p) => ({
      ...p,
      siswa: s.users.find((u) => Number(u.id) === Number(p.siswa_id)),
      perusahaan: s.perusahaans.find((d) => Number(d.id) === Number(p.perusahaan_id)),
      guru: s.users.find((u) => Number(u.id) === Number(p.guru_id)),
    })),
  };
}

function unwrapList(res) {
  if (!res?.ok) return [];
  if (Array.isArray(res.data)) return res.data;
  if (Array.isArray(res.data?.data)) return res.data.data;
  return [];
}

export const adminApi = {
  async fetchAll() {
    const [usersRes, companiesRes, placementsRes, assessmentsRes, auditRes, periodsRes] =
      await Promise.all([
        api("/api/admin/users"),
        api("/api/admin/perusahaans"),
        api("/api/admin/placements"),
        api("/api/admin/assessments"),
        api("/api/admin/audit-logs"),
        api("/api/admin/periods"),
      ]);

    const rawCompanies = unwrapList(companiesRes);
    const schedulePairs = await Promise.all(
      rawCompanies.map(async (comp) => {
        if (Array.isArray(comp.schedules)) {
          return [comp.id, comp.schedules];
        }
        const schRes = await api(`/api/admin/companies/${comp.id}/schedules`);
        return [comp.id, unwrapList(schRes)];
      })
    );
    const schedulesByCompany = Object.fromEntries(schedulePairs);

    const normalizedCompanies = rawCompanies.map((comp) =>
      normalizeCompanyWithSchedules(comp, schedulesByCompany[comp.id] || [])
    );

    const holidays = [];
    rawCompanies.forEach((comp) => {
      const compSchedules = schedulesByCompany[comp.id] || [];
      compSchedules.forEach((sch) => {
        (sch.holidays || []).forEach((h) => {
          holidays.push({
            id: h.id,
            perusahaan_id: comp.id,
            schedule_id: sch.id,
            tanggal: h.date ?? h.tanggal,
            keterangan: h.label ?? h.keterangan,
          });
        });
      });
    });
    holidays.sort((a, b) => String(a.tanggal).localeCompare(String(b.tanggal)));

    const periods = unwrapList(periodsRes);
    const activePeriod = periods.find((p) => p.status === "active") || periods[0] || null;

    return {
      ok:
        usersRes.ok ||
        companiesRes.ok ||
        placementsRes.ok ||
        assessmentsRes.ok ||
        auditRes.ok,
      users: unwrapList(usersRes).map(normalizeUserRecord),
      perusahaans: normalizedCompanies,
      hariLiburs: holidays,
      penempatans: unwrapList(placementsRes).map(normalizePlacementRecord),
      penilaianAkhirs: unwrapList(assessmentsRes).map(normalizeAssessmentRecord),
      auditLogs: unwrapList(auditRes),
      periods,
      activePeriodId: activePeriod?.id ?? null,
      tahunAjaranAktif: activePeriod?.name ?? "2026/2027",
    };
  },

  importSiswaCsv(file) {
    const formData = new FormData();
    formData.append("file", file);
    return api("/api/admin/siswa/import-csv", { method: "POST", body: formData });
  },

  createUser(payload) {
    return api("/api/admin/users", { method: "POST", body: payload });
  },

  updateUser(id, payload) {
    return api(`/api/admin/users/${id}`, { method: "PUT", body: payload });
  },

  resetUserPassword(id) {
    return api(`/api/admin/users/${id}/reset-password`, { method: "POST" });
  },

  toggleUserStatus(id) {
    return api(`/api/admin/users/${id}/status`, { method: "PATCH" });
  },

  uploadUserAvatar(id, file) {
    const formData = new FormData();
    formData.append("avatar", file);
    return api(`/api/admin/users/${id}/avatar`, { method: "POST", body: formData });
  },

  createPerusahaan(payload) {
    return api("/api/admin/perusahaans", { method: "POST", body: payload });
  },

  updatePerusahaan(id, payload) {
    return api(`/api/admin/perusahaans/${id}`, { method: "PUT", body: payload });
  },

  saveCompanySchedule(companyId, payload) {
    return api(`/api/admin/companies/${companyId}/schedules`, {
      method: "POST",
      body: payload,
    });
  },

  updateCompanySchedule(companyId, scheduleId, payload) {
    return api(`/api/admin/companies/${companyId}/schedules/${scheduleId}`, {
      method: "PUT",
      body: payload,
    });
  },

  createCompanyHoliday(companyId, payload) {
    return api(`/api/admin/companies/${companyId}/holidays`, {
      method: "POST",
      body: payload,
    });
  },

  deleteCompanyHoliday(companyId, holidayId) {
    return api(`/api/admin/companies/${companyId}/holidays/${holidayId}`, {
      method: "DELETE",
    });
  },

  createPlacement(payload) {
    return api("/api/admin/placements", { method: "POST", body: payload });
  },

  changePlacementTeacher(placementId, payload) {
    return api(`/api/admin/placements/${placementId}/teacher`, {
      method: "PATCH",
      body: payload,
    });
  },

  changePlacementMentor(placementId, payload) {
    return api(`/api/admin/placements/${placementId}/mentor`, {
      method: "PATCH",
      body: payload,
    });
  },

  transferPlacement(placementId, payload) {
    return api(`/api/admin/placements/${placementId}/transfer`, {
      method: "POST",
      body: payload,
    });
  },

  terminatePlacement(placementId, payload) {
    return api(`/api/admin/placements/${placementId}/terminate`, {
      method: "POST",
      body: payload,
    });
  },

  completePlacement(placementId, payload) {
    return api(`/api/admin/placements/${placementId}/complete`, {
      method: "POST",
      body: payload,
    });
  },

  emergencyFinalizeAssessment(placementId, payload) {
    const formData = new FormData();
    formData.append("reason", payload.reason);
    if (payload.evidence) formData.append("evidence", payload.evidence);
    for (const k of ["tp1", "tp2", "tp3", "tp4"]) {
      const val = payload[k];
      if (val !== "" && val !== null && val !== undefined) {
        formData.append(`scores[${k}][score]`, String(val));
        formData.append(`scores[${k}][comment]`, "Diinput admin melalui finalisasi darurat");
      }
    }
    return api(`/api/admin/assessments/${placementId}/emergency-finalize`, {
      method: "POST",
      body: formData,
    });
  },

  resendUserActivation(userId) {
    return api(`/api/admin/users/${userId}/resend-activation`, { method: "POST" });
  },

  createPeriod(payload) {
    return api("/api/admin/periods", { method: "POST", body: payload });
  },

  closeAndDeactivatePeriod(periodId) {
    return api(`/api/admin/periods/${periodId}/close-and-deactivate`, { method: "POST" });
  },

  async exportPeriodCsv(periodId, periodName = "periode") {
    const token = localStorage.getItem("sipkl_token") || sessionStorage.getItem("sipkl_token") || "";
    const base = import.meta.env.VITE_API_URL || "";
    const res = await fetch(`${base}/api/admin/periods/${periodId}/export-csv`, {
      headers: {
        Accept: "text/csv",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    });
    if (!res.ok) return { ok: false, status: res.status };
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `arsip_pkl_${String(periodName).replace(/[^a-zA-Z0-9_-]+/g, "_").toLowerCase()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    return { ok: true };
  },
  releaseAssessment(assessmentId) {
    return api(`/api/admin/assessments/${assessmentId}/release`, { method: "POST" });
  },
};

for (const [key, fn] of Object.entries(adminApi)) {
  if (typeof fn === "function" && key !== "fetchAll" && key !== "exportPeriodCsv") {
    adminApi[key] = (...args) => {
      lastSyncedAt = 0;
      return fn(...args);
    };
  }
}

export async function syncAdminFromApi({ force = false } = {}) {
  if (!force && memoryState.loaded && Date.now() - lastSyncedAt < SYNC_TTL_MS) {
    return memoryState;
  }
  if (inflightSyncPromise) {
    return inflightSyncPromise;
  }

  inflightSyncPromise = (async () => {
    try {
      localStorage.removeItem("sipkl_admin_state_v1");
      localStorage.removeItem("sipkl_admin_state_v2");
    } catch {
      // ignore storage errors
    }

    const remote = await adminApi.fetchAll();
    if (!remote.ok) return memoryState;

    const next = {
      ...memoryState,
      loaded: true,
      users: remote.users,
      perusahaans: remote.perusahaans,
      hariLiburs: remote.hariLiburs,
      penempatans: remote.penempatans,
      penilaianAkhirs: remote.penilaianAkhirs,
      auditLogs: remote.auditLogs,
      periods: remote.periods,
      activePeriodId: remote.activePeriodId,
      tahunAjaranAktif: remote.tahunAjaranAktif,
    };
    next.peringatanDini = buildSystemWarnings(next);
    lastSyncedAt = Date.now();
    saveAdminState(next);
    return next;
  })().finally(() => {
    inflightSyncPromise = null;
  });

  return inflightSyncPromise;
}
