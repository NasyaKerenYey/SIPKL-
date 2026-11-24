import { getUser, isLoggedIn, clearSession } from "./auth";
import { loadAkun, saveAkun } from "./guruData";
import { api } from "./api";

const SESSION_KEY = "sipkl_guru_session";

export function getGuruSession() {
  if (!isLoggedIn()) return null;
  const user = getUser();
  if (!user || user.role !== "guru") return null;

  return {
    id: user.id,
    nama: user.name ?? "Guru Pembimbing",
    email: user.email ?? "",
    aktif: true,
    passwordSementara: false,
  };
}

export async function logoutGuru() {
  await api("/api/v1/logout", { method: "POST" });
  clearSession();
  try {
    localStorage.removeItem(SESSION_KEY);
  } catch {
    /* abaikan */
  }
}

export function loginGuru() {
  return {
    ok: false,
    error: "Silakan login melalui halaman utama (/login).",
  };
}

export function changeGuruPassword(lama, baru) {
  const sesi = getGuruSession();
  if (!sesi)
    return { ok: false, error: "Sesi berakhir. Silakan login kembali." };
  const semua = loadAkun();
  const idx = semua.findIndex((a) => a.email === sesi.email);
  if (idx !== -1) {
    if (baru.length < 8)
      return { ok: false, error: "Password baru minimal 8 karakter." };
    semua[idx] = { ...semua[idx], password: baru, passwordSementara: false };
    saveAkun(semua);
  }
  return { ok: true };
}
