// Auth guru pembimbing (mock, pola sama dengan mentorAuth.jsx).
// Saat backend siap: loginGuru -> POST /api/auth/login (role = guru), simpan token, bukan data akun.
import { loadAkun, saveAkun } from "./guruData";

const SESSION_KEY = "sipkl_guru_session";

const bersih = (akun) => {
  // eslint-disable-next-line no-unused-vars
  const { password, ...aman } = akun;
  return aman;
};

export function loginGuru(email, password) {
  const akun = loadAkun().find(
    (a) => a.email.toLowerCase() === (email || "").trim().toLowerCase(),
  );
  // Pesan sengaja sama untuk semua kegagalan agar tidak membocorkan email mana yang terdaftar.
  if (!akun || !akun.aktif || akun.password !== password) {
    return {
      ok: false,
      error: "Email atau password salah, atau akun tidak aktif.",
    };
  }
  try {
    localStorage.setItem(SESSION_KEY, JSON.stringify({ id: akun.id }));
  } catch {
    return {
      ok: false,
      error: "Browser menolak menyimpan sesi. Periksa pengaturan penyimpanan.",
    };
  }
  return { ok: true, akun: bersih(akun) };
}

export function getGuruSession() {
  try {
    const sesi = JSON.parse(localStorage.getItem(SESSION_KEY) || "null");
    if (!sesi) return null;
    const akun = loadAkun().find((a) => a.id === sesi.id);
    return akun && akun.aktif ? bersih(akun) : null;
  } catch {
    return null;
  }
}

export function logoutGuru() {
  try {
    localStorage.removeItem(SESSION_KEY);
  } catch {
    /* abaikan */
  }
}

export function changeGuruPassword(lama, baru) {
  const sesi = getGuruSession();
  if (!sesi)
    return { ok: false, error: "Sesi berakhir. Silakan login kembali." };
  const semua = loadAkun();
  const idx = semua.findIndex((a) => a.id === sesi.id);
  if (semua[idx].password !== lama)
    return { ok: false, error: "Password lama salah." };
  if (baru.length < 8)
    return { ok: false, error: "Password baru minimal 8 karakter." };
  if (baru === lama)
    return {
      ok: false,
      error: "Password baru harus berbeda dari password lama.",
    };
  semua[idx] = { ...semua[idx], password: baru, passwordSementara: false };
  saveAkun(semua);
  return { ok: true };
}
