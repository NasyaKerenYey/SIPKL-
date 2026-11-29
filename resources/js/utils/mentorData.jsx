import { useEffect, useState } from "react";
import { api } from "./api";
import { getToken, getUser, setSession } from "./auth";

// src/utils/mentorData.jsx
// LAPISAN DATA SEMENTARA (localStorage) untuk bagian mentor.
//
// Semua halaman mentor hanya memanggil fungsi di file ini. Saat backend sudah siap,
// isi fungsi-fungsi di sini diganti dengan fetch ke API, tanpa mengubah tampilan halaman.
//
// Bentuk data jurnal dan absensi sengaja SAMA dengan yang dipakai bagian siswa
// (Journal.jsx dan useAttendance.jsx), supaya nanti mudah disambung:
//   - jurnal harian : { tanggal, uraian }
//   - jurnal project: { tanggal, namaProject, perencanaan, catatanInstruktur, pelaksanaan, fotos:[{id,url}] }
//   - absensi       : { status, time, photo?, note? }
// Yang DITAMBAHKAN untuk relasi: penempatanId, status jurnal, updatedAt.

const DB_KEY = "sipkl_mentor_db";

export const ASPEK_NILAI = [
  { key: "disiplin", label: "Disiplin & Kehadiran" },
  { key: "kompetensi", label: "Kompetensi Teknis" },
  { key: "komunikasi", label: "Komunikasi & Kerja Sama" },
];

export const MIN_URAIAN = 10;

export const JURNAL_ERRORS = {
  notfound: "Jurnal tidak ditemukan.",
  forbidden: "Kamu tidak punya akses ke jurnal ini.",
  locked: "Periode PKL siswa ini sudah selesai, jurnal terkunci.",
  already: "Jurnal ini sudah disetujui dan terkunci.",
  changed:
    "Jurnal baru saja diubah siswa. Muat ulang lalu baca isinya lagi sebelum menyetujui.",
};

/* ============================== HELPER ============================== */

const toISO = (d) =>
  new Date(d.getTime() - d.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10);
export const todayISO = () => toISO(new Date());
const daysAgo = (n) => {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return toISO(d);
};
const uid = () => `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
const nowStamp = () => new Date().toISOString();

// Gambar contoh (SVG) supaya galeri foto & selfie terlihat di data awal
const svg = (label, color) =>
  `data:image/svg+xml;utf8,${encodeURIComponent(
    `<svg xmlns='http://www.w3.org/2000/svg' width='240' height='160'><rect width='240' height='160' fill='${color}'/><text x='120' y='86' font-size='16' text-anchor='middle' fill='white' font-family='sans-serif'>${label}</text></svg>`,
  )}`;

/* ============================== DATA AWAL ============================== */
// Hapus bagian ini kalau data sudah diambil dari backend.

function seed() {
  const jh = (id, penempatanId, ago, uraian, status, catatanMentor = "") => ({
    id,
    penempatanId,
    tanggal: daysAgo(ago),
    uraian,
    status,
    catatanMentor,
    updatedAt: `v-${id}`,
    ...(status === "Disetujui"
      ? { disetujuiPada: nowStamp(), disetujuiOleh: "m1" }
      : {}),
  });

  const hadir = (ago, jam) => ({
    tanggal: daysAgo(ago),
    status: "HADIR",
    time: jam,
    photo: svg("Selfie", "#059669"),
  });

  return {
    perusahaan: [
      {
        id: "c1",
        nama: "PT Netviro",
        alamat: "Jl. Tamtama No.38, Pekanbaru, Riau",
        status: "aktif",
      },
      {
        id: "c2",
        nama: "PT Riau Digital",
        alamat: "Jl. Soekarno-Hatta, Pekanbaru, Riau",
        status: "aktif",
      },
    ],
    mentors: [
      {
        id: "m1",
        nama: "Bpk. Ahmad Fauzi, S.T.",
        email: "ahmad@netviro.co.id",
        telepon: "+62 812-7654-3210",
        jabatan: "Senior Network Engineer",
        foto: svg("AF", "#059669"),
        password: "mentor123",
        perusahaanId: "c1",
        aktif: true,
        mustChange: false,
      },
      {
        id: "m2",
        nama: "Ibu Sari Wulandari",
        email: "sari@riaudigital.co.id",
        telepon: "+62 813-6543-2109",
        jabatan: "Lead QA Engineer",
        foto: svg("SW", "#0ea5e9"),
        password: "sementara1",
        perusahaanId: "c2",
        aktif: true,
        mustChange: true,
      },
    ],
    siswa: [
      {
        id: "s1",
        nama: "Nasyava Ivana",
        kelas: "XII RPL 1",
        nisn: "0054839201",
      },
      {
        id: "s2",
        nama: "Raka Pratama",
        kelas: "XII RPL 1",
        nisn: "0054839202",
      },
      { id: "s3", nama: "Dinda Ayu", kelas: "XII RPL 2", nisn: "0054839203" },
      {
        id: "s4",
        nama: "Fajar Ramadhan",
        kelas: "XII TKJ 1",
        nisn: "0054839204",
      },
    ],
    penempatan: [
      {
        id: "p1",
        siswaId: "s1",
        perusahaanId: "c1",
        mentorId: "m1",
        guruNama: "Ibu Budiarti, M.Pd.",
        mulai: "2026-07-16",
        selesai: "2026-12-31",
        status: "Aktif",
      },
      {
        id: "p2",
        siswaId: "s2",
        perusahaanId: "c1",
        mentorId: "m1",
        guruNama: "Ibu Budiarti, M.Pd.",
        mulai: "2026-07-16",
        selesai: "2026-12-31",
        status: "Aktif",
      },
      {
        id: "p3",
        siswaId: "s3",
        perusahaanId: "c2",
        mentorId: "m2",
        guruNama: "Pak Hendra Saputra, S.Pd.",
        mulai: "2026-07-16",
        selesai: "2026-12-31",
        status: "Aktif",
      },
      {
        id: "p4",
        siswaId: "s4",
        perusahaanId: "c1",
        mentorId: "m1",
        guruNama: "Ibu Budiarti, M.Pd.",
        mulai: "2026-01-05",
        selesai: "2026-06-30",
        status: "Selesai",
      },
    ],
    jurnalHarian: [
      jh(
        "jh1",
        "p1",
        1,
        "Membuat dokumentasi topologi jaringan kantor cabang.",
        "Menunggu",
      ),
      jh(
        "jh2",
        "p1",
        2,
        "Mengonfigurasi router dan memeriksa konektivitas antar lantai.",
        "Menunggu",
      ),
      jh(
        "jh3",
        "p1",
        3,
        "Belajar dasar VLAN dan mencatat konfigurasi switch.",
        "Disetujui",
        "Bagus, lanjutkan.",
      ),
      jh(
        "jh4",
        "p2",
        1,
        "Belajar konfigurasi dasar server Linux dan manajemen user.",
        "Menunggu",
      ),
      jh(
        "jh5",
        "p2",
        4,
        "Menginstal Ubuntu Server di mesin virtual untuk latihan.",
        "Disetujui",
      ),
      jh(
        "jh6",
        "p3",
        1,
        "Membantu pengujian aplikasi web internal dan mencatat bug.",
        "Menunggu",
      ),
      jh("jh7", "p4", 150, "Menyusun laporan akhir kegiatan PKL.", "Disetujui"),
    ],
    jurnalProject: [
      {
        id: "jp1",
        penempatanId: "p1",
        tanggal: daysAgo(1),
        namaProject: "Website portfolio sederhana menggunakan Tailwind CSS",
        perencanaan: "Membuat desain halaman beranda dan daftar project.",
        catatanInstruktur: "-",
        pelaksanaan: "Membuat landing page dan slicing UI ke React.",
        fotos: [
          { id: "f1", url: svg("Foto 1", "#0ea5e9") },
          { id: "f2", url: svg("Foto 2", "#a855f7") },
        ],
        status: "Menunggu",
        catatanMentor: "",
        updatedAt: "v-jp1",
      },
      {
        id: "jp2",
        penempatanId: "p1",
        tanggal: daysAgo(6),
        namaProject: "Website portfolio sederhana menggunakan Tailwind CSS",
        perencanaan: "Setup project dan instalasi dependensi.",
        catatanInstruktur: "-",
        pelaksanaan: "Setup project React Vite dan install Tailwind CSS.",
        fotos: [{ id: "f3", url: svg("Foto 1", "#f59e0b") }],
        status: "Disetujui",
        catatanMentor: "",
        updatedAt: "v-jp2",
        disetujuiPada: nowStamp(),
        disetujuiOleh: "m1",
      },
      {
        id: "jp3",
        penempatanId: "p2",
        tanggal: daysAgo(2),
        namaProject: "Konfigurasi server file sharing",
        perencanaan: "Menyiapkan server Samba untuk kantor.",
        catatanInstruktur: "-",
        pelaksanaan: "Instal Samba dan buat folder bersama untuk tiap divisi.",
        fotos: [],
        status: "Menunggu",
        catatanMentor: "",
        updatedAt: "v-jp3",
      },
    ],
    absensi: [
      { penempatanId: "p1", ...hadir(1, "07:52") },
      { penempatanId: "p1", ...hadir(2, "07:48") },
      {
        penempatanId: "p1",
        tanggal: daysAgo(3),
        status: "SAKIT",
        time: "07:30",
        note: "Demam dan diminta istirahat oleh dokter.",
      },
      { penempatanId: "p1", ...hadir(4, "07:55") },
      { penempatanId: "p2", ...hadir(1, "08:20") },
      { penempatanId: "p2", ...hadir(2, "08:35") },
      {
        penempatanId: "p2",
        tanggal: daysAgo(3),
        status: "ALPA",
        time: "00:00",
      },
      {
        penempatanId: "p2",
        tanggal: daysAgo(4),
        status: "IZIN",
        time: "07:10",
        note: "Mengurus berkas keluarga di kantor kelurahan.",
      },
      { penempatanId: "p3", ...hadir(1, "07:58") },
    ],
    nilai: {
      p1: {
        disiplin: 80,
        kompetensi: 78,
        komunikasi: 85,
        log: [
          {
            id: "n1",
            oleh: "Bpk. Ahmad Fauzi, S.T.",
            waktu: nowStamp(),
            perubahan: [
              "Disiplin & Kehadiran: - menjadi 80",
              "Kompetensi Teknis: - menjadi 78",
              "Komunikasi & Kerja Sama: - menjadi 85",
            ],
          },
        ],
      },
      p4: { disiplin: 88, kompetensi: 90, komunikasi: 86, log: [] },
    },
    laporan: [
      {
        id: "l1",
        mentorId: "m1",
        penempatanId: "p2",
        jenis: "Masalah",
        uraian: "Raka terlambat 4 kali dalam seminggu terakhir.",
        status: "Perlu data tambahan",
        rekomendasi: null,
        catatanGuru: "Mohon sebutkan tanggal dan jam keterlambatannya.",
        catatanAdmin: "",
        dibuat: nowStamp(),
      },
    ],
  };
}

/* ============================== PENYIMPANAN ============================== */

let cache = null;

function db() {
  if (cache) return cache;
  try {
    const raw = localStorage.getItem(DB_KEY);
    if (raw) {
      cache = JSON.parse(raw);
      return cache;
    }
  } catch {
    /* data rusak atau storage diblokir: pakai data awal */
  }
  cache = seed();
  commit();
  return cache;
}

function commit() {
  try {
    localStorage.setItem(DB_KEY, JSON.stringify(cache));
    return true;
  } catch {
    return false; // penyimpanan penuh; data tetap ada di memori selama halaman terbuka
  }
}

export function resetMentorDb() {
  cache = seed();
  commit();
}

/* ============================== AKUN MENTOR ============================== */
// Mentor TIDAK mendaftar sendiri: akun dibuat admin, password sementara wajib diganti saat login pertama.

export function mentorLogin(email, password) {
  const m = db().mentors.find(
    (x) => x.email.toLowerCase() === String(email).trim().toLowerCase(),
  );
  if (!m || m.password !== password) return { ok: false, reason: "invalid" };
  if (m.aktif === false) return { ok: false, reason: "inactive" };
  return { ok: true, mentor: { id: m.id, mustChange: !!m.mustChange } };
}

export function changeMentorPassword(mentorId, newPassword) {
  const m = db().mentors.find((x) => x.id === mentorId);
  if (!m) return { ok: false, reason: "notfound" };
  if (String(newPassword).length < 6) return { ok: false, reason: "short" };
  if (newPassword === m.password) return { ok: false, reason: "same" };
  m.password = newPassword;
  m.mustChange = false;
  commit();
  return { ok: true };
}

export function getMentor(id) {
  const m = db().mentors.find((x) => x.id === id);
  if (!m || m.aktif === false) return null;
  const perusahaan =
    db().perusahaan.find((c) => c.id === m.perusahaanId) ?? null;
  return {
    id: m.id,
    nama: m.nama,
    email: m.email,
    telepon: m.telepon ?? "",
    jabatan: m.jabatan ?? "",
    foto: m.foto ?? "",
    perusahaan,
  };
}

export async function updateMentorKontak(mentorId, telepon) {
  if (isDbMentor(mentorId)) {
    const clean = String(telepon ?? "").trim();
    if (!/^(\+62|62|0)8\d{7,11}$/.test(clean.replace(/[\s-]/g, "")))
      return { ok: false, reason: "invalid" };
    const res = await api("/api/v1/profile", {
      method: "PATCH",
      body: { no_telp: clean },
    });
    if (!res.ok) return { ok: false, reason: "storage" };
    const token = getToken();
    if (token && res.data?.data) setSession(token, res.data.data);
    notifyMentor();
    return { ok: true };
  }
  const m = db().mentors.find((x) => x.id === mentorId);
  if (!m || m.aktif === false) return { ok: false, reason: "notfound" };
  const clean = String(telepon ?? "").trim();
  if (!/^(\+62|62|0)8\d{7,11}$/.test(clean.replace(/[\s-]/g, "")))
    return { ok: false, reason: "invalid" };
  m.telepon = clean;
  if (!commit()) return { ok: false, reason: "storage" };
  return { ok: true };
}

export async function updateMentorFoto(mentorId, dataUrl) {
  const isClear = dataUrl === "" || dataUrl === null;
  if (!isClear && (typeof dataUrl !== "string" || !dataUrl.startsWith("data:image/"))) {
    return { ok: false, reason: "invalid" };
  }
  if (isDbMentor(mentorId) || getToken()) {
    const res = await api("/api/v1/profile", {
      method: "PATCH",
      body: { foto: isClear ? null : dataUrl },
    });
    if (!res.ok) return { ok: false, reason: "storage" };
    const token = getToken();
    if (token && res.data?.data) setSession(token, res.data.data);
    notifyMentor();
    return { ok: true };
  }
  const m = db().mentors.find((x) => x.id === mentorId);
  if (!m || m.aktif === false) return { ok: false, reason: "notfound" };
  m.foto = isClear ? "" : dataUrl;
  if (!commit()) return { ok: false, reason: "storage" };
  return { ok: true };
}

export async function ubahPasswordMentor(mentorId, passwordLama, passwordBaru) {
  if (isDbMentor(mentorId)) {
    if (String(passwordBaru ?? "").length < 8)
      return { ok: false, reason: "short", message: "Password baru minimal 8 karakter." };
    if (passwordBaru === passwordLama)
      return { ok: false, reason: "same", message: "Password baru tidak boleh sama dengan password lama." };
    const res = await api("/api/v1/change-password", {
      method: "POST",
      body: {
        current_password: passwordLama,
        password: passwordBaru,
        password_confirmation: passwordBaru,
      },
    });
    if (!res.ok) {
      const firstErr = res.data?.errors ? Object.values(res.data.errors).flat()[0] : null;
      return {
        ok: false,
        reason: res.status === 422 ? "wrong_old" : "api_error",
        message: firstErr || res.data?.message || "Gagal mengubah password.",
      };
    }
    const token = getToken();
    const cur = getUser();
    if (token) {
      setSession(token, res.data?.data || (cur ? { ...cur, must_change_password: false } : null));
    }
    notifyMentor();
    return { ok: true };
  }
  const m = db().mentors.find((x) => x.id === mentorId);
  if (!m || m.aktif === false) return { ok: false, reason: "notfound" };
  if (m.password !== passwordLama) return { ok: false, reason: "wrong_old" };
  if (String(passwordBaru ?? "").length < 6)
    return { ok: false, reason: "short" };
  if (passwordBaru === passwordLama || passwordBaru === m.password)
    return { ok: false, reason: "same" };
  m.password = passwordBaru;
  m.mustChange = false;
  if (!commit()) return { ok: false, reason: "storage" };
  return { ok: true };
}

/* ============================== SISWA & PENEMPATAN ============================== */

export const isLocked = (p) => p.status !== "Aktif" || todayISO() > p.selesai;

// Hanya penempatan milik mentor ini: mentor tidak bisa menyentuh siswa perusahaan lain
const own = (mentorId, penempatanId) =>
  db().penempatan.find(
    (p) => p.id === penempatanId && p.mentorId === mentorId,
  ) ?? null;

const MOCK_MENTOR_IDS = new Set(["m1", "m2"]);
const liveMentorStore = new Map();
const inflightSync = new Map();
const mentorCacheKey = (mentorId) => `sipkl_mentor_store_${mentorId}`;
const notifyMentor = () => window.dispatchEvent(new Event("mentor-data-changed"));

export const isDbMentor = (mentorId) =>
  Boolean(mentorId && !MOCK_MENTOR_IDS.has(mentorId) && getToken() && !getToken().endsWith(".dev"));

function getMentorStore(mentorId) {
  if (liveMentorStore.has(mentorId)) return liveMentorStore.get(mentorId);
  try {
    const raw = sessionStorage.getItem(mentorCacheKey(mentorId));
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object") {
        liveMentorStore.set(mentorId, parsed);
        return parsed;
      }
    }
  } catch {
    /* abaikan */
  }
  return null;
}

function setMentorStore(mentorId, data) {
  liveMentorStore.set(mentorId, data);
  try {
    sessionStorage.setItem(mentorCacheKey(mentorId), JSON.stringify(data));
  } catch {
    /* abaikan */
  }
}

export const isMentorInitialLoading = (mentorId) =>
  isDbMentor(mentorId) && getMentorStore(mentorId) === null;

const mapPlacementStatusMentor = (st) => {
  const s = String(st || "").toLowerCase();
  if (s === "completed" || s === "selesai") return "Selesai";
  if (s === "terminated" || s === "dihentikan") return "Dihentikan";
  return "Aktif";
};

const formatJam = (iso) => {
  if (!iso) return "00:00";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso).slice(0, 5);
  return d.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: "Asia/Jakarta" }).replace(/\./g, ":");
};

export async function syncMentorFromApi(mentorId, force = false) {
  if (!isDbMentor(mentorId)) return false;
  if (!force && inflightSync.has(mentorId)) return inflightSync.get(mentorId);

  const task = (async () => {
    // Tahap 1: Ambil placements lebih dulu agar daftar siswa & counter badge langsung tampil
    const pRes = await api("/api/mentor/placements");
    if (!pRes.ok) return false;

    const rawPlacements = Array.isArray(pRes.data?.data)
      ? pRes.data.data
      : Array.isArray(pRes.data)
      ? pRes.data
      : [];

    const penempatan = rawPlacements.map((p) => {
      const status = mapPlacementStatusMentor(p.status);
      const mulai = p.start_date || p.pkl_period?.start_date || "2026-07-01";
      const selesai = p.end_date || p.pkl_period?.end_date || "2026-12-31";
      const base = {
        id: String(p.id),
        placementId: p.id,
        siswaId: String(p.siswa_id),
        perusahaanId: String(p.perusahaan_id),
        mentorId,
        guruNama: p.teacher?.nama || "Guru Pembimbing",
        mulai,
        selesai,
        status,
        siswa: {
          id: String(p.siswa?.id ?? p.siswa_id),
          nama: p.siswa?.nama || "Siswa PKL",
          kelas: p.siswa?.jurusan || "XII",
          nisn: p.siswa?.nis || "-",
          foto: p.siswa?.foto || "",
        },
        attendanceSummary: p.attendance_summary || { hadir: 0, sakit: 0, izin: 0, alpha: 0 },
        pendingJournalsCount: p.pending_journals_count ?? 0,
      };
      return { ...base, terkunci: isLocked(base) };
    });

    const prev = getMentorStore(mentorId) || { jurnal: [], absensi: [], nilai: {}, laporan: [] };
    setMentorStore(mentorId, {
      penempatan,
      jurnal: prev.jurnal || [],
      absensi: prev.absensi || [],
      nilai: prev.nilai || {},
      laporan: prev.laporan || [],
    });
    notifyMentor();

    // Tahap 2: Ambil detail jurnal, project, absensi, izin, pulang cepat, dan nilai secara bertahap
    const [jRes, prRes, aRes, lvRes, elRes, nRes, repRes] = await Promise.all([
      api("/api/mentor/journals").catch(() => ({ ok: false })),
      api("/api/mentor/projects").catch(() => ({ ok: false })),
      api("/api/mentor/attendance").catch(() => ({ ok: false })),
      api("/api/mentor/leave-requests").catch(() => ({ ok: false })),
      api("/api/mentor/early-leave-requests").catch(() => ({ ok: false })),
      api("/api/mentor/assessments").catch(() => ({ ok: false })),
      api("/api/mentor/reports").catch(() => ({ ok: false })),
    ]);

    const rawJournals = Array.isArray(jRes?.data?.data)
      ? jRes.data.data
      : Array.isArray(jRes?.data)
      ? jRes.data
      : [];
    const rawProjects = Array.isArray(prRes?.data?.data)
      ? prRes.data.data
      : Array.isArray(prRes?.data)
      ? prRes.data
      : [];
    const rawAttendance = Array.isArray(aRes?.data?.data)
      ? aRes.data.data
      : Array.isArray(aRes?.data)
      ? aRes.data
      : [];
    const rawLeaves = Array.isArray(lvRes?.data?.data)
      ? lvRes.data.data
      : Array.isArray(lvRes?.data)
      ? lvRes.data
      : [];
    const rawEarlyLeaves = Array.isArray(elRes?.data?.data)
      ? elRes.data.data
      : Array.isArray(elRes?.data)
      ? elRes.data
      : [];
    const rawAssessments = Array.isArray(nRes?.data?.data)
      ? nRes.data.data
      : Array.isArray(nRes?.data)
      ? nRes.data
      : [];

    const pMap = new Map(penempatan.map((p) => [p.id, p]));

    const harian = rawJournals
      .filter((j) => pMap.has(String(j.placement_id)))
      .map((j) => ({
        id: String(j.id),
        rawId: j.id,
        penempatanId: String(j.placement_id),
        tipe: "harian",
        tanggal: j.local_date || j.journal_date || todayISO(),
        uraian: j.description || "",
        status: (j.status || j.review_status || j.latest_review?.decision) === "approved" ? "Disetujui" : "Menunggu",
        catatanMentor: j.latest_review?.comment || j.review_comment || "",
        updatedAt: j.updated_at || nowStamp(),
        disetujuiPada: j.verified_at || j.latest_review?.reviewed_at || j.reviewed_at || null,
        penempatan: pMap.get(String(j.placement_id)),
      }));

    const project = rawProjects
      .filter((pr) => pMap.has(String(pr.placement_id)))
      .flatMap((pr) => {
        const updates = Array.isArray(pr.updates) && pr.updates.length > 0 ? pr.updates : [pr];
        return updates.map((u, idx) => ({
          id: String(u.id ?? `${pr.id}-${idx}`),
          rawId: u.id ?? pr.id,
        projectId: pr.id,
          penempatanId: String(pr.placement_id),
          tipe: "project",
          tanggal: u.local_date || pr.start_date || todayISO(),
          namaProject: pr.title || "Proyek PKL",
          perencanaan: pr.description || "-",
          catatanInstruktur: u.mentor_comment || "-",
          pelaksanaan: u.progress_notes || u.description || pr.description || "",
          fotos: Array.isArray(u.attachments)
            ? u.attachments.map((att) => ({
                id: String(att.id),
                url: att.url || `/api/files/${att.id}`,
              }))
            : [],
          status: (u.status || u.review_status || u.latest_review?.decision || pr.review_status || pr.status) === "approved" || pr.status === "completed" ? "Disetujui" : "Menunggu",
          catatanMentor: u.latest_review?.comment || u.review_comment || "",
          updatedAt: u.updated_at || pr.updated_at || nowStamp(),
          disetujuiPada: u.verified_at || u.latest_review?.reviewed_at || u.reviewed_at || null,
          penempatan: pMap.get(String(pr.placement_id)),
        }));
      });

    const jurnal = [...harian, ...project].sort((a, b) =>
      String(b.tanggal).localeCompare(String(a.tanggal))
    );

    const leaveByKey = new Map();
    rawLeaves.forEach((lv) => {
      const pid = String(lv.placement_id);
      const tgl = String(lv.local_date || "").slice(0, 10);
      if (pid && tgl) leaveByKey.set(`${pid}|${tgl}`, lv);
    });

    const earlyByKey = new Map();
    rawEarlyLeaves.forEach((el) => {
      const pid = String(el.placement_id);
      const tgl = String(el.date || "").slice(0, 10);
      if (pid && tgl) earlyByKey.set(`${pid}|${tgl}`, el);
    });

    const absensiByKey = new Map();

    rawAttendance
      .filter((a) => pMap.has(String(a.placement_id)))
      .forEach((a) => {
        const pid = String(a.placement_id);
        const tanggal = String(a.local_date || a.attendance_date || todayISO()).slice(0, 10);
        const ds = String(a.daily_status || "").toLowerCase();
        const lv = leaveByKey.get(`${pid}|${tanggal}`);
        const el = earlyByKey.get(`${pid}|${tanggal}`);

        let status = "HADIR";
        if (ds === "absent") status = "ALPA";
        else if (ds === "leave") status = lv?.category === "sick" ? "SAKIT" : "IZIN";

        const rawNote = String(a.mentor_note || "");
        const isRejected = rawNote.startsWith("[Ditolak]");
        const verifikasi =
          a.review_status === "validated"
            ? "Terverifikasi"
            : a.review_status === "corrected"
              ? "Dikoreksi Mentor"
              : isRejected
                ? "Ditolak Mentor"
                : "Menunggu Verifikasi";

        absensiByKey.set(`${pid}|${tanggal}`, {
          id: a.id,
          penempatanId: pid,
          tanggal,
          status,
          time: a.check_in?.timestamp ? formatJam(a.check_in.timestamp) : "-",
          hasCheckIn: Boolean(a.check_in?.timestamp),
          checkOutTime: a.check_out?.timestamp ? formatJam(a.check_out.timestamp) : null,
          checkInStatus: a.check_in?.status || null,
          checkoutStatus: a.checkout_status || null,
          lateMinutes: Number(a.late_minutes || 0),
          checkoutLateMinutes: Number(a.checkout_late_minutes || 0),
          checkInGps: a.check_in
            ? {
                lat: a.check_in.latitude,
                lng: a.check_in.longitude,
                distanceMeters: a.check_in.distance_meters,
              }
            : null,
          checkOutGps: a.check_out
            ? {
                lat: a.check_out.latitude,
                lng: a.check_out.longitude,
                distanceMeters: a.check_out.distance_meters,
              }
            : null,
          photo: a.photo_url || (a.evidence_id ? `/api/files/${a.evidence_id}` : null),
          checkOutPhoto:
            a.checkout_photo_url ||
            (a.checkout_evidence_id ? `/api/files/${a.checkout_evidence_id}` : null),
          reviewStatus: a.review_status || "pending",
          reviewedAt: a.reviewed_at || null,
          verifikasi,
          note: rawNote,
          leaveRequest: lv
            ? {
                id: lv.id,
                category: lv.category,
                reason: lv.reason,
                status: lv.status,
                decisionReason: lv.decision_reason || "",
                evidenceUrl:
                  lv.evidence?.url || (lv.evidence_id ? `/api/files/${lv.evidence_id}` : null),
              }
            : null,
          earlyLeaveRequest: el
            ? {
                id: el.id,
                requestedTime: el.requested_time,
                reason: el.reason,
                status: el.status,
                decisionReason: el.decision_reason || "",
              }
            : null,
        });
      });

    rawLeaves
      .filter((lv) => pMap.has(String(lv.placement_id)))
      .forEach((lv) => {
        const pid = String(lv.placement_id);
        const tanggal = String(lv.local_date || "").slice(0, 10);
        const key = `${pid}|${tanggal}`;
        if (absensiByKey.has(key)) return;

        const status = lv.category === "sick" ? "SAKIT" : "IZIN";
        const verifikasi =
          lv.status === "approved"
            ? "Disetujui Mentor"
            : lv.status === "rejected"
              ? "Ditolak Mentor"
              : "Menunggu Persetujuan";

        absensiByKey.set(key, {
          id: null,
          penempatanId: pid,
          tanggal,
          status,
          time: "-",
          checkOutTime: null,
          checkInStatus: null,
          checkoutStatus: null,
          checkInGps: null,
          checkOutGps: null,
          photo: lv.evidence?.url || (lv.evidence_id ? `/api/files/${lv.evidence_id}` : null),
          checkOutPhoto: null,
          reviewStatus: lv.status === "approved" ? "validated" : "pending",
          reviewedAt: lv.decision_at || null,
          verifikasi,
          note: lv.reason || "",
          leaveRequest: {
            id: lv.id,
            category: lv.category,
            reason: lv.reason,
            status: lv.status,
            decisionReason: lv.decision_reason || "",
            evidenceUrl:
              lv.evidence?.url || (lv.evidence_id ? `/api/files/${lv.evidence_id}` : null),
          },
          earlyLeaveRequest: null,
        });
      });

    const absensi = Array.from(absensiByKey.values()).sort((a, b) =>
      String(b.tanggal).localeCompare(String(a.tanggal))
    );

    const nilaiMap = {};
    for (const asmt of rawAssessments) {
      const pid = String(asmt.placement_id);
      const scores = Array.isArray(asmt.scores) ? asmt.scores : [];
      const tech = scores.find((s) => s.category === "technical");
      const att = scores.find((s) => s.category === "attitude");
      let parsedDetail = null;
      if (att?.comment && att.comment.startsWith("{")) {
        try {
          parsedDetail = JSON.parse(att.comment);
        } catch {
          /* abaikan */
        }
      }
      const hasAny = tech || att;
      nilaiMap[pid] = {
        assessmentId: asmt.id,
        disiplin: parsedDetail?.disiplin ?? (att ? att.score : ""),
        kompetensi: tech ? tech.score : "",
        komunikasi: parsedDetail?.komunikasi ?? (att ? att.score : ""),
        dinilaiPada: hasAny ? (tech?.submitted_at || att?.submitted_at || asmt.updated_at || nowStamp()) : null,
        direvisiPada: asmt.status === "finalized" ? (asmt.finalized_at || nowStamp()) : null,
        nilaiAwal: null,
        log: scores.map((sc) => ({
          id: String(sc.id),
          oleh: sc.evaluator?.name || "Mentor Industri",
          waktu: sc.submitted_at || sc.updated_at || nowStamp(),
          perubahan: [
            sc.category === "technical"
              ? `Kompetensi Teknis: ${sc.score}`
              : `Disiplin & Komunikasi: ${sc.score}`,
          ],
        })),
      };
    }

    const rawReports = Array.isArray(repRes?.data?.data) ? repRes.data.data : [];
    const laporan = rawReports.map((r) => ({
      ...r,
      rekomendasi: r.rekomendasiText || r.rekomendasi?.catatan || r.rekomendasi?.jenis || "",
    }));

    setMentorStore(mentorId, { penempatan, jurnal, absensi, nilai: nilaiMap, laporan });
    notifyMentor();
    return true;
  })().finally(() => {
    inflightSync.delete(mentorId);
  });

  inflightSync.set(mentorId, task);
  return task;
}

export function useMentorLiveSync(mentorId) {
  const [rev, setRev] = useState(0);

  useEffect(() => {
    if (!mentorId) return undefined;
    const onChange = () => setRev((r) => r + 1);
    window.addEventListener("mentor-data-changed", onChange);
    window.addEventListener("sipkl-auth", onChange);
    if (isDbMentor(mentorId)) {
      syncMentorFromApi(mentorId);
    }
    return () => {
      window.removeEventListener("mentor-data-changed", onChange);
      window.removeEventListener("sipkl-auth", onChange);
    };
  }, [mentorId]);

  return rev;
}

export function listPenempatan(mentorId) {
  if (isDbMentor(mentorId)) {
    return getMentorStore(mentorId)?.penempatan || [];
  }
  return db()
    .penempatan.filter((p) => p.mentorId === mentorId)
    .map((p) => ({
      ...p,
      siswa: db().siswa.find((s) => s.id === p.siswaId),
      terkunci: isLocked(p),
    }))
    .sort(
      (a, b) =>
        Number(a.terkunci) - Number(b.terkunci) ||
        a.siswa.nama.localeCompare(b.siswa.nama),
    );
}

/* ============================== JURNAL ============================== */

export function listJurnal(mentorId) {
  if (isDbMentor(mentorId)) return getMentorStore(mentorId)?.jurnal || [];
  const mine = new Map(listPenempatan(mentorId).map((p) => [p.id, p]));
  const tag = (arr, tipe) =>
    arr
      .filter((j) => mine.has(j.penempatanId))
      .map((j) => ({ ...j, tipe, penempatan: mine.get(j.penempatanId) }));
  return [
    ...tag(db().jurnalHarian, "harian"),
    ...tag(db().jurnalProject, "project"),
  ].sort((a, b) => b.tanggal.localeCompare(a.tanggal));
}

export function countJurnalMenunggu(mentorId, penempatanId) {
  if (isDbMentor(mentorId)) {
    const store = getMentorStore(mentorId);
    if (!store) return 0;
    if (store.jurnal.length > 0) {
      return store.jurnal.filter(
        (j) => j.status === "Menunggu" && !j.penempatan?.terkunci && (!penempatanId || j.penempatanId === penempatanId)
      ).length;
    }
    return store.penempatan
      .filter((p) => !p.terkunci && (!penempatanId || p.id === penempatanId))
      .reduce((sum, p) => sum + (p.pendingJournalsCount || 0), 0);
  }
  return listJurnal(mentorId).filter(
    (j) =>
      j.status === "Menunggu" &&
      !j.penempatan.terkunci &&
      (!penempatanId || j.penempatanId === penempatanId),
  ).length;
}

// Aturan: hanya bisa DISETUJUI (tidak ada penolakan). Begitu disetujui, jurnal terkunci permanen.
// `versi` = updatedAt yang dilihat mentor; kalau siswa baru saja mengubah jurnal, persetujuan ditolak.
export async function bulkApproveJurnal(mentorId, items) {
  if (!Array.isArray(items) || items.length === 0) {
    return { ok: true, berhasil: 0, gagal: 0 };
  }
  if (isDbMentor(mentorId)) {
    const store = getMentorStore(mentorId);
    let berhasil = 0;
    let gagal = 0;
    const harianItems = items.filter((x) => x.tipe === "harian");
    const projectItems = items.filter((x) => x.tipe !== "harian");

    if (harianItems.length > 0) {
      const journalIds = harianItems
        .map((x) => Number(x.rawId || x.id))
        .filter((n) => Number.isInteger(n) && n > 0);

      const res = await api("/api/mentor/journals/bulk-review", {
        method: "POST",
        body: {
          journal_ids: journalIds,
          decision: "approved",
          comment: null,
        },
      });

      if (res.ok && Array.isArray(res.data?.data?.results)) {
        for (const r of res.data.data.results) {
          const target = store?.jurnal.find(
            (j) => j.tipe === "harian" && Number(j.rawId || j.id) === Number(r.journal_id),
          );
          if (r.success || r.message === "Already approved") {
            if (target && target.status !== "Disetujui") {
              target.status = "Disetujui";
              target.disetujuiPada = nowStamp();
              if (target.penempatan && target.penempatan.pendingJournalsCount > 0) {
                target.penempatan.pendingJournalsCount -= 1;
              }
            }
            if (r.success) berhasil += 1;
          } else {
            gagal += 1;
          }
        }
      } else {
        for (const item of harianItems) {
          const single = await approveJurnal(mentorId, {
            tipe: item.tipe,
            id: item.id,
            catatan: "",
            versi: item.updatedAt,
          });
          if (single.ok) berhasil += 1;
          else gagal += 1;
        }
      }
    }

    for (const item of projectItems) {
      const single = await approveJurnal(mentorId, {
        tipe: item.tipe,
        id: item.id,
        catatan: "",
        versi: item.updatedAt,
      });
      if (single.ok) berhasil += 1;
      else gagal += 1;
    }

    if (store) setMentorStore(mentorId, store);
    notifyMentor();
    return { ok: gagal === 0, berhasil, gagal };
  }

  let berhasil = 0;
  let gagal = 0;
  for (const item of items) {
    const res = await approveJurnal(mentorId, {
      tipe: item.tipe,
      id: item.id,
      catatan: "",
      versi: item.updatedAt,
    });
    if (res.ok) berhasil += 1;
    else gagal += 1;
  }
  return { ok: gagal === 0, berhasil, gagal };
}

export async function approveJurnal(mentorId, { tipe, id, catatan, versi }) {
  if (isDbMentor(mentorId)) {
    const store = getMentorStore(mentorId);
    const j = store?.jurnal.find((x) => x.id === String(id) && x.tipe === tipe);
    if (!j) return { ok: false, reason: "notfound" };
    if (j.status === "Disetujui") return { ok: false, reason: "already" };
    if (j.penempatan?.terkunci) return { ok: false, reason: "locked" };

    const endpoint =
      tipe === "project"
        ? `/api/mentor/projects/${j.projectId || j.rawId || id}/review`
        : `/api/mentor/journals/${j.rawId || id}/review`;
    const res = await api(endpoint, {
      method: "POST",
      body: {
        decision: "approved",
        comment: String(catatan || "").trim() || null,
      },
    });
    if (!res.ok) return { ok: false, reason: res.status === 409 ? "already" : "forbidden" };

    if (tipe === "project") {
      const targetProjId = j.projectId || j.rawId || id;
      store?.jurnal
        .filter((x) => x.tipe === "project" && String(x.projectId || x.rawId || x.id) === String(targetProjId))
        .forEach((x) => {
          x.status = "Disetujui";
          x.catatanMentor = String(catatan || "").trim();
          x.disetujuiPada = nowStamp();
        });
    }
    j.status = "Disetujui";
    j.catatanMentor = String(catatan || "").trim();
    j.disetujuiPada = nowStamp();
    if (j.penempatan && j.penempatan.pendingJournalsCount > 0) j.penempatan.pendingJournalsCount -= 1;
    setMentorStore(mentorId, store);
    notifyMentor();
    return { ok: true };
  }
  const list = tipe === "project" ? db().jurnalProject : db().jurnalHarian;
  const j = list.find((x) => x.id === id);
  if (!j) return { ok: false, reason: "notfound" };
  const p = own(mentorId, j.penempatanId);
  if (!p) return { ok: false, reason: "forbidden" };
  if (j.status === "Disetujui") return { ok: false, reason: "already" };
  if (isLocked(p)) return { ok: false, reason: "locked" };
  if (versi && j.updatedAt !== versi) return { ok: false, reason: "changed" };

  j.status = "Disetujui";
  j.catatanMentor = String(catatan || "").trim();
  j.disetujuiPada = nowStamp();
  j.disetujuiOleh = mentorId;
  commit();
  return { ok: true };
}

/* ============================== ABSENSI (hanya baca) ============================== */

export function listAbsensi(mentorId, penempatanId) {
  if (isDbMentor(mentorId)) {
    const store = getMentorStore(mentorId);
    if (!store) return [];
    const rows = store.absensi.filter((a) => a.penempatanId === penempatanId);
    if (rows.length > 0) return rows;
    const p = store.penempatan.find((x) => x.id === penempatanId);
    if (!p?.attendanceSummary) return [];
    const s = p.attendanceSummary;
    return [
      ...Array(s.hadir || 0).fill({ penempatanId, tanggal: todayISO(), status: "HADIR", time: "07:45" }),
      ...Array(s.sakit || 0).fill({ penempatanId, tanggal: todayISO(), status: "SAKIT", time: "07:30" }),
      ...Array(s.izin || 0).fill({ penempatanId, tanggal: todayISO(), status: "IZIN", time: "07:30" }),
      ...Array(s.alpha || 0).fill({ penempatanId, tanggal: todayISO(), status: "ALPA", time: "00:00" }),
    ];
  }
  if (!own(mentorId, penempatanId)) return [];
  return db()
    .absensi.filter((a) => a.penempatanId === penempatanId)
    .sort((a, b) => b.tanggal.localeCompare(a.tanggal));
}

export async function verifyAbsensi(mentorId, { attendanceId, decision, note = "" }) {
  if (!isDbMentor(mentorId) || !attendanceId) {
    return { ok: false, message: "Data absensi tidak valid." };
  }
  const res = await api(`/api/mentor/attendance/${attendanceId}/validate`, {
    method: "PATCH",
    body: {
      decision: decision === "rejected" ? "rejected" : "validated",
      note: String(note || "").trim() || null,
    },
  });
  if (!res.ok) {
    return { ok: false, message: res.data?.message || "Gagal menyimpan verifikasi absensi." };
  }
  await syncMentorFromApi(mentorId, true);
  return { ok: true };
}

export async function verifyAllAbsensi(mentorId, penempatanId = null) {
  if (!isDbMentor(mentorId)) {
    return { ok: false, message: "Sesi mentor tidak valid." };
  }
  const store = getMentorStore(mentorId);
  const targetPid = penempatanId ? String(penempatanId) : null;
  const placementObj = targetPid
    ? store?.penempatan.find((x) => x.id === targetPid)
    : null;

  const res = await api("/api/mentor/attendance/bulk-validate", {
    method: "POST",
    body: placementObj ? { placement_id: placementObj.placementId } : {},
  });
  if (!res.ok) {
    return { ok: false, message: res.data?.message || "Gagal memverifikasi semua absensi." };
  }

  let totalVerified = Number(res.data?.validated_count || 0);

  const activeIds = new Set(
    (store?.penempatan || []).filter((p) => !p.terkunci).map((p) => String(p.id))
  );
  const relevantRows = (store?.absensi || []).filter((a) =>
    targetPid ? a.penempatanId === targetPid : activeIds.has(String(a.penempatanId))
  );

  for (const row of relevantRows) {
    if (row.leaveRequest?.id && row.leaveRequest.status === "pending") {
      const lvRes = await api(`/api/mentor/leave-requests/${row.leaveRequest.id}/decision`, {
        method: "PATCH",
        body: { decision: "approved", decision_reason: "Disetujui oleh mentor." },
      });
      if (lvRes.ok) totalVerified += 1;
    }
    if (row.earlyLeaveRequest?.id && row.earlyLeaveRequest.status === "pending") {
      const elRes = await api(`/api/mentor/early-leave-requests/${row.earlyLeaveRequest.id}/decision`, {
        method: "PATCH",
        body: { decision: "approved", decision_reason: "Pulang cepat disetujui mentor." },
      });
      if (elRes.ok) totalVerified += 1;
    }
  }

  await syncMentorFromApi(mentorId, true);
  return { ok: true, count: totalVerified };
}

export async function decideLeaveMentor(mentorId, { leaveId, decision, reason = "" }) {
  if (!isDbMentor(mentorId) || !leaveId) {
    return { ok: false, message: "Pengajuan izin tidak ditemukan." };
  }
  const cleanReason =
    String(reason || "").trim() ||
    (decision === "approved" ? "Disetujui oleh mentor." : "Ditolak oleh mentor.");
  const res = await api(`/api/mentor/leave-requests/${leaveId}/decision`, {
    method: "PATCH",
    body: {
      decision: decision === "rejected" ? "rejected" : "approved",
      decision_reason: cleanReason,
    },
  });
  if (!res.ok) {
    return { ok: false, message: res.data?.message || "Gagal memproses pengajuan izin." };
  }
  await syncMentorFromApi(mentorId, true);
  return { ok: true };
}

export async function decideEarlyLeaveMentor(mentorId, { earlyLeaveId, decision, reason = "" }) {
  if (!isDbMentor(mentorId) || !earlyLeaveId) {
    return { ok: false, message: "Pengajuan pulang cepat tidak ditemukan." };
  }
  const cleanReason =
    String(reason || "").trim() ||
    (decision === "approved" ? "Pulang cepat disetujui mentor." : "Pulang cepat ditolak mentor.");
  const res = await api(`/api/mentor/early-leave-requests/${earlyLeaveId}/decision`, {
    method: "PATCH",
    body: {
      decision: decision === "rejected" ? "rejected" : "approved",
      decision_reason: cleanReason,
    },
  });
  if (!res.ok) {
    return { ok: false, message: res.data?.message || "Gagal memproses pulang cepat." };
  }
  await syncMentorFromApi(mentorId, true);
  return { ok: true };
}

export function statistikAbsensi(list) {
  const s = { HADIR: 0, SAKIT: 0, IZIN: 0, ALPA: 0 };
  list.forEach((a) => {
    if (s[a.status] !== undefined) s[a.status] += 1;
  });
  return s;
}

/* ============================== NILAI ============================== */

export const NILAI_ERRORS = {
  forbidden: "Kamu tidak punya akses ke siswa ini.",
  locked: "Nilai sudah terkunci dan tidak bisa diubah lagi.",
  range: "Semua nilai harus berupa angka bulat 0 sampai 100.",
  nochange: "Tidak ada perubahan nilai.",
};

const nilaiKosong = () => ({
  disiplin: "",
  kompetensi: "",
  komunikasi: "",
  dinilaiPada: null,
  direvisiPada: null,
  nilaiAwal: null,
  log: [],
});

export function getNilai(mentorId, penempatanId) {
  if (isDbMentor(mentorId)) {
    return getMentorStore(mentorId)?.nilai?.[String(penempatanId)] || nilaiKosong();
  }
  if (!own(mentorId, penempatanId)) return nilaiKosong();
  const raw = db().nilai[penempatanId];
  if (!raw) return nilaiKosong();

  const hasValues =
    raw.disiplin !== "" &&
    raw.disiplin != null &&
    raw.kompetensi !== "" &&
    raw.kompetensi != null &&
    raw.komunikasi !== "" &&
    raw.komunikasi != null;

  // Migrasi data lama: dianggap sudah dinilai tapi belum direvisi
  if (hasValues && !raw.dinilaiPada) {
    const waktuLama =
      raw.log && raw.log.length > 0 ? raw.log[raw.log.length - 1].waktu : null;
    raw.dinilaiPada = waktuLama || nowStamp();
    raw.direvisiPada = null;
    raw.nilaiAwal = raw.nilaiAwal || {
      disiplin: raw.disiplin,
      kompetensi: raw.kompetensi,
      komunikasi: raw.komunikasi,
    };
  }

  return {
    disiplin: raw.disiplin ?? "",
    kompetensi: raw.kompetensi ?? "",
    komunikasi: raw.komunikasi ?? "",
    dinilaiPada: raw.dinilaiPada ?? null,
    direvisiPada: raw.direvisiPada ?? null,
    nilaiAwal: raw.nilaiAwal ?? null,
    log: raw.log ?? [],
  };
}

export async function saveNilai(mentorId, penempatanId, values) {
  if (isDbMentor(mentorId)) {
    const store = getMentorStore(mentorId);
    const p = store?.penempatan.find((x) => x.id === String(penempatanId));
    if (!p) return { ok: false, reason: "forbidden" };
    if (p.terkunci) return { ok: false, reason: "locked" };

    const baru = {};
    for (const { key } of ASPEK_NILAI) {
      const raw = String(values[key] ?? "").trim();
      const n = Number(raw);
      if (raw === "" || !Number.isInteger(n) || n < 0 || n > 100)
        return { ok: false, reason: "range" };
      baru[key] = n;
    }

    let existing = store.nilai?.[String(penempatanId)];
    let assessmentId = existing?.assessmentId;
    if (!assessmentId) {
      const aRes = await api(`/api/mentor/placements/${p.placementId}/assessment`);
      assessmentId = aRes.data?.data?.id;
    }
    if (!assessmentId) return { ok: false, reason: "forbidden" };

    const attitudeAvg = Math.round((baru.disiplin + baru.komunikasi) / 2);
    const putRes = await api(`/api/mentor/assessments/${assessmentId}/scores/industry`, {
      method: "PUT",
      body: {
        technical: {
          score: baru.kompetensi,
          comment: `Kompetensi Teknis: ${baru.kompetensi}`,
        },
        attitude: {
          score: attitudeAvg,
          comment: JSON.stringify({ disiplin: baru.disiplin, komunikasi: baru.komunikasi }),
        },
      },
    });

    if (!putRes.ok) return { ok: false, reason: "locked" };
    await syncMentorFromApi(mentorId, true);
    return { ok: true };
  }
  const p = own(mentorId, penempatanId);
  if (!p) return { ok: false, reason: "forbidden" };
  if (isLocked(p)) return { ok: false, reason: "locked" };

  const lama = getNilai(mentorId, penempatanId);
  if (lama.direvisiPada) {
    return { ok: false, reason: "locked" };
  }

  const baru = {};
  for (const { key } of ASPEK_NILAI) {
    const raw = String(values[key] ?? "").trim();
    const n = Number(raw);
    if (raw === "" || !Number.isInteger(n) || n < 0 || n > 100)
      return { ok: false, reason: "range" };
    baru[key] = n;
  }

  const isFirstTime = !lama.dinilaiPada;
  const now = nowStamp();
  const mentor = db().mentors.find((m) => m.id === mentorId);

  if (isFirstTime) {
    const perubahan = ASPEK_NILAI.map(
      ({ key, label }) => `${label}: ${baru[key]}`,
    );
    db().nilai[penempatanId] = {
      ...baru,
      nilaiAwal: { ...baru },
      dinilaiPada: now,
      direvisiPada: null,
      log: [
        { id: uid(), oleh: mentor?.nama || "Mentor", waktu: now, perubahan },
        ...(lama.log || []),
      ],
    };
  } else {
    const perubahan = ASPEK_NILAI.filter(
      ({ key }) => lama[key] !== baru[key],
    ).map(
      ({ key, label }) =>
        `${label}: ${lama[key] === "" ? "-" : lama[key]} menjadi ${baru[key]}`,
    );
    if (!perubahan.length) return { ok: false, reason: "nochange" };

    db().nilai[penempatanId] = {
      ...baru,
      nilaiAwal: lama.nilaiAwal || {
        disiplin: lama.disiplin,
        kompetensi: lama.kompetensi,
        komunikasi: lama.komunikasi,
      },
      dinilaiPada: lama.dinilaiPada || now,
      direvisiPada: now,
      log: [
        { id: uid(), oleh: mentor?.nama || "Mentor", waktu: now, perubahan },
        ...(lama.log || []),
      ],
    };
  }

  commit();
  return { ok: true };
}

/* ============================== LAPORAN KE GURU ============================== */
// Alur: Mentor melapor -> Guru menghubungi siswa & merekomendasikan -> Admin memutuskan.
// Status: Baru | Perlu data tambahan | Menunggu admin | Disetujui admin | Ditolak admin | Selesai

export const LAPORAN_ERRORS = {
  forbidden: "Kamu tidak punya akses ke siswa ini.",
  locked: "Periode PKL siswa ini sudah selesai.",
  short: `Uraian minimal ${MIN_URAIAN} karakter.`,
  status: "Data tambahan hanya bisa dikirim saat guru memintanya.",
  notfound: "Laporan tidak ditemukan.",
};

export function listLaporan(mentorId) {
  if (isDbMentor(mentorId)) {
    return getMentorStore(mentorId)?.laporan || [];
  }
  return db()
    .laporan.filter((l) => l.mentorId === mentorId)
    .map((l) => {
      const p = db().penempatan.find((x) => x.id === l.penempatanId);
      return {
        ...l,
        siswa: db().siswa.find((s) => s.id === p.siswaId),
        guruNama: p.guruNama,
      };
    })
    .sort((a, b) => b.dibuat.localeCompare(a.dibuat));
}

export async function createLaporan(mentorId, { penempatanId, jenis, uraian }) {
  const teks = String(uraian || "").trim();
  if (teks.length < MIN_URAIAN) return { ok: false, reason: "short" };

  if (isDbMentor(mentorId)) {
    const store = getMentorStore(mentorId);
    const p = store?.penempatan.find((x) => x.id === String(penempatanId));
    if (!p) return { ok: false, reason: "forbidden" };
    if (p.terkunci) return { ok: false, reason: "locked" };

    const res = await api("/api/mentor/reports", {
      method: "POST",
      body: {
        placement_id: p.placementId,
        jenis: jenis === "Penghentian" ? "Penghentian" : "Masalah",
        uraian: teks,
      },
    });
    if (!res.ok) {
      return {
        ok: false,
        reason: res.status === 403 ? "forbidden" : res.status === 422 ? "short" : "error",
        message: res.data?.message || "Gagal mengirim laporan ke guru.",
      };
    }
    await syncMentorFromApi(mentorId, true);
    return { ok: true };
  }

  const p = own(mentorId, penempatanId);
  if (!p) return { ok: false, reason: "forbidden" };
  if (isLocked(p)) return { ok: false, reason: "locked" };

  db().laporan.unshift({
    id: uid(),
    mentorId,
    penempatanId,
    jenis: jenis === "Penghentian" ? "Penghentian" : "Masalah",
    uraian: teks,
    status: "Baru",
    rekomendasi: null,
    catatanGuru: "",
    catatanAdmin: "",
    dibuat: nowStamp(),
  });
  commit();
  return { ok: true };
}

export async function kirimDataTambahan(mentorId, laporanId, teks) {
  const t = String(teks || "").trim();
  if (t.length < 5) return { ok: false, reason: "short" };

  if (isDbMentor(mentorId)) {
    const res = await api(`/api/mentor/reports/${laporanId}/additional-data`, {
      method: "POST",
      body: { teks: t },
    });
    if (!res.ok) {
      return {
        ok: false,
        reason: res.status === 422 ? "status" : "notfound",
        message: res.data?.message || "Gagal mengirim data tambahan.",
      };
    }
    await syncMentorFromApi(mentorId, true);
    return { ok: true };
  }

  const l = db().laporan.find(
    (x) => x.id === laporanId && x.mentorId === mentorId,
  );
  if (!l) return { ok: false, reason: "notfound" };
  if (l.status !== "Perlu data tambahan")
    return { ok: false, reason: "status" };
  l.uraian += `\n[Data tambahan] ${t}`;
  l.status = "Baru";
  l.catatanGuru = "";
  commit();
  return { ok: true };
}

// HANYA UNTUK DEVELOPMENT: meniru tindakan guru/admin supaya tampilan tiap status bisa dicoba.
// Bagian guru dan admin dikerjakan orang lain; hapus fungsi ini kalau mereka sudah tersambung.
export function devSetStatusLaporan(laporanId, status) {
  const l = db().laporan.find((x) => x.id === laporanId);
  if (!l) return;
  l.status = status;
  if (status === "Perlu data tambahan")
    l.catatanGuru = "Mohon jelaskan kronologinya lebih rinci.";
  if (status === "Menunggu admin") {
    l.rekomendasi = "Setuju";
    l.catatanGuru = "Sudah menghubungi siswa dan keterangannya sesuai.";
  }
  if (["Disetujui admin", "Ditolak admin", "Selesai"].includes(status))
    l.catatanAdmin = "Keputusan hasil simulasi.";
  commit();
}

export async function fetchApiLaravel(endpoint) {
  try {
    if (typeof fetch !== "function") return { ok: false, data: null };
    const headers = {
      Accept: "application/json",
      "X-Requested-With": "XMLHttpRequest",
    };
    const token =
      localStorage.getItem("sipkl_token") ||
      localStorage.getItem("auth_token") ||
      sessionStorage.getItem("sipkl_token");
    if (token) headers.Authorization = `Bearer ${token}`;
    const res = await fetch(endpoint, {
      method: "GET",
      credentials: "same-origin",
      headers,
    });
    if (!res.ok) return { ok: false, data: null };
    const data = await res.json().catch(() => null);
    return { ok: true, data };
  } catch {
    return { ok: false, data: null };
  }
}

export async function pullJurnalAbsensiMentorDariApi(mentorId) {
  if (!mentorId) return false;
  return syncMentorFromApi(mentorId, true);
}
