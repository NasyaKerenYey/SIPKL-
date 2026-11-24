// src/utils/mockAuth.js
// HANYA UNTUK DEVELOPMENT. Password di sini terlihat oleh siapa pun yang membuka
// kode web, jadi file ini harus dihapus sebelum aplikasi dipakai siswa sungguhan.

const ACCOUNTS = [
  { email: "nasyava@belajar.id", password: "pkl12345", nama: "Nasyava Ivana" },
  { email: "siswa2@belajar.id", password: "pkl12345", nama: "Siswa Dua" },
];

// Token berformat JWT palsu (tanpa tanda tangan asli)
export const makeDevToken = (payload = {}) => {
  const b64 = (obj) =>
    btoa(JSON.stringify(obj)).replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
  const exp = Math.floor(Date.now() / 1000) + 60 * 60 * 8; // berlaku 8 jam
  return `${b64({ alg: "none" })}.${b64({ ...payload, exp })}.dev`;
};

// Mengembalikan objek yang bentuknya mirip respons fetch, supaya LoginPage tidak perlu dibedakan
export const mockLogin = async (email, password) => {
  await new Promise((r) => setTimeout(r, 500)); // simulasi jaringan

  const account = ACCOUNTS.find(
    (a) => a.email.toLowerCase() === email.toLowerCase() && a.password === password
  );

  if (!account) return { ok: false, status: 401, json: async () => ({}) };

  const token = makeDevToken({ email: account.email, nama: account.nama });
  return { ok: true, status: 200, json: async () => ({ token }) };
}; 