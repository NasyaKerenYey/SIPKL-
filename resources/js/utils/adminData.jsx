import { api } from "./api";

const STORAGE_KEY = "sipkl_admin_state_v1";
const EVENT_NAME = "admin-data-changed";

const INITIAL_STATE = {
  tahunAjaranAktif: "2026/2027",
  users: [
    {
      id: 1,
      name: "Admin Pokja PKL",
      email: "admin@sipkl.sch.id",
      role: "admin",
      is_active: true,
      must_change_password: false,
      jabatan: "Ketua Pokja PKL",
      no_telp: "081275001100",
    },
    {
      id: 2,
      name: "Budi Santoso, S.Kom",
      email: "budi.guru@sipkl.sch.id",
      role: "guru",
      is_active: true,
      must_change_password: false,
      nip: "198704122015031002",
      nuptk: "4744765666130102",
      bidang_keahlian: "Rekayasa Perangkat Lunak (PPLG)",
      no_telp: "081365002211",
    },
    {
      id: 3,
      name: "Rina Marlina, M.Pd",
      email: "rina.guru@sipkl.sch.id",
      role: "guru",
      is_active: true,
      must_change_password: true,
      nip: "199008212018022004",
      nuptk: "5153768669230113",
      bidang_keahlian: "Pengembangan Gim & Web",
      no_telp: "081266113322",
    },
    {
      id: 4,
      name: "Andi Pratama",
      email: "andi.mentor@netviro.id",
      role: "mentor",
      is_active: true,
      must_change_password: false,
      perusahaan_id: 1,
      jabatan: "Lead Frontend Engineer",
      no_telp: "082170004455",
      nomor_surat_balasan: "SB/NVR/2026/014",
    },
    {
      id: 5,
      name: "Dedi Kurniawan",
      email: "dedi.mentor@netviro.id",
      role: "mentor",
      is_active: true,
      must_change_password: false,
      perusahaan_id: 1,
      jabatan: "Backend & DevOps Mentor",
      no_telp: "082170004499",
      nomor_surat_balasan: "SB/NVR/2026/014",
    },
    {
      id: 6,
      name: "Siti Rahmawati",
      email: "siti.mentor@riautech.co.id",
      role: "mentor",
      is_active: false,
      must_change_password: false,
      perusahaan_id: 2,
      jabatan: "IT Supervisor",
      no_telp: "085271008899",
      nomor_surat_balasan: "SB/RT/2026/009",
    },
    {
      id: 7,
      name: "Nasya Putri",
      email: "nasya.siswa@sipkl.sch.id",
      role: "siswa",
      is_active: true,
      must_change_password: false,
      nisn: "0082301045",
      kelas: "XI PPLG 1",
      jurusan: "PPLG",
      no_telp: "082284001201",
    },
    {
      id: 8,
      name: "Rizky Ramadhan",
      email: "rizky.siswa@sipkl.sch.id",
      role: "siswa",
      is_active: true,
      must_change_password: true,
      nisn: "0082301046",
      kelas: "XI PPLG 1",
      jurusan: "PPLG",
      no_telp: "082284001202",
    },
    {
      id: 9,
      name: "Fajar Nugroho",
      email: "fajar.siswa@sipkl.sch.id",
      role: "siswa",
      is_active: true,
      must_change_password: false,
      nisn: "0082301047",
      kelas: "XI PPLG 2",
      jurusan: "PPLG",
      no_telp: "082284001203",
    },
  ],
  perusahaans: [
    {
      id: 1,
      nama: "PT Netviro Digital Nusantara",
      bidang_usaha: "Software House & IT Consultant",
      alamat: "Jl. Jend. Sudirman No. 188, Pekanbaru",
      no_telp: "0761-889900",
      email: "hr@netviro.id",
      latitude: 0.507068,
      longitude: 101.447779,
      radius_absensi: 100,
      jam_masuk: "08:00",
      jam_pulang: "17:00",
      toleransi_telat: 15,
      hari_kerja: ["Senin", "Selasa", "Rabu", "Kamis", "Jumat"],
      mode_kerja: "Hybrid",
      is_active: true,
    },
    {
      id: 2,
      nama: "CV Riau Tech Solusindo",
      bidang_usaha: "Infrastruktur Jaringan & Sistem Informasi",
      alamat: "Jl. HR. Soebrantas Km. 10, Panam, Pekanbaru",
      no_telp: "0761-771122",
      email: "info@riautech.co.id",
      latitude: 0.464821,
      longitude: 101.385412,
      radius_absensi: 150,
      jam_masuk: "08:30",
      jam_pulang: "16:30",
      toleransi_telat: 10,
      hari_kerja: ["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"],
      mode_kerja: "WFO",
      is_active: true,
    },
  ],
  penempatans: [
    {
      id: 101,
      siswa_id: 7,
      perusahaan_id: 1,
      guru_id: 2,
      tahun_ajaran: "2026/2027",
      tanggal_mulai: "2026-07-01",
      tanggal_selesai: null,
      status: "Aktif",
      alasan_perubahan: null,
    },
    {
      id: 102,
      siswa_id: 8,
      perusahaan_id: 2,
      guru_id: 2,
      tahun_ajaran: "2026/2027",
      tanggal_mulai: "2026-07-01",
      tanggal_selesai: "2026-08-15",
      status: "Pindah",
      alasan_perubahan: "Penyesuaian divisi pengembangan aplikasi web atas persetujuan sekolah & DUDI.",
    },
    {
      id: 103,
      siswa_id: 8,
      perusahaan_id: 1,
      guru_id: 2,
      tahun_ajaran: "2026/2027",
      tanggal_mulai: "2026-08-16",
      tanggal_selesai: null,
      status: "Aktif",
      alasan_perubahan: null,
    },
    {
      id: 104,
      siswa_id: 9,
      perusahaan_id: 2,
      guru_id: 3,
      tahun_ajaran: "2026/2027",
      tanggal_mulai: "2026-07-01",
      tanggal_selesai: null,
      status: "Aktif",
      alasan_perubahan: null,
    },
  ],
  hariLiburs: [
    {
      id: 1,
      perusahaan_id: null,
      tanggal: "2026-08-17",
      keterangan: "Hari Kemerdekaan RI",
    },
  ],
  penilaianAkhirs: [
    {
      id: 1,
      penempatan_id: 101,
      siswa_id: 7,
      nilai_technical: 92,
      nilai_attitude: 90,
      nilai_academic: 88,
      nilai_report: 90,
      nilai_mentor: 91,
      nilai_guru: 89,
      nilai_akhir: 90,
      status: "finalized",
      catatan_mentor: "Sangat baik dalam slicing UI React dan kolaborasi tim.",
      catatan_guru: "Laporan lengkap dan sesuai kompetensi PPLG.",
      is_override_admin: false,
      bukti_override_nama: null,
      finalized_at: "2026-11-20 10:15",
    },
    {
      id: 2,
      penempatan_id: 104,
      siswa_id: 9,
      nilai_technical: null,
      nilai_attitude: null,
      nilai_academic: 87,
      nilai_report: 85,
      nilai_mentor: null,
      nilai_guru: 86,
      nilai_akhir: null,
      status: "scoring",
      catatan_mentor: null,
      catatan_guru: "Nilai akademik & laporan sudah diinput guru pembimbing.",
      is_override_admin: false,
      bukti_override_nama: null,
      finalized_at: null,
    },
  ],
  peringatanDini: [
    {
      id: "warn-1",
      tingkat: "tinggi",
      judul: "Mentor Industri Tidak Aktif Menjelang Penilaian",
      deskripsi: "Fajar Nugroho (CV Riau Tech Solusindo) belum memiliki nilai industri karena akun mentor nonaktif.",
      tautan: "/admin/monitoring",
      labelAksi: "Tinjau Finalisasi Darurat",
    },
    {
      id: "warn-2",
      tingkat: "sedang",
      judul: "2 Akun Masih Menggunakan Password Sementara",
      deskripsi: "Rina Marlina, M.Pd (Guru) dan Rizky Ramadhan (Siswa) belum mengganti password awal.",
      tautan: "/admin/akun",
      labelAksi: "Cek Status Akun",
    },
  ],
  auditLogs: [
    {
      id: 1,
      actor_name: "Admin Pokja PKL",
      action: "placement.transferred",
      target_label: "Rizky Ramadhan (NISN 0082301046)",
      summary: "Status penempatan lama diubah ke Pindah; baris penempatan baru Aktif dibuat di PT Netviro Digital Nusantara.",
      created_at: "2026-08-16 09:10",
    },
    {
      id: 2,
      actor_name: "Admin Pokja PKL",
      action: "user.created",
      target_label: "Andi Pratama (Mentor Industri)",
      summary: "Akun mentor dibuat berdasarkan surat balasan resmi SB/NVR/2026/014.",
      created_at: "2026-06-28 14:22",
    },
  ],
};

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
    nomor_surat_balasan: u.nomor_surat_balasan ?? p.nomor_surat_balasan ?? u.surat_balasan_ref ?? "",
    jabatan: u.jabatan ?? p.jabatan ?? "",
    no_telp: u.no_telp ?? p.no_telp ?? "",
    alamat: u.alamat ?? p.alamat ?? "",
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
    tanggal_mulai: p.tanggal_mulai ?? p.start_date,
    tanggal_selesai: p.tanggal_selesai ?? p.end_date ?? null,
    status: statusMap[p.status] || p.status || "Aktif",
    alasan_perubahan: p.alasan_perubahan ?? p.reason ?? null,
    tahun_ajaran: p.tahun_ajaran ?? p.pkl_period?.name ?? "2026/2027",
  };
}

export function loadAdminState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(INITIAL_STATE));
      return INITIAL_STATE;
    }
    const parsed = JSON.parse(raw);
    return {
      ...INITIAL_STATE,
      ...parsed,
      users: (parsed.users || INITIAL_STATE.users).map(normalizeUserRecord),
      penempatans: (parsed.penempatans || INITIAL_STATE.penempatans).map(normalizePlacementRecord),
    };
  } catch {
    return INITIAL_STATE;
  }
}

export function saveAdminState(nextState) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(nextState));
  window.dispatchEvent(new Event(EVENT_NAME));
}

export function appendAuditLog(
  state,
  { actor_name = "Admin Pokja PKL", action, target, target_label, detail, summary }
) {
  const now = new Date();
  const stamp = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(
    now.getDate()
  ).padStart(2, "0")} ${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;

  return [
    {
      id: Date.now(),
      actor_name,
      action,
      target_label: target_label || target || "-",
      summary: summary || detail || "-",
      created_at: stamp,
    },
    ...(state.auditLogs || []),
  ];
}

export function onAdminDataChange(fn) {
  window.addEventListener(EVENT_NAME, fn);
  return () => window.removeEventListener(EVENT_NAME, fn);
}

export function getAdminSummary() {
  const s = loadAdminState();
  const penempatanAktif = s.penempatans.filter((p) => p.status === "Aktif");
  const penempatanHistori = s.penempatans.filter((p) => p.status === "Pindah" || p.status === "Diputus");
  const dudiAktif = s.perusahaans.filter((d) => d.is_active);
  const guruAktif = s.users.filter((u) => u.role === "guru" && u.is_active);
  const mentorAktif = s.users.filter((u) => u.role === "mentor" && u.is_active);
  const nilaiBelumFinal = s.penilaianAkhirs.filter((n) => n.nilai_akhir === null);

  return {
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
  if (!res?.ok) return null;
  if (Array.isArray(res.data)) return res.data;
  if (Array.isArray(res.data?.data)) return res.data.data;
  return null;
}

export const adminApi = {
  async fetchAll() {
    const [usersRes, companiesRes, placementsRes, assessmentsRes, auditRes] = await Promise.all([
      api("/api/admin/users"),
      api("/api/admin/perusahaans"),
      api("/api/admin/placements"),
      api("/api/admin/assessments"),
      api("/api/admin/audit-logs"),
    ]);

    return {
      ok: usersRes.ok || companiesRes.ok || placementsRes.ok || assessmentsRes.ok || auditRes.ok,
      users: unwrapList(usersRes)?.map(normalizeUserRecord) || null,
      perusahaans: unwrapList(companiesRes),
      penempatans: unwrapList(placementsRes)?.map(normalizePlacementRecord) || null,
      penilaianAkhirs: unwrapList(assessmentsRes),
      auditLogs: unwrapList(auditRes),
    };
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

  createPerusahaan(payload) {
    return api("/api/admin/perusahaans", { method: "POST", body: payload });
  },

  updatePerusahaan(id, payload) {
    return api(`/api/admin/perusahaans/${id}`, { method: "PUT", body: payload });
  },

  createPlacement(payload) {
    return api("/api/admin/placements", { method: "POST", body: payload });
  },

  changePlacementTeacher(placementId, payload) {
    return api(`/api/admin/placements/${placementId}/teacher`, { method: "PATCH", body: payload });
  },

  transferPlacement(placementId, payload) {
    return api(`/api/admin/placements/${placementId}/transfer`, { method: "POST", body: payload });
  },

  terminatePlacement(placementId, payload) {
    return api(`/api/admin/placements/${placementId}/terminate`, { method: "POST", body: payload });
  },

  completePlacement(placementId, payload) {
    return api(`/api/admin/placements/${placementId}/complete`, { method: "POST", body: payload });
  },

  emergencyFinalizeAssessment(
    placementId,
    { reason, evidence, technical_score, technical_comment, attitude_score, attitude_comment }
  ) {
    const formData = new FormData();
    formData.append("reason", reason);
    if (evidence) formData.append("evidence", evidence);
    if (technical_score !== "" && technical_score !== null && technical_score !== undefined) {
      formData.append("scores[technical][score]", String(technical_score));
      if (technical_comment) formData.append("scores[technical][comment]", technical_comment);
    }
    if (attitude_score !== "" && attitude_score !== null && attitude_score !== undefined) {
      formData.append("scores[attitude][score]", String(attitude_score));
      if (attitude_comment) formData.append("scores[attitude][comment]", attitude_comment);
    }
    return api(`/api/admin/assessments/${placementId}/emergency-finalize`, {
      method: "POST",
      body: formData,
    });
  },

  releaseAssessment(assessmentId) {
    return api(`/api/admin/assessments/${assessmentId}/release`, { method: "POST" });
  },
};

export async function syncAdminFromApi() {
  const remote = await adminApi.fetchAll();
  if (!remote.ok) return loadAdminState();
  const current = loadAdminState();
  const next = {
    ...current,
    ...(remote.users ? { users: remote.users } : {}),
    ...(remote.perusahaans ? { perusahaans: remote.perusahaans } : {}),
    ...(remote.penempatans ? { penempatans: remote.penempatans } : {}),
    ...(remote.penilaianAkhirs ? { penilaianAkhirs: remote.penilaianAkhirs } : {}),
    ...(remote.auditLogs ? { auditLogs: remote.auditLogs } : {}),
  };
  saveAdminState(next);
  return next;
}
