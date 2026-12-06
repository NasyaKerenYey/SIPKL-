// Sesi disimpan di sessionStorage: otomatis hilang saat tab/browser ditutup,
// jadi siswa harus login ulang setiap kali membuka web.

const TOKEN_KEY = "token";
const AUTH_EVENT = "sipkl-auth";

// Bersihkan token lama yang mungkin masih tersimpan di localStorage dari versi sebelumnya
try {
  localStorage.removeItem(TOKEN_KEY);
} catch {
  /* abaikan */
}

// Beri tahu komponen (mis. ProtectedRoute) kalau sesi berubah, supaya langsung ikut bereaksi
const notify = () => window.dispatchEvent(new Event(AUTH_EVENT));

export const onAuthChange = (fn) => {
  window.addEventListener(AUTH_EVENT, fn);
  return () => window.removeEventListener(AUTH_EVENT, fn);
};

export const getToken = () => sessionStorage.getItem(TOKEN_KEY);

export const setSession = (token) => {
  sessionStorage.setItem(TOKEN_KEY, token);
  notify();
};

export const clearSession = () => {
  sessionStorage.removeItem(TOKEN_KEY);
  notify();
};

const decodeToken = () => {
  const token = getToken();
  if (!token) return null;
  try {
    const base64 = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    return JSON.parse(atob(base64));
  } catch {
    return null;
  }
};

// Token ada DAN belum kedaluwarsa
export const isLoggedIn = () => {
  const p = decodeToken();
  return Boolean(p?.exp && p.exp * 1000 > Date.now());
};

// Peran dibaca dari token hanya untuk mengatur tampilan dan redirect.
// Yang benar-benar menjaga data tetap server (middleware peran).
export const getRole = () => (isLoggedIn() ? decodeToken()?.role ?? null : null);

// Halaman utama tiap peran. Sesuaikan jalurnya dengan route di App.jsx.
const HOME_BY_ROLE = {
  siswa: "/dashboard",
  perusahaan: "/perusahaan/dashboard",
  guru: "/guru",
  admin: "/admin",
};

export const homePath = (role = getRole()) => HOME_BY_ROLE[role] ?? "/";