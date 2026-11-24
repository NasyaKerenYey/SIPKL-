import { useCallback, useState } from "react";

export const PROFILE_KEY = "sipkl_profile";

export const DEFAULT_PROFILE = {
  avatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=200",
  email: "nasyava@smkn2-pekanbaru.sch.id",
  whatsapp: "+62 812-3456-7890",
};

const load = () => {
  try {
    const raw = localStorage.getItem(PROFILE_KEY);
    return raw ? { ...DEFAULT_PROFILE, ...JSON.parse(raw) } : DEFAULT_PROFILE;
  } catch {
    return DEFAULT_PROFILE;
  }
};

export default function useProfile() {
  const [profile, setProfile] = useState(load);

  // Mengembalikan true kalau berhasil, false kalau penyimpanan penuh
  const updateProfile = useCallback((changes) => {
    const next = { ...load(), ...changes };
    try {
      localStorage.setItem(PROFILE_KEY, JSON.stringify(next));
    } catch {
      return false;
    }
    setProfile(next);
    return true;
  }, []);

  return { profile, updateProfile };
}