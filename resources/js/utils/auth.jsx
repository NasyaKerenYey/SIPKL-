const TOKEN_KEY = "token";
const USER_KEY = "sipkl_user";
const AUTH_EVENT = "sipkl-auth";
const SESSION_NOTICE_KEY = "sipkl_session_notice";

try {
  sessionStorage.removeItem(TOKEN_KEY);
  sessionStorage.removeItem(USER_KEY);
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
} catch {
  /* abaikan */
}

const notify = () => window.dispatchEvent(new Event(AUTH_EVENT));

export const setSessionNotice = (message) => {
  try {
    if (message) {
      sessionStorage.setItem(SESSION_NOTICE_KEY, message);
    } else {
      sessionStorage.removeItem(SESSION_NOTICE_KEY);
    }
  } catch {
    /* abaikan */
  }
};

export const consumeSessionNotice = () => {
  try {
    const msg = sessionStorage.getItem(SESSION_NOTICE_KEY);
    if (msg) sessionStorage.removeItem(SESSION_NOTICE_KEY);
    return msg || "";
  } catch {
    return "";
  }
};

export const onAuthChange = (fn) => {
  window.addEventListener(AUTH_EVENT, fn);
  return () => window.removeEventListener(AUTH_EVENT, fn);
};

export const getToken = () => {
  try {
    return sessionStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
};

export const getUser = () => {
  try {
    const raw = sessionStorage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

export const setSession = (token, user = null) => {
  setSessionNotice(null);
  sessionStorage.setItem(TOKEN_KEY, token);
  if (user) {
    sessionStorage.setItem(USER_KEY, JSON.stringify(user));
  }
  notify();
};

export const clearSession = (notice = null) => {
  if (notice) {
    setSessionNotice(notice);
  }
  sessionStorage.removeItem(TOKEN_KEY);
  sessionStorage.removeItem(USER_KEY);
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
  sessionStorage.removeItem("sipkl_perusahaan_session");
  localStorage.removeItem("sipkl_perusahaan_session");
  notify();
};

export const isLoggedIn = () => Boolean(getToken() && getUser());

export const getRole = () => getUser()?.role ?? null;

const HOME_BY_ROLE = {
  siswa: "/dashboard",
  perusahaan: "/perusahaan/dashboard",
  dudi: "/perusahaan/dashboard",
  mentor: "/perusahaan/dashboard",
  guru: "/guru/dashboard",
  admin: "/admin",
};

export const homePath = (role = getRole()) => HOME_BY_ROLE[role] ?? "/dashboard";

let lastSyncAt = 0;
let inFlightSync = null;

export const syncCurrentUser = async (force = false) => {
  const token = getToken();
  if (!token) return null;

  const now = Date.now();
  if (!force && now - lastSyncAt < 10000 && !inFlightSync) {
    return getUser();
  }
  if (inFlightSync) return inFlightSync;

  inFlightSync = (async () => {
    try {
      const base = import.meta.env.VITE_API_URL || "";
      const res = await fetch(`${base}/api/v1/me`, {
        method: "GET",
        headers: {
          Accept: "application/json",
          Authorization: `Bearer ${token}`,
        },
      });

      if (res.status === 401) {
        if (getToken() === token) {
          clearSession("Sesi Anda berakhir karena akun masuk di perangkat lain atau dinonaktifkan oleh Admin.");
        }
        return null;
      }

      if (res.status === 403) {
        if (getToken() === token) {
          clearSession("Akses akun Anda dinonaktifkan. Silakan hubungi Admin Pokja PKL.");
        }
        return null;
      }

      const json = await res.json().catch(() => ({}));
      const freshUser = json?.data ?? null;
      if (res.ok && freshUser && getToken() === token) {
        lastSyncAt = Date.now();
        const prevRaw = sessionStorage.getItem(USER_KEY);
        const nextRaw = JSON.stringify(freshUser);
        if (prevRaw !== nextRaw) {
          sessionStorage.setItem(USER_KEY, nextRaw);
          notify();
        }
        return freshUser;
      }
      return getUser();
    } catch {
      return getUser();
    } finally {
      inFlightSync = null;
    }
  })();

  return inFlightSync;
};

if (typeof window !== "undefined") {
  window.addEventListener("storage", (e) => {
    if (!e.key || e.key === TOKEN_KEY || e.key === USER_KEY) {
      notify();
    }
  });

  setTimeout(() => {
    if (getToken()) syncCurrentUser(true);
  }, 0);

  window.addEventListener("focus", () => {
    if (getToken()) syncCurrentUser(false);
  });

  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible" && getToken()) {
      syncCurrentUser(false);
    }
  });

  setInterval(() => {
    if (document.visibilityState === "visible" && getToken()) {
      syncCurrentUser(true);
    }
  }, 25000);
}
