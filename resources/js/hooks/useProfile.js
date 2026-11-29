import { useCallback, useEffect, useState } from "react";
import { api } from "../utils/api";
import { getToken, getUser, onAuthChange, setSession } from "../utils/auth";

export const PROFILE_KEY = "sipkl_profile";
const STUDENT_CACHE_KEY = "sipkl_student_dashboard_v1";
const PROFILE_CHANGE_EVENT = "sipkl:profile-change";

export const DEFAULT_AVATAR = "";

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
    avatar: user?.avatar_url || user?.avatar || siswaProfile.foto || extra.avatar || DEFAULT_AVATAR,
    penempatan: cached?.penempatan ?? null,
    dashboardStats: cached ?? null,
  };
}

function emitProfileChange() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(PROFILE_CHANGE_EVENT));
  }
}

export default function useProfile() {
  const [profile, setProfile] = useState(buildProfileState);

  const refreshFromApi = useCallback(async (force = false) => {
    const token = getToken();
    if (!token) return;

    const cacheKey = "sipkl_profile_refresh_ts";
    const nowTs = Date.now();
    if (!force) {
      try {
        const lastTs = Number(sessionStorage.getItem(cacheKey) || 0);
        if (lastTs && nowTs - lastTs < 3000 && readCachedDashboard()) {
          setProfile(buildProfileState());
          return;
        }
        sessionStorage.setItem(cacheKey, String(nowTs));
      } catch {
        // ignore storage error
      }
    }

    if (window.__sipklProfileRefreshPromise) {
      await window.__sipklProfileRefreshPromise;
      setProfile(buildProfileState());
      return;
    }

    window.__sipklProfileRefreshPromise = (async () => {
      try {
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
      } finally {
        window.__sipklProfileRefreshPromise = null;
      }
    })();

    await window.__sipklProfileRefreshPromise;
    setProfile(buildProfileState());
  }, []);

  useEffect(() => {
    refreshFromApi();

    const syncProfile = () => {
      setProfile(buildProfileState());
    };

    const unsubscribeAuth = onAuthChange(syncProfile);
    window.addEventListener(PROFILE_CHANGE_EVENT, syncProfile);
    window.addEventListener("storage", syncProfile);

    return () => {
      unsubscribeAuth();
      window.removeEventListener(PROFILE_CHANGE_EVENT, syncProfile);
      window.removeEventListener("storage", syncProfile);
    };
  }, [refreshFromApi]);

  const updateProfile = useCallback(async (changes) => {
    const currentExtra = readExtraPrefs();
    const nextExtra = { ...currentExtra, ...changes };
    if (changes && Object.prototype.hasOwnProperty.call(changes, "avatar")) {
      delete nextExtra.avatar;
    }
    try {
      localStorage.setItem(PROFILE_KEY, JSON.stringify(nextExtra));
    } catch {
      // ignore storage error
    }

    const token = getToken();
    if (token && changes) {
      const payload = {};
      if (Object.prototype.hasOwnProperty.call(changes, "avatar")) {
        payload.foto = changes.avatar || "";
      }
      if (Object.prototype.hasOwnProperty.call(changes, "whatsapp")) {
        payload.no_telp = changes.whatsapp || "";
      }
      if (Object.keys(payload).length > 0) {
        const res = await api("/api/v1/profile", {
          method: "PATCH",
          body: payload,
        });
        if (!res?.ok) {
          return false;
        }
        if (res.data?.data) {
          setSession(token, res.data.data);
        }
      }
    }

    setProfile(buildProfileState());
    emitProfileChange();
    return true;
  }, []);

  const uploadAvatar = useCallback(async (file) => {
    const token = getToken();
    if (token && !token.endsWith(".dev")) {
      const formData = new FormData();
      formData.append("avatar", file);
      const res = await api("/api/v1/profile/avatar", { method: "POST", body: formData });
      if (!res?.ok || !res.data?.data) return { ok: false, message: res?.data?.message || "Gagal mengunggah foto profil." };
      setSession(token, res.data.data);
      const currentExtra = readExtraPrefs();
      delete currentExtra.avatar;
      try { localStorage.setItem(PROFILE_KEY, JSON.stringify(currentExtra)); } catch {}
      setProfile(buildProfileState());
      emitProfileChange();
      return { ok: true };
    }
    return { ok: false, fallback: true };
  }, []);

  const removeAvatar = useCallback(async () => {
    const token = getToken();
    if (token && !token.endsWith(".dev")) {
      const res = await api("/api/v1/profile/avatar", { method: "DELETE" });
      if (!res?.ok || !res.data?.data) return { ok: false, message: res?.data?.message || "Gagal menghapus foto profil." };
      setSession(token, res.data.data);
    }
    updateProfile({ avatar: "" });
    return { ok: true };
  }, [updateProfile]);

  return { profile, updateProfile, uploadAvatar, removeAvatar, refreshProfile: refreshFromApi };
}
