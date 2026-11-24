// src/utils/mentorAuth.jsx
// Membaca peran (role) dari token sesi yang sama dengan bagian siswa (utils/auth.jsx).
// Token dev dibuat di MentorLogin dengan payload { role: "mentor", mentorId }.
// Catatan: ini hanya untuk menyembunyikan halaman di tampilan. Pengecekan yang sebenarnya
// harus dilakukan backend di setiap permintaan API.

import { getMentor } from "./mentorData";

const payload = () => {
  try {
    const token = sessionStorage.getItem("token");
    if (!token) return null;
    const base64 = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    return JSON.parse(atob(base64));
  } catch {
    return null;
  }
};

export const getRole = () => payload()?.role ?? null;

export const getCurrentMentor = () => {
  const id = payload()?.mentorId;
  return id ? getMentor(id) : null;
};
