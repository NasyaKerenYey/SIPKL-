// src/utils/auth.js
// Sesi disimpan di sessionStorage: otomatis hilang saat tab/browser ditutup,
// jadi siswa harus login ulang setiap kali membuka web.

const TOKEN_KEY = "token";

// Bersihkan token lama yang mungkin masih tersimpan di localStorage dari versi sebelumnya
try {
  localStorage.removeItem(TOKEN_KEY);
} catch {
  /* abaikan */
}

export const setSession = (token) => sessionStorage.setItem(TOKEN_KEY, token);

export const clearSession = () => sessionStorage.removeItem(TOKEN_KEY);

// Cek token ada DAN belum kedaluwarsa (token berformat JWT)
export const isLoggedIn = () => {
  const token = sessionStorage.getItem(TOKEN_KEY);
  if (!token) return false;
  try {
    const base64 = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    return JSON.parse(atob(base64)).exp * 1000 > Date.now();
  } catch {
    return false;
  }
};