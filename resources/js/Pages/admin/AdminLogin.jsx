import React, { useEffect, useState } from "react";
import { Link, router } from "@inertiajs/react";
import { ArrowLeft, Eye, EyeOff, Loader2, LogOut, ShieldCheck } from "lucide-react";
import { clearSession, consumeSessionNotice, getUser, homePath, isLoggedIn, onAuthChange, setSession } from "../../utils/auth";
import { api } from "../../utils/api";
import Logo from "../../assets/logo sipkl.png";

export default function AdminLogin() {
  const [form, setForm] = useState({ email: "", password: "" });
  const [fieldErrors, setFieldErrors] = useState({});
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState("");
  const [sessionNotice] = useState(() => consumeSessionNotice());
  const [loading, setLoading] = useState(false);
  const [activeOtherUser, setActiveOtherUser] = useState(() => {
    const u = getUser();
    return isLoggedIn() && u && u.role !== "admin" ? u : null;
  });

  useEffect(() => {
    const syncAuth = () => {
      if (isLoggedIn()) {
        const u = getUser();
        if (u?.role === "admin") {
          router.visit("/admin", { replace: true });
          return;
        }
        setActiveOtherUser(u || null);
      } else {
        setActiveOtherUser(null);
      }
    };
    syncAuth();
    return onAuthChange(syncAuth);
  }, []);

  if (isLoggedIn() && getUser()?.role === "admin") return null;

  const handleLogin = async (e) => {
    e.preventDefault();
    const email = form.email.trim().toLowerCase();
    const errs = {};
    if (!email) errs.email = "Email administrator wajib diisi.";
    if (!form.password) errs.password = "Kata sandi wajib diisi.";
    setFieldErrors(errs);
    if (Object.keys(errs).length) return;

    setError("");
    setLoading(true);

    const { ok, status, data } = await api("/api/v1/login", {
      method: "POST",
      body: { email, password: form.password, portal: "admin" },
    });

    if (!ok) {
      if (status === 422 && data?.errors) {
        setFieldErrors({
          email: data.errors.email?.[0],
          password: data.errors.password?.[0],
        });
      }
      setError(
        data?.message ||
          (status === 429
            ? "Terlalu banyak percobaan masuk. Coba lagi beberapa menit lagi."
            : "Email atau kata sandi administrator tidak valid.")
      );
      setLoading(false);
      return;
    }

    const token = data?.data?.token;
    const user = data?.data?.user;

    if (!token || !user || user.role !== "admin") {
      setError("Akun ini tidak memiliki hak akses Administrator.");
      setLoading(false);
      return;
    }

    setSession(token, user);
    if (user.must_change_password) {
      router.visit("/admin/profil?tab=keamanan", { replace: true });
      return;
    }
    router.visit("/admin", { replace: true });
  };

  const handleSwitchAccount = async () => {
    try {
      await api("/api/v1/logout", { method: "POST" });
    } catch {
      /* abaikan */
    }
    clearSession();
    setActiveOtherUser(null);
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-[#F6F7F5] p-4 sm:p-6 font-poppins overflow-x-hidden">
      <div className="w-full max-w-md space-y-4">
        <div className="bg-white p-6 sm:p-8 rounded-3xl shadow-md border border-slate-200/80">
          <div className="flex flex-col items-center text-center">
            <Link href="/" title="Kembali ke Beranda SIPKL" className="mb-4 block transition-transform hover:scale-[1.02]">
              <img
                src={Logo}
                alt="Logo SIPKL"
                className="h-12 sm:h-14 w-auto object-contain"
              />
            </Link>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#0D3B22] px-3 py-1 text-[11px] font-semibold text-amber-300 mb-3">
              <ShieldCheck className="w-3.5 h-3.5" />
              Portal Administrator Pokja PKL
            </span>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900">
              Masuk Panel Admin
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-1.5 mb-6">
              Gunakan akun Administrator sekolah untuk mengelola data PKL.
            </p>
          </div>

          {sessionNotice && !activeOtherUser && (
            <div
              role="status"
              className="mb-5 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs font-medium text-amber-900"
            >
              {sessionNotice}
            </div>
          )}

          {activeOtherUser && (
            <div className="mb-5 rounded-2xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900 space-y-2.5">
              <p>
                Browser ini sedang masuk sebagai{" "}
                <span className="font-bold">{activeOtherUser.name}</span> ({activeOtherUser.role}).
                Keluar terlebih dahulu untuk masuk sebagai Admin.
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => router.visit(homePath(activeOtherUser.role), { replace: true })}
                  className="rounded-xl bg-white border border-amber-300 px-3 py-1.5 font-semibold text-amber-900 hover:bg-amber-100 cursor-pointer"
                >
                  Ke Dashboard {activeOtherUser.role}
                </button>
                <button
                  type="button"
                  onClick={handleSwitchAccount}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-amber-800 px-3 py-1.5 font-semibold text-white hover:bg-amber-900 cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Keluar & Ganti ke Admin</span>
                </button>
              </div>
            </div>
          )}

          <form onSubmit={handleLogin} noValidate className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="admin-email" className="block text-xs font-semibold text-slate-700">
                Email Administrator
              </label>
              <input
                id="admin-email"
                type="email"
                value={form.email}
                onChange={(e) => {
                  setForm((f) => ({ ...f, email: e.target.value }));
                  setFieldErrors((er) => ({ ...er, email: undefined }));
                  setError("");
                }}
                disabled={loading || Boolean(activeOtherUser)}
                autoComplete="username"
                placeholder="admin@smk.sch.id"
                className={`w-full px-3.5 py-2.5 sm:py-3 bg-slate-50 border rounded-xl text-xs sm:text-sm outline-none transition focus:ring-2 disabled:opacity-60 min-h-[44px] ${
                  fieldErrors.email
                    ? "border-rose-400 focus:ring-rose-200"
                    : "border-slate-200 focus:border-emerald-700 focus:ring-emerald-200"
                }`}
              />
              {fieldErrors.email && (
                <p className="text-[11px] font-medium text-rose-600">{fieldErrors.email}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <label htmlFor="admin-password" className="block text-xs font-semibold text-slate-700">
                Kata Sandi
              </label>
              <div className="relative">
                <input
                  id="admin-password"
                  type={showPw ? "text" : "password"}
                  value={form.password}
                  onChange={(e) => {
                    setForm((f) => ({ ...f, password: e.target.value }));
                    setFieldErrors((er) => ({ ...er, password: undefined }));
                    setError("");
                  }}
                  disabled={loading || Boolean(activeOtherUser)}
                  autoComplete="current-password"
                  placeholder="••••••••"
                  className={`w-full px-3.5 py-2.5 sm:py-3 pr-11 bg-slate-50 border rounded-xl text-xs sm:text-sm outline-none transition focus:ring-2 disabled:opacity-60 min-h-[44px] ${
                    fieldErrors.password
                      ? "border-rose-400 focus:ring-rose-200"
                      : "border-slate-200 focus:border-emerald-700 focus:ring-emerald-200"
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowPw((v) => !v)}
                  aria-label={showPw ? "Sembunyikan sandi" : "Tampilkan sandi"}
                  className="absolute inset-y-0 right-0 px-3.5 text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {fieldErrors.password && (
                <p className="text-[11px] font-medium text-rose-600">{fieldErrors.password}</p>
              )}
            </div>

            {error && (
              <p
                role="alert"
                className="text-xs font-medium text-rose-600 bg-rose-50 border border-rose-100 rounded-xl p-3"
              >
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading || Boolean(activeOtherUser)}
              className="w-full py-3 min-h-[44px] bg-[#0D3B22] hover:bg-[#092a18] disabled:opacity-60 disabled:cursor-not-allowed text-white text-xs sm:text-sm font-semibold rounded-xl transition-all active:scale-95 flex items-center justify-center gap-2 cursor-pointer"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" /> Memverifikasi Akses...
                </>
              ) : (
                "Masuk ke Dashboard Admin"
              )}
            </button>
          </form>

          <div className="mt-5 border-t border-slate-100 pt-4 text-center">
            <Link
              href="/"
              className="inline-flex items-center justify-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold text-slate-500 transition hover:bg-slate-50 hover:text-[#0D3B22]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Kembali ke Beranda</span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
