import React, { useEffect, useState } from "react";
import { Link, router } from "@inertiajs/react";
import { ArrowLeft, CheckCircle2, Eye, EyeOff, KeyRound, Loader2, LogIn } from "lucide-react";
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
  const [mode, setMode] = useState("login"); // "login" | "activate"
  const [form, setForm] = useState({
    email: "",
    password: "",
    activation_code: "",
    new_password: "",
    password_confirmation: "",
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [showPw, setShowPw] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isLoggedIn()) {
      router.visit(homePath(), { replace: true });
    }
  }, []);

  if (isLoggedIn()) return null;

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setFieldErrors({});
    setError("");
    setNotice("");
  };

  const update = (field) => (e) => {
    const val = field === "activation_code" ? e.target.value.toUpperCase() : e.target.value;
    setForm((f) => ({ ...f, [field]: val }));
    setFieldErrors((er) => ({ ...er, [field]: undefined }));
    setError("");
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    const email = form.email.trim().toLowerCase();

    const errs = {};
    if (!email) errs.email = "Email wajib diisi.";
    if (!form.password) errs.password = "Password wajib diisi.";
    setFieldErrors(errs);
    if (Object.keys(errs).length) return;

    setError("");
    setNotice("");
    setLoading(true);

    const { ok, status, data } = await api("/api/v1/login", {
      method: "POST",
      body: { email, password: form.password },
    });

    if (!ok) {
      if (data?.requires_activation) {
        setLoading(false);
        setMode("activate");
        setNotice(
          data?.message ||
            "Akun siswa belum diaktivasi. Masukkan kode aktivasi 14 hari dari Admin dan buat password baru Anda."
        );
        return;
      }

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
    router.visit(homePath(user.role), { replace: true });
  };

  const handleActivate = async (e) => {
    e.preventDefault();
    const email = form.email.trim().toLowerCase();
    const code = form.activation_code.trim().toUpperCase();

    const errs = {};
    if (!email) {
      errs.email = "Email @smk.belajar.id wajib diisi.";
    } else if (!/^[a-zA-Z0-9._%+-]+@smk\.belajar\.id$/i.test(email)) {
      errs.email = "Wajib menggunakan email siswa @smk.belajar.id.";
    }
    if (!code) errs.activation_code = "Kode aktivasi wajib diisi.";
    if (!form.new_password) {
      errs.new_password = "Password baru wajib diisi.";
    } else if (form.new_password.length < 8 || !/^(?=.*[A-Za-z])(?=.*\d).+$/.test(form.new_password)) {
      errs.new_password = "Minimal 8 karakter dengan kombinasi huruf dan angka.";
    }
    if (form.password_confirmation !== form.new_password) {
      errs.password_confirmation = "Konfirmasi password tidak cocok.";
    }

    setFieldErrors(errs);
    if (Object.keys(errs).length) return;

    setError("");
    setNotice("");
    setLoading(true);

    const { ok, status, data } = await api("/api/v1/activate", {
      method: "POST",
      body: {
        email,
        activation_code: code,
        password: form.new_password,
        password_confirmation: form.password_confirmation,
      },
    });

    if (!ok) {
      if (status === 422 && data?.errors) {
        setFieldErrors({
          email: data.errors.email?.[0],
          activation_code: data.errors.activation_code?.[0],
          new_password: data.errors.password?.[0],
        });
      }
      setError(
        data?.message ||
          (status === 429
            ? "Terlalu banyak percobaan aktivasi. Coba lagi beberapa menit lagi."
            : "Aktivasi akun gagal. Periksa kembali data Anda.")
      );
      setLoading(false);
      return;
    }

    const token = data?.data?.token;
    const user = data?.data?.user;

    if (!token || !user) {
      setError("Respons aktivasi tidak valid.");
      setLoading(false);
      return;
    }

    setSession(token, user);
    router.visit(homePath(user.role), { replace: true });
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

          <div role="tablist" className="grid grid-cols-2 gap-1.5 rounded-2xl bg-slate-100 p-1.5 mb-6">
            <button
              type="button"
              role="tab"
              aria-selected={mode === "login"}
              onClick={() => switchMode("login")}
              className={`flex items-center justify-center gap-1.5 rounded-xl py-2.5 px-3 text-xs font-bold transition-all cursor-pointer min-h-[40px] ${
                mode === "login"
                  ? "bg-white text-emerald-800 shadow-xs"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>Masuk Akun</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={mode === "activate"}
              onClick={() => switchMode("activate")}
              className={`flex items-center justify-center gap-1.5 rounded-xl py-2.5 px-3 text-xs font-bold transition-all cursor-pointer min-h-[40px] ${
                mode === "activate"
                  ? "bg-white text-emerald-800 shadow-xs"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              <KeyRound className="w-3.5 h-3.5" />
              <span>Aktivasi Siswa</span>
            </button>
          </div>

          {mode === "login" ? (
            <>
              <h1 className="text-xl sm:text-2xl font-bold text-slate-900 text-center">
                Masuk ke SIPKL
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 mt-1.5 mb-6 text-center">
                Siswa masuk dengan email <span className="font-semibold text-slate-700">@smk.belajar.id</span> yang sudah diaktivasi.
              </p>

              <form onSubmit={handleLogin} noValidate className="space-y-4">
                <div className="space-y-1.5">
                  <label htmlFor="email" className="block text-xs font-semibold text-slate-600">
                    Email
                  </label>
                  <input
                    id="email"
                    type="email"
                    value={form.email}
                    onChange={update("email")}
                    disabled={loading}
                    autoComplete="username"
                    placeholder="nama@smk.belajar.id"
                    className={inputClass(!!fieldErrors.email)}
                  />
                  {fieldErrors.email && (
                    <p className="text-[11px] font-medium text-rose-600">{fieldErrors.email}</p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="password" className="block text-xs font-semibold text-slate-600">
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
                      aria-label={showPw ? "Sembunyikan password" : "Tampilkan password"}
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
                Baru pertama kali masuk sebagai siswa?{" "}
                <button
                  type="button"
                  onClick={() => switchMode("activate")}
                  className="font-bold text-emerald-700 hover:underline cursor-pointer"
                >
                  Aktivasi dengan kode dari Admin
                </button>
              </p>
            </>
          ) : (
            <>
              <h1 className="text-xl sm:text-2xl font-bold text-slate-900 text-center">
                Aktivasi Akun Siswa
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 mt-1.5 mb-5 text-center">
                Masukkan email <span className="font-semibold text-slate-700">@smk.belajar.id</span>, kode aktivasi dari Admin, dan buat password pribadi Anda.
              </p>

              {notice && (
                <div className="mb-4 flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                  <CheckCircle2 className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <span>{notice}</span>
                </div>
              )}

              <form onSubmit={handleActivate} noValidate className="space-y-3.5">
                <div className="space-y-1">
                  <label htmlFor="act-email" className="block text-xs font-semibold text-slate-600">
                    Email Belajar.id
                  </label>
                  <input
                    id="act-email"
                    type="email"
                    value={form.email}
                    onChange={update("email")}
                    disabled={loading}
                    autoComplete="email"
                    placeholder="nama@smk.belajar.id"
                    className={inputClass(!!fieldErrors.email)}
                  />
                  {fieldErrors.email && (
                    <p className="text-[11px] font-medium text-rose-600">{fieldErrors.email}</p>
                  )}
                </div>

                <div className="space-y-1">
                  <label htmlFor="act-code" className="block text-xs font-semibold text-slate-600">
                    Kode Aktivasi (Berlaku 14 Hari)
                  </label>
                  <input
                    id="act-code"
                    type="text"
                    value={form.activation_code}
                    onChange={update("activation_code")}
                    disabled={loading}
                    placeholder="SMK2-XXXXXX"
                    className={`${inputClass(!!fieldErrors.activation_code)} font-mono tracking-wider uppercase`}
                  />
                  {fieldErrors.activation_code && (
                    <p className="text-[11px] font-medium text-rose-600">{fieldErrors.activation_code}</p>
                  )}
                </div>

                <div className="space-y-1">
                  <label htmlFor="act-pw" className="block text-xs font-semibold text-slate-600">
                    Buat Password Baru
                  </label>
                  <div className="relative">
                    <input
                      id="act-pw"
                      type={showPw ? "text" : "password"}
                      value={form.new_password}
                      onChange={update("new_password")}
                      disabled={loading}
                      autoComplete="new-password"
                      placeholder="Minimal 8 karakter (huruf & angka)"
                      className={`${inputClass(!!fieldErrors.new_password)} pr-11`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPw((v) => !v)}
                      aria-label={showPw ? "Sembunyikan password" : "Tampilkan password"}
                      className="absolute inset-y-0 right-0 px-3.5 text-slate-400 hover:text-slate-700 cursor-pointer"
                    >
                      {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  {fieldErrors.new_password && (
                    <p className="text-[11px] font-medium text-rose-600">{fieldErrors.new_password}</p>
                  )}
                </div>

                <div className="space-y-1">
                  <label htmlFor="act-pw-confirm" className="block text-xs font-semibold text-slate-600">
                    Konfirmasi Password Baru
                  </label>
                  <input
                    id="act-pw-confirm"
                    type={showPw ? "text" : "password"}
                    value={form.password_confirmation}
                    onChange={update("password_confirmation")}
                    disabled={loading}
                    autoComplete="new-password"
                    placeholder="Ulangi password baru"
                    className={inputClass(!!fieldErrors.password_confirmation)}
                  />
                  {fieldErrors.password_confirmation && (
                    <p className="text-[11px] font-medium text-rose-600">
                      {fieldErrors.password_confirmation}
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
                      <Loader2 className="w-4 h-4 animate-spin" /> Mengaktivasi Akun...
                    </>
                  ) : (
                    "Aktivasi & Masuk"
                  )}
                </button>
              </form>

              <p className="text-[11px] text-slate-400 text-center mt-5">
                Sudah pernah aktivasi?{" "}
                <button
                  type="button"
                  onClick={() => switchMode("login")}
                  className="font-bold text-emerald-700 hover:underline cursor-pointer"
                >
                  Masuk dengan password Anda
                </button>
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default LoginPage;
