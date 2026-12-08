import { getToken, getUser, isLoggedIn, setSession, clearSession } from "./auth";
import { loadAkun, saveAkun } from "./guruData";
import { api } from "./api";

const SESSION_KEY = "sipkl_guru_session";

export function getGuruSession() {
  if (!isLoggedIn()) return null;
  const user = getUser();
  if (!user || user.role !== "guru") return null;

  const p = user.profile || {};
  return {
    id: user.id,
    guruId: p.id ?? null,
    nama: user.name ?? p.nama ?? "Guru Pembimbing",
    email: user.email ?? p.email ?? "",
    nip: p.nip ?? "-",
    telp: p.no_telp ?? "",
    mapel: p.bidang_keahlian ?? "Pembimbing PKL",
    foto: user.avatar_url || user.avatar || "",
    aktif: true,
    passwordSementara: Boolean(user.must_change_password),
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

export async function changeGuruPassword(lama, baru) {
  const sesi = getGuruSession();
  if (!sesi)
    return { ok: false, error: "Sesi berakhir. Silakan login kembali." };

  const token = getToken();
  if (token && !token.endsWith(".dev")) {
    const res = await api("/api/v1/change-password", {
      method: "POST",
      body: {
        current_password: lama,
        password: baru,
        password_confirmation: baru,
      },
    });

    if (!res.ok) {
      const firstErr = res.data?.errors
        ? Object.values(res.data.errors).flat()[0]
        : null;
      return {
        ok: false,
        error: firstErr || res.data?.message || "Gagal memperbarui password.",
      };
    }

    if (res.data?.data) {
      setSession(token, res.data.data);
    } else {
      const current = getUser();
      if (current) setSession(token, { ...current, must_change_password: false });
    }
    return { ok: true };
  }

  const semua = loadAkun();
  const idx = semua.findIndex((a) => a.email === sesi.email);
  if (idx !== -1) {
    if (baru.length < 8)
      return { ok: false, error: "Kata sandi baru minimal 8 karakter." };
    semua[idx] = { ...semua[idx], password: baru, passwordSementara: false };
    saveAkun(semua);
  }
  return { ok: true };
}
