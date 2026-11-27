import { useMemo } from "react";
import { PKL } from "../utils/profile";

// Harus sama dengan kunci di JurnalPage.jsx
const HARIAN_KEY = "sipkl_jurnal_harian";
const PROJECT_KEY = "sipkl_jurnal_project";

const todayISO = () => new Date().toLocaleDateString("sv-SE"); // YYYY-MM-DD

function readList(key) {
  try {
    const raw = localStorage.getItem(key);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

// Hari kerja = semua hari dari awal PKL sampai batas akhir, kecuali Minggu.
// Sesuaikan kalau tempat PKL-mu juga libur hari Sabtu.
function countWorkdays(startISO, endISO) {
  const end = new Date(`${endISO}T00:00:00`);
  let total = 0;
  for (let d = new Date(`${startISO}T00:00:00`); d <= end; d.setDate(d.getDate() + 1)) {
    if (d.getDay() !== 0) total += 1;
  }
  return total;
}

// Target catatan project. Biarkan null kalau tidak ada target jumlah dari sekolah:
// persennya dihitung dari hari yang punya catatan project dibanding hari kerja.
// Isi angka (misalnya 10) kalau sekolah menetapkan jumlah catatan project yang harus dibuat.
const TARGET_PROYEK = null;

const persen = (nilai, total) =>
  total > 0 ? Math.min(100, Math.round((nilai / total) * 100)) : 0;

/**
 * harianPercent  : jurnal harian terisi / hari kerja (0-100)
 * projectPercent : catatan project terhadap hari kerja, atau terhadap TARGET_PROYEK
 * harianCount    : jumlah jurnal harian dalam periode PKL
 * projectCount   : jumlah catatan project dalam periode PKL
 * filledToday    : apakah jurnal harian hari ini sudah ada
 */
export default function useJurnalStats() {
  return useMemo(() => {
    const today = todayISO();
    const akhir = PKL.selesai < today ? PKL.selesai : today;
    const inRange = (j) => j.tanggal >= PKL.mulai && j.tanggal <= akhir;

    const harian = readList(HARIAN_KEY).filter(inRange);
    const project = readList(PROJECT_KEY).filter(inRange);
    const hariKerja = countWorkdays(PKL.mulai, akhir);

    const proyekTerhitung = TARGET_PROYEK
      ? project.length
      : new Set(project.map((j) => j.tanggal)).size;

    return {
      harianPercent: persen(harian.length, hariKerja),
      projectPercent: persen(proyekTerhitung, TARGET_PROYEK ?? hariKerja),
      harianCount: harian.length,
      projectCount: project.length,
      filledToday: harian.some((j) => j.tanggal === today),
    };
  }, []);
}