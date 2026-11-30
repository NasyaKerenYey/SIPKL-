import { getUser, isLoggedIn } from "./auth";

export const getRole = () => {
  if (!isLoggedIn()) return null;
  return getUser()?.role ?? null;
};

export const getCurrentMentor = () => {
  const user = getUser();
  if (!user || user.role !== "mentor") return null;

  if (user.profile) {
    const p = user.profile;
    const perusahaan = p.perusahaan
      ? {
          id: p.perusahaan.id,
          nama: p.perusahaan.nama,
          alamat: p.perusahaan.alamat ?? "",
          status: p.perusahaan.is_active === false ? "nonaktif" : "aktif",
        }
      : { id: "", nama: "Perusahaan Mitra", alamat: "", status: "aktif" };

    return {
      id: user.id,
      mentorProfileId: p.id,
      nama: user.name ?? p.nama ?? "Mentor Industri",
      email: user.email ?? p.email ?? "",
      telepon: p.no_telp ?? "",
      jabatan: p.jabatan ?? "Mentor Industri",
      foto: user.avatar_url || user.avatar || p.foto || "",
      perusahaan,
      passwordSementara: Boolean(user.must_change_password),
    };
  }

  return {
    id: user.id,
    mentorProfileId: null,
    nama: user.name ?? "Mentor Industri",
    email: user.email ?? "",
    telepon: "",
    jabatan: "Mentor Industri",
    foto: user.avatar_url || user.avatar || "",
    perusahaan: { id: "", nama: "Perusahaan Mitra", alamat: "", status: "aktif" },
    passwordSementara: Boolean(user.must_change_password),
  };
};
