import React, { useState } from "react";
import { Link, Navigate, useNavigate } from '../../utils/router';
import { GoogleLogin } from "@react-oauth/google";
import { ArrowLeft, Eye, EyeOff, Loader2 } from "lucide-react";
import { isLoggedIn, setSession } from "../../utils/auth";
import Logo from "../../assets/logo sipkl.png";
import { makeDevToken, mockLogin } from "../../utils/mockAuth";
import { getGuruSession, loginGuru } from "../../utils/guruAuth";
import { getCurrentMentor } from "../../utils/mentorAuth";
import { changeMentorPassword, mentorLogin } from "../../utils/mentorData";

const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID;

const isValidEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);

// Selama development, login bisa memakai akun tiruan dari utils/mockAuth.js.
// Set VITE_USE_MOCK_AUTH=false di .env kalau backend sudah siap.
const USE_MOCK =
  import.meta.env.DEV && import.meta.env.VITE_USE_MOCK_AUTH !== "false";

// Tujuan setelah login, sesuai role akun.
const DASHBOARD = {
  siswa: "/dashboard",
  mentor: "/mentor",
  guru: "/guru/dashboard",
};
const GURU_GANTI_PASSWORD = "/guru/ganti-password";
const PESAN_GAGAL =
  "Email atau password salah, atau akun belum terdaftar di data sekolah.";
const PESAN_NONAKTIF = "Akun ini sudah dinonaktifkan. Hubungi admin sekolah.";

// Kalau sudah punya sesi aktif sebagai salah satu role, langsung arahkan ke dashboard-nya.
// Mentor dicek sebelum siswa karena token mentor dan siswa memakai penyimpanan yang sama.
function halamanSesiAktif() {
  const guru = getGuruSession();
  if (guru)
    return guru.passwordSementara ? GURU_GANTI_PASSWORD : DASHBOARD.guru;
  if (getCurrentMentor()) return DASHBOARD.mentor;
  if (isLoggedIn()) return DASHBOARD.siswa;
  return null;
}

// Mode mock: cek akun guru, lalu akun mentor.
// Hasil: { tujuan } (guru), { mentor }, { error }, atau null kalau bukan guru/mentor (lanjut cek siswa).
function cobaAkunGuruMentor(email, password) {
  const guru = loginGuru(email, password);
  if (guru.ok) {
    return {
      tujuan: guru.akun.passwordSementara
        ? GURU_GANTI_PASSWORD
        : DASHBOARD.guru,
    };
  }

  const mentor = mentorLogin(email, password);
  if (mentor.ok) return { mentor: mentor.mentor };
  if (mentor.reason === "inactive") return { error: PESAN_NONAKTIF };

  return null;
}

const inputClass = (hasError) =>
  `w-full px-3.5 py-3 bg-slate-50 border rounded-xl text-xs sm:text-sm outline-none transition focus:ring-2 disabled:opacity-60 ${
    hasError
      ? "border-rose-400 focus:ring-rose-200"
      : "border-slate-200 focus:border-emerald-500 focus:ring-emerald-200"
  }`;

function LoginPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: "", password: "" });
  const [fieldErrors, setFieldErrors] = useState({});
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  // Langkah ganti password untuk mentor yang login dengan kata sandi sementara
  const [step, setStep] = useState("login"); // "login" | "ganti"
  const [pending, setPending] = useState(null); // { id, passwordLama }
  const [pw, setPw] = useState({ baru: "", ulang: "" });

  // Sudah login -> tidak perlu lihat halaman login lagi
  const tujuanAktif = halamanSesiAktif();
  if (tujuanAktif) return <Navigate to={tujuanAktif} replace />;

  const update = (field) => (e) => {
    setForm((f) => ({ ...f, [field]: e.target.value }));
    setFieldErrors((er) => ({ ...er, [field]: undefined }));
    setError("");
  };

  const masukSebagaiMentor = (mentorId) => {
    setSession(makeDevToken({ role: "mentor", mentorId }));
    navigate(DASHBOARD.mentor, { replace: true });
  };

  // Menangani respons dari backend (dipakai login email/password dan login Google).
  // Backend sebaiknya mengirim { token, role } supaya bisa diarahkan ke dashboard yang tepat.
  const finishLogin = async (res) => {
    if (res.status === 401 || res.status === 403) {
      setError(PESAN_GAGAL);
      setLoading(false);
      return;
    }
    if (!res.ok) throw new Error(`HTTP ${res.status}`);

    const { token, role } = await res.json();
    if (!token) throw new Error("Token kosong");

    setSession(token);
    navigate(DASHBOARD[role] || DASHBOARD.siswa, { replace: true });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const email = form.email.trim();

    const errs = {};
    if (!email) errs.email = "Email wajib diisi.";
    else if (!isValidEmail(email)) errs.email = "Format email tidak valid.";
    if (!form.password) errs.password = "Kata sandi wajib diisi.";
    setFieldErrors(errs);
    if (Object.keys(errs).length) return;

    setError("");
    setLoading(true);
    try {
      if (USE_MOCK) {
        const hasil = cobaAkunGuruMentor(email, form.password);

        if (hasil?.error) {
          setError(hasil.error);
          setLoading(false);
          return;
        }
        if (hasil?.tujuan) {
          navigate(hasil.tujuan, { replace: true });
          return;
        }
        if (hasil?.mentor) {
          if (hasil.mentor.mustChange) {
            setPending({ id: hasil.mentor.id, passwordLama: form.password });
            setStep("ganti");
            setLoading(false);
            return;
          }
          masukSebagaiMentor(hasil.mentor.id);
          return;
        }
      }

      const res = USE_MOCK
        ? await mockLogin(email, form.password)
        : await fetch("/api/auth/login", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email, password: form.password }),
          });
      await finishLogin(res);
    } catch {
      setError("Server tidak bisa dihubungi. Coba lagi beberapa saat lagi.");
      setLoading(false);
    }
  };

  const handleGanti = (e) => {
    e.preventDefault();
    if (pw.baru.length < 6)
      return setError("Kata sandi baru minimal 6 karakter.");
    if (pw.baru === pending.passwordLama)
      return setError("Kata sandi baru harus berbeda dari kata sandi sementara.");
    if (pw.baru !== pw.ulang)
      return setError("Konfirmasi kata sandi tidak sama.");

    const res = changeMentorPassword(pending.id, pw.baru);
    if (!res.ok) return setError("Gagal mengganti password. Coba lagi.");
    masukSebagaiMentor(pending.id);
  };

  const batalGanti = () => {
    setStep("login");
    setPending(null);
    setPw({ baru: "", ulang: "" });
    setError("");
  };

  const handleGoogle = async ({ credential }) => {
    if (!credential) return setError("Login Google gagal. Coba lagi.");
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/google", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ credential }),
      });
      await finishLogin(res);
    } catch {
      setError("Server tidak bisa dihubungi. Coba lagi beberapa saat lagi.");
      setLoading(false);
    }
  };

  const handleDevLogin = () => {
    setSession(makeDevToken());
    navigate(DASHBOARD.siswa, { replace: true });
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-gray-50 p-4 font-poppins">
      <div className="w-full max-w-md space-y-4">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-xs font-semibold text-slate-500 hover:text-emerald-700 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" /> Kembali ke beranda
        </Link>

        <div className="bg-white p-6 sm:p-8 rounded-3xl shadow-md border border-slate-100">
          <img
            src={Logo}
            alt="Logo SIPKL"
            className="h-12 sm:h-14 w-auto object-contain mx-auto mb-5"
          />

          {step === "login" ? (
            <>
              <h1 className="text-xl sm:text-2xl font-bold text-slate-900 text-center">
                Masuk ke SIPKL
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 mt-2 mb-6 text-center">
                Masukkan email dan password akunmu. Kamu akan langsung diarahkan
                sesuai peranmu.
              </p>

              {/* FORM EMAIL & PASSWORD */}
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
                    placeholder="nama@email.com"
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
                  className="w-full py-3 bg-emerald-700 hover:bg-emerald-800 disabled:opacity-70 disabled:cursor-not-allowed text-white text-xs sm:text-sm font-semibold rounded-xl transition-all active:scale-95 flex items-center justify-center gap-2 cursor-pointer"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />{" "}
                      Memverifikasi...
                    </>
                  ) : (
                    "Masuk"
                  )}
                </button>
              </form>

              {/* LOGIN GOOGLE (opsional, hanya muncul kalau Client ID sudah diisi) */}
              {GOOGLE_CLIENT_ID && (
                <>
                  <div className="flex items-center gap-3 my-5">
                    <div className="h-px flex-1 bg-slate-200" />
                    <span className="text-[11px] font-semibold text-slate-400">
                      atau
                    </span>
                    <div className="h-px flex-1 bg-slate-200" />
                  </div>
                  <div
                    className={`flex justify-center ${loading ? "opacity-50 pointer-events-none" : ""}`}
                  >
                    <GoogleLogin
                      onSuccess={handleGoogle}
                      onError={() => setError("Login Google gagal. Coba lagi.")}
                      text="signin_with"
                      shape="pill"
                      locale="id"
                    />
                  </div>
                </>
              )}

              {/* Hanya muncul saat development (npm run dev), hilang di build produksi */}
              {import.meta.env.DEV && (
                <div className="mt-6 pt-6 border-t border-dashed border-slate-200">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-2">
                    Mode development
                  </p>
                  <button
                    type="button"
                    onClick={handleDevLogin}
                    className="w-full py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs sm:text-sm font-semibold rounded-xl transition-all active:scale-95 cursor-pointer"
                  >
                    Masuk ke Dashboard (Simulasi)
                  </button>
                  <div className="mt-3 space-y-0.5 rounded-xl bg-slate-50 p-3 text-[11px] leading-relaxed text-slate-500">
                    <p className="font-bold text-slate-600">Akun uji guru</p>
                    <p>budiarti@smkn2-pekanbaru.sch.id / guru12345</p>
                    <p>
                      budi@smkn2-pekanbaru.sch.id / sementara1 (wajib ganti
                      password)
                    </p>
                    <p className="pt-1.5 font-bold text-slate-600">
                      Akun uji mentor
                    </p>
                    <p>ahmad@netviro.co.id / mentor123</p>
                    <p>
                      sari@riaudigital.co.id / sementara1 (wajib ganti password)
                    </p>
                  </div>
                </div>
              )}
            </>
          ) : (
            <>
              <h1 className="text-xl font-bold text-slate-900 text-center">
                Ganti kata sandi
              </h1>
              <p className="text-xs text-slate-500 mt-2 mb-6 text-center">
                Ini login pertamamu dengan kata sandi sementara. Buat password
                baru untuk melanjutkan.
              </p>
              <form onSubmit={handleGanti} noValidate className="space-y-4">
                <div className="space-y-1.5">
                  <label
                    htmlFor="baru"
                    className="block text-xs font-semibold text-slate-600"
                  >
                    Kata sandi baru (minimal 6 karakter)
                  </label>
                  <input
                    id="baru"
                    type="password"
                    value={pw.baru}
                    onChange={(e) => {
                      setPw({ ...pw, baru: e.target.value });
                      setError("");
                    }}
                    autoComplete="new-password"
                    className={inputClass(false)}
                  />
                </div>
                <div className="space-y-1.5">
                  <label
                    htmlFor="ulang"
                    className="block text-xs font-semibold text-slate-600"
                  >
                    Ulangi kata sandi baru
                  </label>
                  <input
                    id="ulang"
                    type="password"
                    value={pw.ulang}
                    onChange={(e) => {
                      setPw({ ...pw, ulang: e.target.value });
                      setError("");
                    }}
                    autoComplete="new-password"
                    className={inputClass(false)}
                  />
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
                  className="w-full py-3 bg-emerald-700 hover:bg-emerald-800 text-white text-xs sm:text-sm font-semibold rounded-xl transition-all active:scale-95 cursor-pointer"
                >
                  Simpan & masuk
                </button>
                <button
                  type="button"
                  onClick={batalGanti}
                  className="w-full py-2 text-xs font-semibold text-slate-500 hover:text-slate-800 cursor-pointer"
                >
                  Kembali ke login
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default LoginPage;
