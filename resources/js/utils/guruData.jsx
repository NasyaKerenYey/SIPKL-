// Data mock guru pembimbing (disimpan di localStorage), pola sama dengan mentorData.jsx.
// Saat backend (folder /server) siap, ganti isi fungsi-fungsi export di bawah dengan pemanggilan API.
// Nama fungsi dan bentuk return sengaja dibuat stabil supaya halaman tidak perlu diubah.

const K_AKUN = "sipkl_guru_akun";
const K_LAPORAN = "sipkl_guru_laporan";

const read = (key, fallback) => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
};
const write = (key, value) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* penyimpanan penuh / diblokir: abaikan */
  }
};
const notify = () => window.dispatchEvent(new Event("guru-data-changed"));
const now = () => new Date().toISOString();
const minLen = (t) => (t || "").trim().length >= 10; // aturan sama dengan form laporan mentor (min. 10 karakter)

/* ---------------------------------- AKUN ---------------------------------- */
// CATATAN: password plaintext hanya untuk mock. Di server wajib di-hash (bcrypt/argon2).
const AKUN_SEED = [
  {
    id: "g1",
    nama: "Ibu Budiarti, M.Pd.",
    nip: "198503122010012005",
    email: "budiarti@smkn2-pekanbaru.sch.id",
    telp: "+62 812-3456-7890",
    mapel: "Rekayasa Perangkat Lunak",
    password: "guru12345",
    aktif: true,
    passwordSementara: false,
  },
  {
    // Akun ini sengaja belum punya siswa & password sementara, untuk menguji tampilan kosong dan wajib ganti password.
    id: "g2",
    nama: "Bpk. Budi Santoso, S.Kom.",
    nip: "198811052012011003",
    email: "budi@smkn2-pekanbaru.sch.id",
    telp: "+62 813-9876-5432",
    mapel: "Teknik Komputer dan Jaringan",
    password: "sementara1",
    aktif: true,
    passwordSementara: true,
  },
];
export const loadAkun = () => read(K_AKUN, AKUN_SEED);
export const saveAkun = (list) => write(K_AKUN, list);

/* ---------------------------------- SISWA --------------------------------- */
// Relasi: guru (1) -> siswa (N) lewat guruId. Siswa -> perusahaan + mentor lewat penempatan.
const NETVIRO = {
  nama: "PT Netviro",
  alamat: "Jl. Tamtama No.38",
  kota: "Pekanbaru, Riau",
};
const SUMJAR = {
  nama: "PT Sumatera Jaringan",
  alamat: "Jl. Arifin Ahmad No.8",
  kota: "Pekanbaru, Riau",
};
const M_FAUZI = { nama: "Bpk. Ahmad Fauzi, S.T.", telp: "+62 813-1111-2222" };
const M_DONI = { nama: "Bpk. Doni Pratama, S.Kom.", telp: "+62 852-7777-8888" };

const SISWA = [
  {
    id: "s1",
    nama: "Nasyava Ivana",
    nisn: "0054839201",
    kelas: "XII RPL 1",
    guruId: "g1",
    perusahaan: NETVIRO,
    mentor: M_FAUZI,
    periode: { mulai: "2026-07-16", selesai: "2026-12-31" },
    status: "Aktif",
  },
  {
    id: "s2",
    nama: "Raka Pratama",
    nisn: "0054839202",
    kelas: "XII RPL 1",
    guruId: "g1",
    perusahaan: NETVIRO,
    mentor: M_FAUZI,
    periode: { mulai: "2026-07-16", selesai: "2026-12-31" },
    status: "Aktif",
  },
  {
    id: "s3",
    nama: "Dinda Safitri",
    nisn: "0054839203",
    kelas: "XII RPL 2",
    guruId: "g1",
    perusahaan: SUMJAR,
    mentor: M_DONI,
    periode: { mulai: "2026-07-16", selesai: "2026-12-31" },
    status: "Aktif",
  },
  {
    id: "s4",
    nama: "Fajar Ramadhan",
    nisn: "0054839204",
    kelas: "XII TKJ 1",
    guruId: "g1",
    perusahaan: NETVIRO,
    mentor: M_FAUZI,
    periode: { mulai: "2026-01-05", selesai: "2026-06-30" },
    status: "Selesai",
  },
  {
    id: "s5",
    nama: "Bagas Wicaksono",
    nisn: "0054839205",
    kelas: "XII TKJ 1",
    guruId: "g1",
    perusahaan: SUMJAR,
    mentor: M_DONI,
    periode: { mulai: "2026-07-16", selesai: "2026-12-31" },
    status: "Dihentikan",
  },
];

export function progressPkl(periode, status) {
  const label = status === "Aktif" ? "Berlangsung" : status;
  if (status === "Selesai") return { persen: 100, label };
  const mulai = new Date(periode.mulai).getTime();
  const selesai = new Date(periode.selesai).getTime();
  const persen = Math.round(
    Math.min(1, Math.max(0, (Date.now() - mulai) / (selesai - mulai))) * 100,
  );
  return { persen, label };
}

/* -------------------------------- MONITORING ------------------------------- */
const HARI = ["2026-11-16", "2026-11-17", "2026-11-18", "2026-11-19"];
const POLA_ABSEN = {
  s1: ["Tepat Waktu", "Tepat Waktu", "Sakit (Sah)", "Tepat Waktu"],
  s2: ["Tepat Waktu", "Terlambat", "Izin (Sah)", "Alpa"],
  s3: ["Tepat Waktu", "Tepat Waktu", "Tepat Waktu", "Terlambat"],
  s4: [],
  s5: ["Alpa", "Alpa", "Alpa", "Alpa"],
};
function bangunAbsensi(siswaId) {
  const riwayat = (POLA_ABSEN[siswaId] || []).map((status, i) => {
    const hadir = status === "Tepat Waktu" || status === "Terlambat";
    return {
      tanggal: HARI[i],
      masuk: hadir ? (status === "Terlambat" ? "08:14" : "07:46") : "-",
      pulang: hadir ? "16:00" : "-",
      status,
    };
  });
  const hitung = (s) => riwayat.filter((r) => r.status === s).length;
  return {
    riwayat,
    // "hadir" mencakup yang terlambat, sama seperti rekap di halaman mentor.
    ringkasan: {
      hadir: hitung("Tepat Waktu") + hitung("Terlambat"),
      terlambat: hitung("Terlambat"),
      sakit: hitung("Sakit (Sah)"),
      izin: hitung("Izin (Sah)"),
      alpa: hitung("Alpa"),
    },
  };
}

const JURNAL = {
  s1: {
    disetujui: 24,
    menunggu: 3,
    terbaru: [
      {
        tanggal: "2026-11-19",
        kegiatan: "Membuat halaman dashboard dengan React dan Tailwind.",
        status: "Menunggu",
      },
      {
        tanggal: "2026-11-18",
        kegiatan: "Integrasi API autentikasi dan perbaikan bug login.",
        status: "Menunggu",
      },
      {
        tanggal: "2026-11-17",
        kegiatan: "Rapat evaluasi sprint bersama tim developer.",
        status: "Menunggu",
      },
      {
        tanggal: "2026-11-13",
        kegiatan: "Pengujian fitur form pendaftaran.",
        status: "Disetujui",
      },
    ],
  },
  s2: {
    disetujui: 18,
    menunggu: 2,
    terbaru: [
      {
        tanggal: "2026-11-19",
        kegiatan: "Membantu pembuatan komponen tabel data.",
        status: "Menunggu",
      },
      {
        tanggal: "2026-11-17",
        kegiatan: "Dokumentasi endpoint API internal.",
        status: "Menunggu",
      },
      {
        tanggal: "2026-11-13",
        kegiatan: "Perbaikan tampilan halaman profil.",
        status: "Disetujui",
      },
    ],
  },
  s3: {
    disetujui: 20,
    menunggu: 0,
    terbaru: [
      {
        tanggal: "2026-11-19",
        kegiatan: "Konfigurasi VLAN pada switch distribusi.",
        status: "Disetujui",
      },
    ],
  },
  s4: {
    disetujui: 62,
    menunggu: 0,
    terbaru: [
      {
        tanggal: "2026-06-30",
        kegiatan: "Serah terima pekerjaan dan presentasi hasil PKL.",
        status: "Disetujui",
      },
    ],
  },
  s5: {
    disetujui: 8,
    menunggu: 0,
    terbaru: [
      {
        tanggal: "2026-10-02",
        kegiatan: "Pemasangan access point.",
        status: "Disetujui",
      },
    ],
  },
};

// ASPEK_NILAI hanya contoh. Samakan dengan aspek penilaian yang dipakai di MentorNilai.jsx.
export const ASPEK_NILAI = [
  "Disiplin",
  "Tanggung Jawab",
  "Keterampilan Teknis",
  "Komunikasi",
  "Kerja Sama",
];
const aspek = (arr) => arr.map((nilai, i) => ({ nama: ASPEK_NILAI[i], nilai }));
const NILAI = {
  s1: { status: "Belum Diisi", aspek: [], revisi: 0 },
  s2: { status: "Belum Diisi", aspek: [], revisi: 0 },
  s3: {
    status: "Disimpan Mentor",
    revisi: 0,
    aspek: aspek([88, 90, 85, 87, 92]),
  },
  s4: { status: "Final Admin", revisi: 1, aspek: aspek([92, 90, 88, 85, 90]) },
  s5: { status: "Belum Diisi", aspek: [], revisi: 0 },
};
export function hitungNilai(daftarAspek) {
  if (!daftarAspek || !daftarAspek.length) return null;
  const rata =
    daftarAspek.reduce((a, b) => a + b.nilai, 0) / daftarAspek.length;
  // Batas predikat adalah asumsi. Sesuaikan dengan ketentuan sekolah.
  const predikat = rata >= 90 ? "A" : rata >= 80 ? "B" : rata >= 70 ? "C" : "D";
  return { rata: Math.round(rata * 10) / 10, predikat };
}

function perkaya(s) {
  const absensi = bangunAbsensi(s.id);
  const jurnal = JURNAL[s.id] || { disetujui: 0, menunggu: 0, terbaru: [] };
  const nilai = NILAI[s.id] || { status: "Belum Diisi", aspek: [], revisi: 0 };
  const perhatian = [];
  if (s.status === "Aktif") {
    if (absensi.ringkasan.alpa > 0)
      perhatian.push(`${absensi.ringkasan.alpa}x alpa`);
    if (absensi.ringkasan.terlambat >= 2)
      perhatian.push(`${absensi.ringkasan.terlambat}x terlambat`);
    if (jurnal.menunggu >= 3)
      perhatian.push(`${jurnal.menunggu} jurnal belum diverifikasi`);
  }
  return {
    ...s,
    absensi,
    jurnal,
    nilai,
    perhatian,
    progress: progressPkl(s.periode, s.status),
  };
}

/* Hanya siswa milik guru yang login yang boleh dibaca. */
export const getSiswaGuru = (guruId) =>
  SISWA.filter((s) => s.guruId === guruId).map(perkaya);
export const getSiswaById = (guruId, siswaId) => {
  const s = SISWA.find((x) => x.id === siswaId && x.guruId === guruId);
  return s ? perkaya(s) : null;
};

/* --------------------------------- LAPORAN --------------------------------- */
// Alur status (dari flow mentor):
// Baru -> (guru hubungi siswa) -> [Perlu data tambahan -> mentor kirim -> Baru] -> Menunggu admin -> Disetujui / Ditolak / Selesai (oleh admin)
export const STATUS_KEPUTUSAN = ["Disetujui", "Ditolak", "Selesai"];
export const REKOMENDASI = [
  { value: "Setujui", label: "Mendukung laporan mentor" },
  { value: "Tolak", label: "Tidak mendukung laporan mentor" },
  { value: "Pantau", label: "Perlu dipantau lebih dulu" },
];

const LAPORAN_SEED = [
  {
    id: "l1",
    siswaId: "s2",
    jenis: "Masalah",
    status: "Baru",
    tanggal: "2026-11-19T09:12:00.000Z",
    mentorNama: M_FAUZI.nama,
    uraian:
      "Siswa terlambat satu kali dan satu hari tidak hadir tanpa keterangan dalam minggu ini. Sudah diingatkan secara lisan namun belum ada perubahan.",
    permintaanData: null,
    rekomendasi: null,
    timeline: [
      {
        waktu: "2026-11-19T09:12:00.000Z",
        oleh: "Mentor",
        tipe: "laporan",
        teks: "Laporan Masalah dikirim ke guru pembimbing.",
      },
    ],
  },
  {
    id: "l2",
    siswaId: "s5",
    jenis: "Penghentian",
    status: "Perlu data tambahan",
    tanggal: "2026-11-10T02:30:00.000Z",
    mentorNama: M_DONI.nama,
    uraian:
      "Siswa tidak masuk selama delapan hari kerja berturut-turut tanpa kabar. Mentor mengajukan penghentian penempatan.",
    permintaanData:
      "Mohon lampirkan tanggal terakhir siswa hadir dan bukti upaya menghubungi siswa dari pihak perusahaan.",
    rekomendasi: null,
    timeline: [
      {
        waktu: "2026-11-10T02:30:00.000Z",
        oleh: "Mentor",
        tipe: "laporan",
        teks: "Laporan Penghentian dikirim ke guru pembimbing.",
      },
      {
        waktu: "2026-11-11T03:00:00.000Z",
        oleh: "Guru",
        tipe: "hubungi_siswa",
        teks: "Menghubungi siswa lewat telepon, nomor tidak aktif. Orang tua dihubungi dan belum ada jawaban.",
      },
      {
        waktu: "2026-11-11T03:20:00.000Z",
        oleh: "Guru",
        tipe: "minta_data",
        teks: "Meminta data tambahan dari mentor.",
      },
    ],
  },
  {
    id: "l3",
    siswaId: "s1",
    jenis: "Masalah",
    status: "Menunggu admin",
    tanggal: "2026-11-04T04:00:00.000Z",
    mentorNama: M_FAUZI.nama,
    uraian:
      "Siswa sakit selama satu hari dan belum mengirim surat keterangan dokter ke perusahaan.",
    permintaanData: null,
    rekomendasi: {
      jenis: "Pantau",
      catatan:
        "Siswa sudah dihubungi dan surat dokter menyusul. Disarankan dipantau, belum perlu tindakan.",
    },
    timeline: [
      {
        waktu: "2026-11-04T04:00:00.000Z",
        oleh: "Mentor",
        tipe: "laporan",
        teks: "Laporan Masalah dikirim ke guru pembimbing.",
      },
      {
        waktu: "2026-11-05T01:30:00.000Z",
        oleh: "Guru",
        tipe: "hubungi_siswa",
        teks: "Siswa dihubungi, mengonfirmasi sakit dan akan mengirim surat dokter.",
      },
      {
        waktu: "2026-11-05T01:45:00.000Z",
        oleh: "Guru",
        tipe: "rekomendasi",
        teks: "Rekomendasi: Perlu dipantau lebih dulu. Diteruskan ke admin.",
      },
    ],
  },
];

const loadLaporan = () => read(K_LAPORAN, LAPORAN_SEED);

export function getLaporanGuru(guruId) {
  const milik = new Set(
    SISWA.filter((s) => s.guruId === guruId).map((s) => s.id),
  );
  return loadLaporan()
    .filter((l) => milik.has(l.siswaId))
    .map((l) => ({ ...l, siswa: SISWA.find((s) => s.id === l.siswaId) }))
    .sort((a, b) => b.tanggal.localeCompare(a.tanggal));
}

function mutasi(guruId, laporanId, fn) {
  const semua = loadLaporan();
  const idx = semua.findIndex((l) => l.id === laporanId);
  if (idx < 0) return { ok: false, error: "Laporan tidak ditemukan." };
  const siswa = SISWA.find((s) => s.id === semua[idx].siswaId);
  if (!siswa || siswa.guruId !== guruId)
    return {
      ok: false,
      error: "Laporan ini bukan milik siswa bimbingan Anda.",
    };
  const hasil = fn(semua[idx]);
  if (hasil.error) return { ok: false, error: hasil.error };
  semua[idx] = hasil.laporan;
  write(K_LAPORAN, semua);
  notify();
  return { ok: true };
}

export function catatHubungiSiswa(guruId, laporanId, catatan) {
  return mutasi(guruId, laporanId, (l) => {
    if (l.status !== "Baru")
      return {
        error: "Catatan hanya bisa ditambah saat laporan berstatus Baru.",
      };
    if (!minLen(catatan)) return { error: "Catatan minimal 10 karakter." };
    return {
      laporan: {
        ...l,
        timeline: [
          ...l.timeline,
          {
            waktu: now(),
            oleh: "Guru",
            tipe: "hubungi_siswa",
            teks: catatan.trim(),
          },
        ],
      },
    };
  });
}

export function mintaDataTambahan(guruId, laporanId, pertanyaan) {
  return mutasi(guruId, laporanId, (l) => {
    if (l.status !== "Baru")
      return {
        error: "Data tambahan hanya bisa diminta saat laporan berstatus Baru.",
      };
    if (!minLen(pertanyaan))
      return { error: "Permintaan minimal 10 karakter." };
    return {
      laporan: {
        ...l,
        status: "Perlu data tambahan",
        permintaanData: pertanyaan.trim(),
        timeline: [
          ...l.timeline,
          {
            waktu: now(),
            oleh: "Guru",
            tipe: "minta_data",
            teks: `Meminta data tambahan: ${pertanyaan.trim()}`,
          },
        ],
      },
    };
  });
}

export function teruskanKeAdmin(guruId, laporanId, { rekomendasi, catatan }) {
  return mutasi(guruId, laporanId, (l) => {
    if (l.status !== "Baru")
      return {
        error: "Hanya laporan berstatus Baru yang bisa diteruskan ke admin.",
      };
    if (!l.timeline.some((t) => t.tipe === "hubungi_siswa"))
      return {
        error:
          "Catat dulu hasil menghubungi siswa sebelum meneruskan ke admin.",
      };
    const opsi = REKOMENDASI.find((r) => r.value === rekomendasi);
    if (!opsi) return { error: "Pilih salah satu rekomendasi." };
    if (!minLen(catatan))
      return { error: "Catatan rekomendasi minimal 10 karakter." };
    return {
      laporan: {
        ...l,
        status: "Menunggu admin",
        rekomendasi: { jenis: rekomendasi, catatan: catatan.trim() },
        timeline: [
          ...l.timeline,
          {
            waktu: now(),
            oleh: "Guru",
            tipe: "rekomendasi",
            teks: `Rekomendasi: ${opsi.label}. Diteruskan ke admin.`,
          },
        ],
      },
    };
  });
}

// Hanya untuk uji alur di mode dev: meniru mentor yang mengirim data tambahan (status kembali ke Baru).
export function simulasiMentorKirimData(guruId, laporanId) {
  return mutasi(guruId, laporanId, (l) => {
    if (l.status !== "Perlu data tambahan")
      return { error: "Laporan tidak sedang menunggu data tambahan." };
    return {
      laporan: {
        ...l,
        status: "Baru",
        permintaanData: null,
        timeline: [
          ...l.timeline,
          {
            waktu: now(),
            oleh: "Mentor",
            tipe: "data_tambahan",
            teks: "Mentor mengirim data tambahan (simulasi).",
          },
        ],
      },
    };
  });
}

export function resetDataGuru() {
  try {
    localStorage.removeItem(K_LAPORAN);
    localStorage.removeItem(K_AKUN);
  } catch {
    /* abaikan */
  }
  notify();
}

/* --------------------------------- RINGKASAN ------------------------------- */
export function ringkasanGuru(guruId) {
  const siswa = getSiswaGuru(guruId);
  const laporan = getLaporanGuru(guruId);
  const hitung = (s) => laporan.filter((l) => l.status === s).length;
  return {
    siswaAktif: siswa.filter((s) => s.status === "Aktif").length,
    siswaTotal: siswa.length,
    laporanBaru: hitung("Baru"),
    perluData: hitung("Perlu data tambahan"),
    menungguAdmin: hitung("Menunggu admin"),
    perhatian: siswa.filter((s) => s.perhatian.length > 0),
    laporanTerbaru: laporan.filter((l) => l.status === "Baru").slice(0, 4),
  };
}

/* ---------------------------------- FORMAT --------------------------------- */
export const fmtTanggal = (iso) =>
  iso
    ? new Date(iso).toLocaleDateString("id-ID", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : "-";
export const fmtWaktu = (iso) =>
  iso
    ? new Date(iso).toLocaleString("id-ID", {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "-";
