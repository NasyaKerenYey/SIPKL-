export const STORAGE_KEY = "sipkl_attendance_records";
export const DAYS = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
export const MONTHS = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
export const WEEK_LABELS = ["SEN", "SEL", "RAB", "KAM", "JUM", "SAB"];

// Tailwind butuh nama class utuh, jadi ditulis lengkap di sini
export const STATUS = {
  HADIR: { box: "bg-emerald-100/80", badge: "bg-emerald-100 text-emerald-800", check: "text-emerald-500 fill-emerald-100" },
  SAKIT: { box: "bg-amber-100/80", badge: "bg-amber-100 text-amber-800", check: "text-amber-500 fill-amber-100" },
  IZIN: { box: "bg-sky-100/80", badge: "bg-sky-100 text-sky-800", check: "text-sky-500 fill-sky-100" },
  ALPA: { box: "bg-rose-100/80", badge: "bg-rose-100 text-rose-800", check: "text-rose-500 fill-rose-100" },
};

// Aturan absensi
export const SELECTABLE = ["HADIR", "SAKIT", "IZIN"]; // ALPA diisi sistem/guru
export const NOTE_REQUIRED = ["SAKIT", "IZIN"];
export const MIN_NOTE_LENGTH = 10;
export const MAX_NOTE_LENGTH = 200;

// Pesan error dari saveAttendance (dipakai semua halaman)
export const SAVE_ERRORS = {
  filled: "Absensi hari ini sudah diisi dan tidak bisa diubah.",
  sunday: "Hari Minggu tidak ada absensi.",
  photo: "Foto selfie wajib diambil untuk absen hadir.",
  note: `Keterangan minimal ${MIN_NOTE_LENGTH} karakter.`,
  storage: "Penyimpanan penuh. Hapus data lama atau gunakan foto yang lebih kecil.",
  invalid: "Status absensi tidak valid.",
};

export const pad = (n) => String(n).padStart(2, "0");
export const toKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const formatTime = (d) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;
export const formatClock = (d) => `${formatTime(d)}:${pad(d.getSeconds())}`;
export const formatLongDate = (key) => {
  const d = new Date(`${key}T00:00:00`);
  return `${DAYS[d.getDay()]}, ${pad(d.getDate())} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
};

// ---- Pengecil foto (supaya muat di localStorage) ----
export const MAX_PHOTO_WIDTH = 240;
export const PHOTO_QUALITY = 0.5;

// source = <video> atau <img>
export const resizeToDataUrl = (source, width, height) => {
  const scale = Math.min(1, MAX_PHOTO_WIDTH / width);
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  canvas.getContext("2d").drawImage(source, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", PHOTO_QUALITY);
};

export const fileToCompressedDataUrl = (file) =>
  new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try {
        resolve(resizeToDataUrl(img, img.naturalWidth, img.naturalHeight));
      } catch (err) {
        reject(err);
      } finally {
        URL.revokeObjectURL(url);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Gagal memuat gambar"));
    };
    img.src = url;
  });