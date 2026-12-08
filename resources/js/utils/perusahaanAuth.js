import { clearSession, getToken, getUser, setSession } from "./auth";

const SESSION_KEY = "sipkl_perusahaan_session";

function mapUserToCompanySession(user) {
  if (!user) return null;
  const p = user.profile || {};
  return {
    id: p.id || user.perusahaan_id || user.id,
    user_id: user.id,
    nama: p.nama || user.name || "Perusahaan Mitra",
    email: p.email || user.email || "",
    pic_nama: p.pic_nama || user.name || "",
    pic_jabatan: p.pic_jabatan || "PIC / Pembimbing Industri",
    koordinator: p.pic_nama
      ? `${p.pic_nama}${p.pic_jabatan ? ` (${p.pic_jabatan})` : ""}`
      : user.name || "",
    bidang: p.bidang_usaha || "Mitra Industri PKL",
    alamat: p.alamat || "",
    telepon: p.no_telp || "",
    website: p.website || "",
    nomor_surat_balasan: p.nomor_surat_balasan || "",
    latitude: p.latitude ?? "",
    longitude: p.longitude ?? "",
    radius_absensi: p.radius_absensi ?? 100,
    passwordSementara: Boolean(user.must_change_password),
    foto: user.avatar_url || null,
  };
}

export function getPerusahaanSession() {
  const user = getUser();
  if (user && ["perusahaan", "dudi", "mentor"].includes(String(user.role || "").toLowerCase())) {
    return mapUserToCompanySession(user);
  }

  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // abaikan error parse
  }

  return {
    id: null,
    nama: "Perusahaan Mitra",
    email: "",
    pic_nama: "",
    pic_jabatan: "PIC / Pembimbing Industri",
    koordinator: "",
    bidang: "",
    alamat: "",
    telepon: "",
    website: "",
    nomor_surat_balasan: "",
    latitude: "",
    longitude: "",
    radius_absensi: 100,
    passwordSementara: false,
    foto: null,
  };
}

export function setPerusahaanSession(data) {
  try {
    localStorage.setItem(SESSION_KEY, JSON.stringify(data));
  } catch {
    // abaikan
  }
  window.dispatchEvent(new Event("sipkl-auth"));
}

export function updatePerusahaanSession(partial) {
  const current = getPerusahaanSession();
  const updated = { ...current, ...partial };
  setPerusahaanSession(updated);

  const token = getToken();
  const user = getUser();
  if (token && user) {
    const nextUser = {
      ...user,
      name: partial.pic_nama ?? user.name,
      must_change_password:
        partial.passwordSementara !== undefined
          ? Boolean(partial.passwordSementara)
          : user.must_change_password,
      avatar_url: partial.foto !== undefined ? partial.foto : user.avatar_url,
      profile: {
        ...(user.profile || {}),
        ...(partial.nama !== undefined ? { nama: partial.nama } : {}),
        ...(partial.pic_nama !== undefined ? { pic_nama: partial.pic_nama } : {}),
        ...(partial.pic_jabatan !== undefined ? { pic_jabatan: partial.pic_jabatan } : {}),
        ...(partial.bidang !== undefined ? { bidang_usaha: partial.bidang } : {}),
        ...(partial.alamat !== undefined ? { alamat: partial.alamat } : {}),
        ...(partial.telepon !== undefined ? { no_telp: partial.telepon } : {}),
        ...(partial.website !== undefined ? { website: partial.website } : {}),
        ...(partial.nomor_surat_balasan !== undefined
          ? { nomor_surat_balasan: partial.nomor_surat_balasan }
          : {}),
        ...(partial.latitude !== undefined ? { latitude: partial.latitude } : {}),
        ...(partial.longitude !== undefined ? { longitude: partial.longitude } : {}),
        ...(partial.radius_absensi !== undefined
          ? { radius_absensi: partial.radius_absensi }
          : {}),
      },
    };
    setSession(token, nextUser);
  }

  return updated;
}

export function logoutPerusahaan() {
  const token = getToken();
  if (token) {
    const base = import.meta.env.VITE_API_URL || "";
    fetch(`${base}/api/v1/logout`, {
      method: "POST",
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${token}`,
      },
    }).catch(() => {});
  }
  clearSession();
}