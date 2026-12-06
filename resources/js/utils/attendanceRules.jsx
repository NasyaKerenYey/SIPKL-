import { SAVE_ERRORS } from "./attendance";

/* ============================== KONFIGURASI ============================== */

// Kunci jurnal harian (harus sama dengan Journal.jsx)
export const JURNAL_HARIAN_KEY = "sipkl_jurnal_harian";

// Jadwal bawaan sampai data penempatan dari backend tersedia (spesifikasi 2.1)
export const DEFAULT_SCHEDULE = { jamMasuk: "08:00", toleransiMenit: 10 };

// Terlambat lebih dari sekian menit ditandai "terlambat lama" untuk perhatian perusahaan.
// Tidak memblokir absen (spesifikasi 2.4 tidak menetapkan batas). Ubah sesuai kebijakan sekolah.
export const BATAS_TERLAMBAT_LAMA_MENIT = 30;

// Spesifikasi 2.5: Sakit dan Izin wajib melampirkan foto bukti
export const BUKTI_WAJIB = true;

// Wajibkan lokasi untuk absen hadir? Ubah ke true setelah koordinat kantor tersedia
// dan mode kerja WFO dipastikan (di mode WFH lokasi tidak dicek, spesifikasi 2.2).
export const LOCATION_REQUIRED = false;

// Jenis izin (spesifikasi 2.5). Statusnya tetap IZIN supaya komponen lain tidak berubah.
export const JENIS_IZIN = ["Izin pribadi", "Dispensasi sekolah"];

/* ============================== PESAN ERROR ============================== */

export const EXTRA_ERRORS = {
  outside: "Absensi hanya bisa diisi selama periode PKL.",
  proof: "Foto bukti wajib dilampirkan untuk Sakit atau Izin.",
  location: "Lokasi wajib aktif untuk absen hadir.",
  journal: "Isi jurnal harian hari ini dulu sebelum pulang cepat.",
  noclockin: "Kamu belum absen hadir hari ini.",
  clockedout: "Absen pulang hari ini sudah tercatat.",
};

export const ERROR_MESSAGES = { ...SAVE_ERRORS, ...EXTRA_ERRORS };

/* ============================== PERHITUNGAN ============================== */

// Jarak dua titik GPS dalam meter (rumus Haversine, spesifikasi 2.2)
export const haversineMeters = (lat1, lng1, lat2, lng2) => {
  const R = 6371000;
  const rad = (x) => (x * Math.PI) / 180;
  const dLat = rad(lat2 - lat1);
  const dLng = rad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
};

// Menit sejak tengah malam di zona WIB
const wibMinutes = (date) => {
  const [h, m] = date
    .toLocaleTimeString("en-GB", {
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
      timeZone: "Asia/Jakarta",
    })
    .split(":")
    .map(Number);
  return h * 60 + m;
};

// Berapa menit lewat jam masuk bila melebihi toleransi, selain itu 0 (spesifikasi 2.4)
export const lateMinutes = (date, schedule = DEFAULT_SCHEDULE) => {
  const [h, m] = schedule.jamMasuk.split(":").map(Number);
  const diff = wibMinutes(date) - (h * 60 + m);
  return diff > schedule.toleransiMenit ? diff : 0;
};

// Hari kerja = semua hari dari awal sampai akhir (inklusif), kecuali Minggu
export const countWorkdays = (startISO, endISO) => {
  if (!startISO || !endISO || startISO > endISO) return 0;
  const end = new Date(`${endISO}T00:00:00`);
  let total = 0;
  for (let d = new Date(`${startISO}T00:00:00`); d <= end; d.setDate(d.getDate() + 1)) {
    if (d.getDay() !== 0) total += 1;
  }
  return total;
};

/* ============================== DATA PENEMPATAN ============================== */

// Bentuk penempatan dari backend (jam sudah digabung: milik siswa, kalau kosong milik perusahaan):
// { perusahaan, mode, jamMasuk, jamPulang, toleransiMenit, hariKerja, lat, lng, radiusM }
export const scheduleFromPenempatan = (p) =>
  p?.jamMasuk
    ? { jamMasuk: p.jamMasuk, toleransiMenit: p.toleransiMenit ?? DEFAULT_SCHEDULE.toleransiMenit }
    : undefined; // undefined = pakai jadwal bawaan

export const officeFromPenempatan = (p) =>
  p ? { lat: p.lat ?? null, lng: p.lng ?? null, radiusM: p.radiusM ?? 100, mode: p.mode ?? "WFO" } : null;