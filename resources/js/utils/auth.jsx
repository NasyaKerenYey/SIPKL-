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
