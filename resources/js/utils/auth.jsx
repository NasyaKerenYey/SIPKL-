const TOKEN_KEY = "token";
const USER_KEY = "sipkl_user";
const AUTH_EVENT = "sipkl-auth";

try {
  localStorage.removeItem(TOKEN_KEY);
} catch {
  /* abaikan */
}

const notify = () => window.dispatchEvent(new Event(AUTH_EVENT));

export const onAuthChange = (fn) => {
  window.addEventListener(AUTH_EVENT, fn);
  return () => window.removeEventListener(AUTH_EVENT, fn);
};

export const getToken = () => sessionStorage.getItem(TOKEN_KEY);

export const getUser = () => {
  try {
    const raw = sessionStorage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

export const setSession = (token, user = null) => {
  sessionStorage.setItem(TOKEN_KEY, token);
  if (user) {
    sessionStorage.setItem(USER_KEY, JSON.stringify(user));
  }
  notify();
};

export const clearSession = () => {
  sessionStorage.removeItem(TOKEN_KEY);
  sessionStorage.removeItem(USER_KEY);
  notify();
};

// Token Sanctum tersimpan bersama data user
export const isLoggedIn = () => Boolean(getToken() && getUser());

export const getRole = () => getUser()?.role ?? null;

const HOME_BY_ROLE = {
  siswa: "/dashboard",
  mentor: "/mentor",
  guru: "/guru",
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

      if (res.status === 401 || res.status === 403) {
        if (getToken() === token) clearSession();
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
}
