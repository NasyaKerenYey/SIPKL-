import { getToken, clearSession } from "./auth";

const BASE = import.meta.env.VITE_API_URL || "";

export { getToken };

// Mengembalikan { ok, status, data }. Tidak melempar error, supaya pemanggil bisa menampilkan pesannya.
export async function api(path, { method = "GET", body, headers = {} } = {}) {
  const isFormData = typeof FormData !== "undefined" && body instanceof FormData;

  try {
    const res = await fetch(BASE + path, {
      method,
      headers: {
        Accept: "application/json",
        ...(!isFormData && body ? { "Content-Type": "application/json" } : {}),
        ...(getToken() ? { Authorization: `Bearer ${getToken()}` } : {}),
        ...headers,
      },
      body: body ? (isFormData ? body : JSON.stringify(body)) : undefined,
    });
    const data = await res.json().catch(() => ({}));
    if (res.status === 401 && getToken()) {
      clearSession(
        path === "/api/v1/logout"
          ? null
          : "Sesi Anda berakhir karena akun masuk di perangkat lain atau dinonaktifkan oleh Admin."
      );
    }
    if (res.status === 403 && data?.account_inactive && getToken()) {
      clearSession("Akses akun Anda dinonaktifkan oleh Admin Pokja PKL.");
    }
    return { ok: res.ok, status: res.status, data };
  } catch {
    return { ok: false, status: 0, data: { message: "Tidak bisa terhubung ke server." } };
  }
}
