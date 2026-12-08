import { useEffect, useState } from "react";
import { api } from "./api";
import { getToken, getUser, setSession } from "./auth";
import { getPerusahaanSession, updatePerusahaanSession } from "./perusahaanAuth";

export const MIN_URAIAN = 10;

export const JURNAL_ERRORS = {
  notfound: "Jurnal tidak ditemukan.",
  forbidden: "Anda tidak memiliki akses ke jurnal ini.",
  locked: "Periode PKL siswa ini sudah selesai, jurnal terkunci.",
  already: "Jurnal ini sudah disetujui dan terkunci.",
  changed: "Jurnal baru saja diperbarui siswa. Muat ulang lalu tinjau kembali sebelum menyetujui.",
};

export const NILAI_ERRORS = {
  forbidden: "Anda tidak memiliki akses ke siswa ini.",
  locked: "Nilai sudah terkunci dan tidak dapat diubah lagi.",
  range: "Semua skor Tujuan Pembelajaran harus berupa angka bulat 0 sampai 100.",
  nochange: "Tidak ada perubahan nilai.",
};

export const LAPORAN_ERRORS = {
  forbidden: "Anda tidak memiliki akses ke siswa ini.",
  locked: "Periode PKL siswa ini sudah selesai.",
  short: `Uraian minimal ${MIN_URAIAN} karakter.`,
  status: "Data tambahan hanya dapat dikirim saat guru pembimbing memintanya.",
  notfound: "Laporan tidak ditemukan.",
};

const toISO = (d) =>
  new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);

export const todayISO = () => toISO(new Date());

const nowStamp = () => new Date().toISOString();

let store = {
  loaded: false,
  loading: false,
  lastSync: 0,
  dashboard: null,
  penempatan: [],
  jurnal: [],
  nilai: {},
  laporan: [],
};

let revCounter = 0;
const listeners = new Set();

function notifyStore() {
  revCounter += 1;
  listeners.forEach((fn) => {
    try {
      fn(revCounter);
    } catch {
      // abaikan error listener
    }
  });
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event("perusahaan-data-changed"));
  }
}

function unwrapList(res) {
  if (!res?.ok || !res.data) return [];
  if (Array.isArray(res.data)) return res.data;
  if (Array.isArray(res.data.data)) return res.data.data;
  if (Array.isArray(res.data.data?.data)) return res.data.data.data;
  return [];
}

function mapPlacement(raw) {
  const id = String(raw.id);
  const siswaRaw = raw.siswa || raw.student || {};
  const userRaw = siswaRaw.user || {};
  const guruRaw = raw.teacher || raw.guru || {};
  const guruUser = guruRaw.user || {};
  const periodRaw = raw.pkl_period || raw.pklPeriod || raw.periode || {};

  const mulai = String(raw.start_date || raw.mulai || periodRaw.start_date || todayISO()).slice(0, 10);
  const selesai = String(raw.end_date || raw.selesai || periodRaw.end_date || todayISO()).slice(0, 10);
  const rawStatus = String(raw.status || "active").toLowerCase();
  const isActive = rawStatus === "active" || rawStatus === "aktif";
  const statusLabel = isActive ? "Aktif" : rawStatus === "completed" || rawStatus === "selesai" ? "Selesai" : "Nonaktif";
  const terkunci = !isActive || (selesai && todayISO() > selesai);

  return {
    id,
    placementId: raw.id,
    status: statusLabel,
    terkunci: Boolean(terkunci),
    mulai,
    selesai,
    guruNama: guruUser.name || guruRaw.nama || raw.guru_nama || "-",
    pembimbingNama: raw.pembimbing_nama || "",
    pembimbingJabatan: raw.pembimbing_jabatan || "",
    siswa: {
      id: siswaRaw.id || raw.siswa_id,
      nama: userRaw.name || siswaRaw.nama || raw.siswa_nama || "Siswa PKL",
      kelas: siswaRaw.kelas || siswaRaw.rombel || raw.kelas || "-",
      nisn: siswaRaw.nisn || raw.nisn || "-",
      foto: userRaw.avatar_url || siswaRaw.foto || "",
    },
  };
}

function mapJournal(raw, placementMap) {
  const pid = String(raw.placement_id || raw.penempatan_id || "");
  const penempatan = placementMap.get(pid) || {
    id: pid,
    terkunci: false,
    siswa: {
      nama: raw.placement?.siswa?.user?.name || raw.siswa_nama || "Siswa PKL",
      kelas: raw.placement?.siswa?.kelas || "-",
      foto: raw.placement?.siswa?.user?.avatar_url || "",
    },
  };

  const st = String(raw.status || "pending").toLowerCase();
  const statusLabel =
    st === "approved" || st === "disetujui" || st === "validated"
      ? "Disetujui"
      : st === "rejected" || st === "ditolak"
        ? "Ditolak"
        : "Menunggu";

  const latestReview = Array.isArray(raw.reviews) && raw.reviews.length > 0
    ? raw.reviews[raw.reviews.length - 1]
    : null;

  const fotos = Array.isArray(raw.attachments || raw.fotos)
    ? (raw.attachments || raw.fotos).map((f, idx) => ({
        id: f.id || idx,
        url: f.url || f.file_url || (f.id ? `/api/files/${f.id}` : ""),
      }))
    : [];

  return {
    id: raw.id,
    tipe: "harian",
    penempatanId: pid,
    penempatan,
    tanggal: String(raw.local_date || raw.tanggal || todayISO()).slice(0, 10),
    uraian: raw.activity_summary || raw.uraian || raw.content || raw.description || "-",
    status: statusLabel,
    catatanMentor: raw.review_note || latestReview?.note || raw.catatan || "",
    disetujuiPada: raw.reviewed_at || latestReview?.created_at || raw.updated_at || nowStamp(),
    updatedAt: raw.updated_at || String(raw.id),
    fotos,
  };
}

function mapProject(raw, placementMap) {
  const pid = String(raw.placement_id || raw.penempatan_id || "");
  const penempatan = placementMap.get(pid) || {
    id: pid,
    terkunci: false,
    siswa: {
      nama: raw.placement?.siswa?.user?.name || "Siswa PKL",
      kelas: raw.placement?.siswa?.kelas || "-",
      foto: raw.placement?.siswa?.user?.avatar_url || "",
    },
  };

  const st = String(raw.status || "pending").toLowerCase();
  const statusLabel =
    st === "approved" || st === "disetujui" || st === "completed"
      ? "Disetujui"
      : "Menunggu";

  const updates = Array.isArray(raw.updates) ? raw.updates : [];
  const lastUpdate = updates[updates.length - 1] || {};
  const fotos = [];
  updates.forEach((u) => {
    if (Array.isArray(u.attachments)) {
      u.attachments.forEach((f, idx) => {
        fotos.push({
          id: f.id || `${u.id}-${idx}`,
          url: f.url || f.file_url || (f.id ? `/api/files/${f.id}` : ""),
        });
      });
    }
  });

  return {
    id: raw.id,
    tipe: "project",
    penempatanId: pid,
    penempatan,
    tanggal: String(raw.start_date || raw.created_at || todayISO()).slice(0, 10),
    namaProject: raw.title || raw.nama_project || "Project PKL",
    perencanaan: raw.description || raw.perencanaan || "-",
    catatanInstruktur: raw.instructor_note || raw.catatan_instruktur || "-",
    pelaksanaan: lastUpdate.progress_note || raw.result_summary || raw.description || "-",
    status: statusLabel,
    catatanMentor: raw.review_note || "",
    disetujuiPada: raw.reviewed_at || raw.updated_at || nowStamp(),
    updatedAt: raw.updated_at || String(raw.id),
    fotos,
  };
}

function mapAssessment(raw) {
  const row = {
    assessmentId: raw.id,
    tp1: "",
    tp2: "",
    tp3: "",
    tp4: "",
    desc_tp1: "",
    desc_tp2: "",
    desc_tp3: "",
    desc_tp4: "",
    guru_tp1: null,
    guru_tp2: null,
    guru_tp3: null,
    guru_tp4: null,
    guru_desc_tp1: "",
    guru_desc_tp2: "",
    guru_desc_tp3: "",
    guru_desc_tp4: "",
    dinilaiPada: raw.industry_submitted_at || null,
    direvisiPada: raw.industry_revised_at || null,
    log: [],
  };

  const scores = Array.isArray(raw.scores) ? raw.scores : [];
  scores.forEach((s) => {
    const code = String(s.aspect_code || s.code || s.tp_key || "").toLowerCase();
    const role = String(s.evaluator_role || s.role || "").toLowerCase();
    const match = code.match(/tp([1-4])/);
    const idx = match ? match[1] : String(s.order || s.no || "");
    if (!["1", "2", "3", "4"].includes(idx)) return;
    const key = `tp${idx}`;
    const val = s.score !== null && s.score !== undefined ? Number(s.score) : null;
    const note = s.comment || s.description || "";

    if (role === "guru" || role === "teacher" || role === "academic") {
      row[`guru_${key}`] = val;
      row[`guru_desc_${key}`] = note;
    } else {
      row[key] = val !== null ? val : "";
      row[`desc_${key}`] = note;
      if (val !== null && !row.dinilaiPada) {
        row.dinilaiPada = s.updated_at || s.created_at || nowStamp();
      }
    }
  });

  if (raw.industry_scores && typeof raw.industry_scores === "object") {
    ["tp1", "tp2", "tp3", "tp4"].forEach((k) => {
      const item = raw.industry_scores[k];
      if (item && item.score !== null && item.score !== undefined) {
        row[k] = Number(item.score);
        row[`desc_${k}`] = item.comment || "";
        if (!row.dinilaiPada) row.dinilaiPada = nowStamp();
      }
    });
  }

  if (raw.academic_scores && typeof raw.academic_scores === "object") {
    ["tp1", "tp2", "tp3", "tp4"].forEach((k) => {
      const item = raw.academic_scores[k];
      if (item && item.score !== null && item.score !== undefined) {
        row[`guru_${k}`] = Number(item.score);
        row[`guru_desc_${k}`] = item.comment || "";
      }
    });
  }

  return row;
}

function mapReport(raw, placementMap) {
  const pid = String(raw.placement_id || raw.penempatan_id || "");
  const penempatan = placementMap.get(pid);
  const stRaw = String(raw.status || "new").toLowerCase();
  const statusMap = {
    new: "Baru",
    baru: "Baru",
    need_more_data: "Perlu data tambahan",
    perlu_data_tambahan: "Perlu data tambahan",
    forwarded_to_admin: "Menunggu admin",
    menunggu_admin: "Menunggu admin",
    approved: "Disetujui admin",
    disetujui_admin: "Disetujui admin",
    rejected: "Ditolak admin",
    ditolak_admin: "Ditolak admin",
    resolved: "Selesai",
    selesai: "Selesai",
  };

  return {
    id: raw.id,
    penempatanId: pid,
    siswa: penempatan?.siswa || {
      nama: raw.placement?.siswa?.user?.name || raw.siswa_nama || "Siswa PKL",
      kelas: raw.placement?.siswa?.kelas || "-",
    },
    guruNama: penempatan?.guruNama || raw.guru_nama || "Guru Pembimbing",
    jenis:
      String(raw.type || raw.jenis || "").toLowerCase().includes("henti") ||
      String(raw.type || raw.jenis || "").toLowerCase() === "termination"
        ? "Penghentian"
        : "Masalah",
    uraian: raw.description || raw.uraian || "-",
    status: statusMap[stRaw] || raw.status || "Baru",
    rekomendasi: raw.teacher_recommendation || raw.rekomendasi || null,
    catatanGuru: raw.teacher_note || raw.catatan_guru || "",
    catatanAdmin: raw.admin_note || raw.catatan_admin || "",
    dibuat: raw.created_at || nowStamp(),
  };
}

let inFlightPromise = null;

export async function syncPerusahaanFromApi(force = false) {
  const token = getToken();
  if (!token) return false;
  if (!force && store.loaded && Date.now() - store.lastSync < 15000) {
    return true;
  }
  if (inFlightPromise) return inFlightPromise;

  inFlightPromise = (async () => {
    store.loading = true;
    try {
      const [meRes, dashRes, plcRes, jrnRes, prjRes, assRes, repRes] = await Promise.all([
        api("/api/v1/me"),
        api("/api/company/dashboard"),
        api("/api/company/placements"),
        api("/api/company/journals"),
        api("/api/company/projects"),
        api("/api/company/assessments"),
        api("/api/company/reports"),
      ]);

      if (meRes?.ok && meRes.data?.data) {
        setSession(token, meRes.data.data);
      }

      const rawPlacements = unwrapList(plcRes);
      const mappedPlacements = rawPlacements.map(mapPlacement);
      const placementMap = new Map(mappedPlacements.map((p) => [p.id, p]));

      const rawJournals = unwrapList(jrnRes);
      const rawProjects = unwrapList(prjRes);
      const mappedJurnal = [
        ...rawJournals.map((j) => mapJournal(j, placementMap)),
        ...rawProjects.map((pr) => mapProject(pr, placementMap)),
      ].sort((a, b) => String(b.tanggal).localeCompare(String(a.tanggal)));

      const rawAssessments = unwrapList(assRes);
      const nilaiMap = {};
      rawAssessments.forEach((a) => {
        const pid = String(a.placement_id || a.placement?.id || "");
        if (pid) nilaiMap[pid] = mapAssessment(a);
      });

      const rawReports = unwrapList(repRes);
      const mappedReports = rawReports
        .map((r) => mapReport(r, placementMap))
        .sort((a, b) => String(b.dibuat).localeCompare(String(a.dibuat)));

      store = {
        loaded: true,
        loading: false,
        lastSync: Date.now(),
        dashboard: dashRes?.ok ? dashRes.data?.data || dashRes.data : store.dashboard,
        penempatan: mappedPlacements,
        jurnal: mappedJurnal,
        nilai: nilaiMap,
        laporan: mappedReports,
      };

      notifyStore();
      return true;
    } finally {
      store.loading = false;
      inFlightPromise = null;
    }
  })();

  return inFlightPromise;
}

export function usePerusahaanLiveSync(key = "default") {
  const [tick, setTick] = useState(revCounter);

  useEffect(() => {
    const handler = (r) => setTick(r);
    listeners.add(handler);
    syncPerusahaanFromApi(false);
    return () => listeners.delete(handler);
  }, [key]);

  return tick;
}

export function listPenempatan() {
  return store.penempatan;
}

export function listJurnal() {
  return store.jurnal;
}

export function countJurnalMenunggu(penempatanId = null) {
  return store.jurnal.filter(
    (j) =>
      j.status === "Menunggu" &&
      (!penempatanId || String(j.penempatanId) === String(penempatanId))
  ).length;
}

export async function approveJurnal({ tipe = "harian", id, catatan = "" }) {
  const endpoint =
    tipe === "project"
      ? `/api/company/projects/${id}/review`
      : `/api/company/journals/${id}/review`;

  const res = await api(endpoint, {
    method: "POST",
    body: {
      decision: "approved",
      status: "approved",
      note: String(catatan || "").trim() || null,
    },
  });

  if (!res?.ok) {
    return {
      ok: false,
      reason: res?.status === 403 ? "forbidden" : res?.status === 409 ? "already" : "notfound",
      message: res?.data?.message,
    };
  }

  await syncPerusahaanFromApi(true);
  return { ok: true };
}

export async function bulkApproveJurnal(items = []) {
  const dailyIds = items.filter((i) => i.tipe !== "project").map((i) => i.id);
  const projectItems = items.filter((i) => i.tipe === "project");
  let count = 0;

  if (dailyIds.length > 0) {
    const res = await api("/api/company/journals/bulk-review", {
      method: "POST",
      body: {
        journal_ids: dailyIds,
        decision: "approved",
        status: "approved",
      },
    });
    if (res?.ok) {
      count += dailyIds.length;
    } else {
      for (const jid of dailyIds) {
        const single = await approveJurnal({ tipe: "harian", id: jid });
        if (single.ok) count += 1;
      }
    }
  }

  for (const pr of projectItems) {
    const single = await approveJurnal({ tipe: "project", id: pr.id });
    if (single.ok) count += 1;
  }

  await syncPerusahaanFromApi(true);
  return { ok: true, count };
}

export function getNilai(penempatanId) {
  return {
    tp1: "",
    tp2: "",
    tp3: "",
    tp4: "",
    desc_tp1: "",
    desc_tp2: "",
    desc_tp3: "",
    desc_tp4: "",
    guru_tp1: null,
    guru_tp2: null,
    guru_tp3: null,
    guru_tp4: null,
    guru_desc_tp1: "",
    guru_desc_tp2: "",
    guru_desc_tp3: "",
    guru_desc_tp4: "",
    dinilaiPada: null,
    direvisiPada: null,
    log: [],
    ...(store.nilai[String(penempatanId)] || {}),
  };
}

export async function saveNilai(penempatanId, values) {
  const tpKeys = ["tp1", "tp2", "tp3", "tp4"];
  const baru = {};
  const descs = {};

  for (const k of tpKeys) {
    const raw = String(values[k] ?? "").trim();
    const num = Number(raw);
    if (raw === "" || !Number.isInteger(num) || num < 0 || num > 100) {
      return { ok: false, reason: "range" };
    }
    baru[k] = num;
    descs[k] = String(values[`desc_${k}`] ?? "").trim();
  }

  const p = store.penempatan.find((x) => x.id === String(penempatanId));
  if (!p) return { ok: false, reason: "forbidden" };
  if (p.terkunci) return { ok: false, reason: "locked" };

  const lama = getNilai(penempatanId);
  if (lama.direvisiPada) return { ok: false, reason: "locked" };

  let assessmentId = lama.assessmentId;
  if (!assessmentId) {
    const aRes = await api(`/api/company/placements/${p.placementId}/assessment`);
    assessmentId = aRes?.data?.data?.id;
  }
  if (!assessmentId) return { ok: false, reason: "forbidden" };

  const body = {};
  for (const k of tpKeys) {
    body[k] = {
      score: baru[k],
      comment: descs[k] || null,
    };
  }

  const putRes = await api(`/api/company/assessments/${assessmentId}/scores/industry`, {
    method: "PUT",
    body,
  });

  if (!putRes?.ok) {
    return {
      ok: false,
      reason: "locked",
      message: putRes?.data?.message || "Gagal menyimpan nilai IDUKA.",
    };
  }

  const wasFirst = !lama.dinilaiPada;
  await syncPerusahaanFromApi(true);
  if (!wasFirst && store.nilai[String(penempatanId)]) {
    store.nilai[String(penempatanId)].direvisiPada = nowStamp();
    notifyStore();
  }
  return { ok: true };
}

export function listLaporan() {
  return store.laporan;
}

export async function createLaporan({ penempatanId, jenis, uraian }) {
  const teks = String(uraian || "").trim();
  if (teks.length < MIN_URAIAN) return { ok: false, reason: "short" };

  const p = store.penempatan.find((x) => x.id === String(penempatanId));
  if (!p) return { ok: false, reason: "forbidden" };
  if (p.terkunci) return { ok: false, reason: "locked" };

  const res = await api("/api/company/reports", {
    method: "POST",
    body: {
      placement_id: p.placementId,
      jenis: jenis === "Penghentian" ? "Penghentian" : "Masalah",
      uraian: teks,
    },
  });

  if (!res?.ok) {
    return {
      ok: false,
      reason: res?.status === 403 ? "forbidden" : res?.status === 422 ? "short" : "error",
      message: res?.data?.message || "Gagal mengirim laporan ke guru pembimbing.",
    };
  }

  await syncPerusahaanFromApi(true);
  return { ok: true };
}

export async function kirimDataTambahan(laporanId, teks) {
  const t = String(teks || "").trim();
  if (t.length < 5) return { ok: false, reason: "short" };

  const res = await api(`/api/company/reports/${laporanId}/additional-data`, {
    method: "POST",
    body: { teks: t },
  });

  if (!res?.ok) {
    return {
      ok: false,
      reason: res?.status === 422 ? "status" : "notfound",
      message: res?.data?.message || "Gagal mengirim data tambahan.",
    };
  }

  await syncPerusahaanFromApi(true);
  return { ok: true };
}

export async function updatePerusahaanKontak(telepon) {
  const akun = getPerusahaanSession();
  const res = await api("/api/v1/profile", {
    method: "PUT",
    body: {
      name: akun?.pic_nama || akun?.nama || "Pembimbing Industri",
      pic_nama: akun?.pic_nama || akun?.nama || "",
      no_telp: telepon,
    },
  });

  if (!res?.ok) {
    return { ok: false, message: res?.data?.message || "Gagal memperbarui kontak." };
  }

  if (res.data?.data) {
    const token = getToken();
    if (token) setSession(token, res.data.data);
  }
  updatePerusahaanSession({ telepon });
  notifyStore();
  return { ok: true };
}

export async function ubahPasswordPerusahaan(passwordLama, passwordBaru) {
  if (!passwordLama) return { ok: false, reason: "wrong_old", message: "Kata sandi lama wajib diisi." };
  if (String(passwordBaru || "").length < 8) {
    return { ok: false, reason: "short", message: "Kata sandi baru minimal 8 karakter." };
  }
  if (passwordBaru === passwordLama) {
    return { ok: false, reason: "same", message: "Kata sandi baru tidak boleh sama dengan kata sandi lama." };
  }

  const res = await api("/api/v1/change-password", {
    method: "POST",
    body: {
      current_password: passwordLama,
      password: passwordBaru,
      password_confirmation: passwordBaru,
    },
  });

  if (!res?.ok) {
    const msg = res?.data?.message || "Kata sandi lama tidak sesuai.";
    return {
      ok: false,
      reason: res?.status === 422 ? "wrong_old" : "error",
      message: msg,
    };
  }

  const user = getUser();
  const token = getToken();
  if (user && token) {
    setSession(token, { ...user, must_change_password: false });
  }
  updatePerusahaanSession({ passwordSementara: false });
  return { ok: true };
}
