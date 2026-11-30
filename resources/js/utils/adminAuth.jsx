import { api } from "./api";
import { clearSession, getToken, getUser, isLoggedIn } from "./auth";

export function getAdminSession() {
  if (!isLoggedIn()) return null;
  const user = getUser();
  if (!user || user.role !== "admin") return null;
  return {
    ...user,
    token: getToken(),
    foto: user.avatar_url || user.avatar || "",
    jabatan: user.admin?.jabatan || "Koordinator Pokja PKL",
    no_telp: user.admin?.no_telp || "-",
  };
}

export async function logoutAdmin() {
  try {
    await api("/api/v1/logout", { method: "POST" });
  } catch {
    /* abaikan error jaringan saat token sudah kedaluwarsa */
  }
  clearSession();
}
