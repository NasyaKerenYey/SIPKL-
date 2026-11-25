import React, { useEffect, useState } from "react";
import { Link, router } from "@inertiajs/react";
import { ArrowLeft, Eye, EyeOff, Loader2 } from "lucide-react";
import { homePath, isLoggedIn, setSession } from "../utils/auth";
import { api } from "../utils/api";
import Logo from "../assets/logo sipkl.png";

const inputClass = (hasError) =>
  `w-full px-3.5 py-2.5 sm:py-3 bg-slate-50 border rounded-xl text-xs sm:text-sm outline-none transition focus:ring-2 disabled:opacity-60 min-h-[44px] ${
    hasError
      ? "border-rose-400 focus:ring-rose-200"
      : "border-slate-200 focus:border-emerald-500 focus:ring-emerald-200"
  }`;

function LoginPage() {
  const [form, setForm] = useState({ email: "", password: "" });
  const [fieldErrors, setFieldErrors] = useState({});
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isLoggedIn()) {
      router.visit(homePath(), { replace: true });
    }
  }, []);

  if (isLoggedIn()) return null;

  const update = (field) => (e) => {
    setForm((f) => ({ ...f, [field]: e.target.value }));
    setFieldErrors((er) => ({ ...er, [field]: undefined }));
    setError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const email = form.email.trim();

    const errs = {};
    if (!email) errs.email = "Email wajib diisi.";
    if (!form.password) errs.password = "Password wajib diisi.";
    setFieldErrors(errs);
    if (Object.keys(errs).length) return;

    setError("");
    setLoading(true);

    const { ok, status, data } = await api("/api/v1/login", {
      method: "POST",
      body: { email, password: form.password },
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
            ? "Terlalu banyak percobaan login. Coba lagi beberapa menit lagi."
            : status === 401 || status === 403
            ? "Email atau password salah, atau akun tidak aktif."
            : "Gagal terhubung ke server.")
      );
      setLoading(false);
      return;
    }

    const token = data?.data?.token;
    const user = data?.data?.user;

    if (!token || !user) {
      setError("Respons server tidak valid (token atau data user tidak ditemukan).");
      setLoading(false);
      return;
    }

    setSession(token, user);

    const target = homePath(user.role);
    router.visit(target, { replace: true });
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-gray-50 p-4 sm:p-6 font-poppins overflow-x-hidden">
      <div className="w-full max-w-md space-y-4">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-xs font-semibold text-slate-500 hover:text-emerald-700 transition-colors min-h-[44px]"
        >
          <ArrowLeft className="w-4 h-4" /> Kembali ke beranda
        </Link>

        <div className="bg-white p-5 sm:p-8 rounded-3xl shadow-md border border-slate-100">
          <img
            src={Logo}
            alt="Logo SIPKL"
            className="h-12 sm:h-14 w-auto object-contain mx-auto mb-5"
          />

          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 text-center">
            Masuk ke SIPKL
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-2 mb-6 text-center">
            Masukkan Email dan password yang terdaftar.
          </p>

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <div className="space-y-1.5">
              <label
                htmlFor="email"
                className="block text-xs font-semibold text-slate-600"
              >
                Email
              </label>
              <input
                id="email"
                type="email"
                value={form.email}
                onChange={update("email")}
                disabled={loading}
                autoComplete="username"
                placeholder="Contoh: nama@sipkl.sch.id"
                className={inputClass(!!fieldErrors.email)}
              />
              {fieldErrors.email && (
                <p className="text-[11px] font-medium text-rose-600">
                  {fieldErrors.email}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="password"
                className="block text-xs font-semibold text-slate-600"
              >
                Password
              </label>
              <div className="relative">
                <input
                  id="password"
                  type={showPw ? "text" : "password"}
                  value={form.password}
                  onChange={update("password")}
                  disabled={loading}
                  autoComplete="current-password"
                  placeholder="••••••••"
                  className={`${inputClass(!!fieldErrors.password)} pr-11`}
                />
                <button
                  type="button"
                  onClick={() => setShowPw((v) => !v)}
                  aria-label={
                    showPw ? "Sembunyikan password" : "Tampilkan password"
                  }
                  className="absolute inset-y-0 right-0 px-3.5 text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  {showPw ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
              {fieldErrors.password && (
                <p className="text-[11px] font-medium text-rose-600">
                  {fieldErrors.password}
                </p>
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
              disabled={loading}
              className="w-full py-3 min-h-[44px] bg-emerald-700 hover:bg-emerald-800 disabled:opacity-70 disabled:cursor-not-allowed text-white text-xs sm:text-sm font-semibold rounded-xl transition-all active:scale-95 flex items-center justify-center gap-2 cursor-pointer"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" /> Memverifikasi...
                </>
              ) : (
                "Masuk"
              )}
            </button>
          </form>

          <p className="text-[11px] text-slate-400 text-center mt-5">
            Akun dibuat oleh Admin sekolah. Lupa password atau belum punya akun? Hubungi Admin PKL.
          </p>
        </div>
      </div>
    </div>
  );
}

export default LoginPage;
