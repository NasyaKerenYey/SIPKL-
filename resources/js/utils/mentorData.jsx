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

export function updateMentorKontak(mentorId, telepon) {
  const m = db().mentors.find((x) => x.id === mentorId);
  if (!m || m.aktif === false) return { ok: false, reason: "notfound" };
  const clean = String(telepon ?? "").trim();
  if (!/^(\+62|62|0)8\d{7,11}$/.test(clean.replace(/[\s-]/g, "")))
    return { ok: false, reason: "invalid" };
  m.telepon = clean;
  if (!commit()) return { ok: false, reason: "storage" };
  return { ok: true };
}

export function updateMentorFoto(mentorId, dataUrl) {
  const m = db().mentors.find((x) => x.id === mentorId);
  if (!m || m.aktif === false) return { ok: false, reason: "notfound" };
  if (typeof dataUrl !== "string" || !dataUrl.startsWith("data:image/"))
    return { ok: false, reason: "invalid" };
  m.foto = dataUrl;
  if (!commit()) return { ok: false, reason: "storage" };
  return { ok: true };
}

export function ubahPasswordMentor(mentorId, passwordLama, passwordBaru) {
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

export function listPenempatan(mentorId) {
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
  return listJurnal(mentorId).filter(
    (j) =>
      j.status === "Menunggu" &&
      !j.penempatan.terkunci &&
      (!penempatanId || j.penempatanId === penempatanId),
  ).length;
}

// Aturan: hanya bisa DISETUJUI (tidak ada penolakan). Begitu disetujui, jurnal terkunci permanen.
// `versi` = updatedAt yang dilihat mentor; kalau siswa baru saja mengubah jurnal, persetujuan ditolak.
export function approveJurnal(mentorId, { tipe, id, catatan, versi }) {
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
  if (!own(mentorId, penempatanId)) return [];
  return db()
    .absensi.filter((a) => a.penempatanId === penempatanId)
    .sort((a, b) => b.tanggal.localeCompare(a.tanggal));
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

export function saveNilai(mentorId, penempatanId, values) {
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

export function createLaporan(mentorId, { penempatanId, jenis, uraian }) {
  const p = own(mentorId, penempatanId);
  if (!p) return { ok: false, reason: "forbidden" };
  if (isLocked(p)) return { ok: false, reason: "locked" };
  const teks = String(uraian || "").trim();
  if (teks.length < MIN_URAIAN) return { ok: false, reason: "short" };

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

export function kirimDataTambahan(mentorId, laporanId, teks) {
  const l = db().laporan.find(
    (x) => x.id === laporanId && x.mentorId === mentorId,
  );
  if (!l) return { ok: false, reason: "notfound" };
  if (l.status !== "Perlu data tambahan")
    return { ok: false, reason: "status" };
  const t = String(teks || "").trim();
  if (t.length < 5) return { ok: false, reason: "short" };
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
