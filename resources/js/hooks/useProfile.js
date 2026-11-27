import { useCallback, useEffect, useState } from "react";
import { api } from "../utils/api";
import { getToken, getUser, onAuthChange, setSession } from "../utils/auth";

export const PROFILE_KEY = "sipkl_profile";
const STUDENT_CACHE_KEY = "sipkl_student_dashboard_v1";

export const DEFAULT_AVATAR =
  "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=200";

function readExtraPrefs() {
  try {
    const raw = localStorage.getItem(PROFILE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function readCachedDashboard() {
  try {
    const raw = sessionStorage.getItem(STUDENT_CACHE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function buildProfileState() {
  const user = getUser();
  const extra = readExtraPrefs();
  const cached = readCachedDashboard();
  const siswaProfile = user?.profile || {};

  return {
    id: user?.id ?? null,
    name: user?.name ?? "",
    email: user?.email ?? "",
    role: user?.role ?? "siswa",
    must_change_password: Boolean(user?.must_change_password),
    nisn: siswaProfile.nisn ?? siswaProfile.nis ?? "",
    kelas: siswaProfile.kelas ?? "",
    jurusan: siswaProfile.jurusan ?? "",
    whatsapp: extra.whatsapp ?? siswaProfile.no_telp ?? "",
    avatar: extra.avatar || DEFAULT_AVATAR,
    penempatan: cached?.penempatan ?? null,
    dashboardStats: cached ?? null,
  };
}

export default function useProfile() {
  const [profile, setProfile] = useState(buildProfileState);

  const refreshFromApi = useCallback(async () => {
    const token = getToken();
    if (!token) return;

    const [meRes, dashRes] = await Promise.all([
      api("/api/v1/me"),
      api("/api/student/dashboard"),
    ]);

    if (meRes?.ok && meRes.data?.data) {
      setSession(token, meRes.data.data);
    }

    if (dashRes?.ok && dashRes.data?.data) {
      try {
        sessionStorage.setItem(STUDENT_CACHE_KEY, JSON.stringify(dashRes.data.data));
      } catch {
        // ignore storage error
      }
    }

    setProfile(buildProfileState());
  }, []);

  useEffect(() => {
    refreshFromApi();
    return onAuthChange(() => {
      setProfile(buildProfileState());
    });
  }, [refreshFromApi]);

  const updateProfile = useCallback((changes) => {
    const nextExtra = { ...readExtraPrefs(), ...changes };
    try {
      localStorage.setItem(PROFILE_KEY, JSON.stringify(nextExtra));
    } catch {
      return false;
    }
    setProfile(buildProfileState());
    return true;
  }, []);

  return { profile, updateProfile, refreshProfile: refreshFromApi };
}
