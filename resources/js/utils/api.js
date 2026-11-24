import { getToken, clearSession } from "./auth";

const BASE = import.meta.env.VITE_API_URL || "http://localhost:3000";

// Hook dan halaman cukup mengimpor getToken dari sini
export { getToken };

// Mengembalikan { ok, status, data }. Tidak melempar error, supaya pemanggil bisa menampilkan pesannya.
export async function api(path, { method = "GET", body } = {}) {
  try {
    const res = await fetch(BASE + path, {
      method,
      headers: {
        ...(body ? { "Content-Type": "application/json" } : {}),
        ...(getToken() ? { Authorization: `Bearer ${getToken()}` } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    const data = await res.json().catch(() => ({}));
    if (res.status === 401 && getToken()) clearSession(); // sesi habis
    return { ok: res.ok, status: res.status, data };
  } catch {
    return { ok: false, status: 0, data: { message: "Tidak bisa terhubung ke server." } };
  }
}