import React, { useEffect, useRef, useState } from "react";
import { Link, router } from "@inertiajs/react";
import {
  AlertCircle,
  ArrowLeft,
  ChevronRight,
  Eye,
  EyeOff,
  Headphones,
  KeyRound,
  Loader2,
  UserX,
  X,
} from "lucide-react";
import { consumeSessionNotice, homePath, isLoggedIn, onAuthChange, setSession } from "../utils/auth";
import { api } from "../utils/api";
import Logo from "../assets/logo sipkl.png";

const inputClass = (hasError) =>
  `w-full px-3.5 py-2.5 sm:py-3 bg-slate-50 border rounded-xl text-xs sm:text-sm outline-none transition focus:ring-2 disabled:opacity-60 min-h-[44px] ${
    hasError
      ? "border-rose-400 focus:ring-rose-200"
      : "border-slate-200 focus:border-emerald-500 focus:ring-emerald-200"
  }`;

const HELP_TOPICS = [
  {
    id: "forgot_pw",
    icon: KeyRound,
    question: "Lupa kata sandi / password",
    answer:
      "Demi keamanan data PKL, reset kata sandi dilakukan langsung oleh Admin Pokja PKL sekolah. Silakan hubungi Admin melalui WhatsApp dengan menyertakan nama lengkap, peran (Siswa/Guru/Mentor), dan email terdaftar.",
  },
  {
    id: "failed_login",
    icon: AlertCircle,
    question: "Email atau password ditolak",
    answer:
      "Pastikan email yang dimasukkan sudah didaftarkan oleh Pokja PKL dan tidak ada spasi berlebih. Jika Anda pembimbing industri, pastikan Pembimbing Utama (PIC) perusahaan sudah membuatkan akun Anda.",
  },
  {
    id: "inactive",
    icon: UserX,
    question: "Akun belum aktif / dinonaktifkan",
    answer:
      "Akun yang berstatus nonaktif tidak dapat masuk ke sistem. Hubungi Admin Pokja PKL sekolah untuk memverifikasi dan mengaktifkan kembali akun Anda.",
  },
];

function WhatsAppIcon({ className = "w-4 h-4" }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M20.52 3.48A11.86 11.86 0 0 0 12.07 0C5.5 0 .16 5.34.16 11.91c0 2.1.55 4.15 1.59 5.96L0 24l6.3-1.65a11.87 11.87 0 0 0 5.77 1.47h.01c6.57 0 11.91-5.34 11.91-11.91 0-3.18-1.24-6.17-3.47-8.43ZM12.08 21.8h-.01a9.87 9.87 0 0 1-5.03-1.38l-.36-.21-3.74.98 1-3.65-.24-.37a9.86 9.86 0 0 1-1.51-5.26c0-5.45 4.44-9.89 9.9-9.89 2.64 0 5.13 1.03 7 2.9a9.83 9.83 0 0 1 2.89 7c0 5.46-4.44 9.88-9.9 9.88Zm5.43-7.41c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.16-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.49-1.77-1.66-2.07-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.61-.92-2.21-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48 0 1.46 1.07 2.88 1.21 3.07.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.69.63.71.23 1.36.2 1.87.12.57-.09 1.76-.72 2.01-1.41.25-.7.25-1.29.17-1.41-.07-.13-.27-.2-.57-.35Z" />
    </svg>
  );
}

function LoginPage() {
  const [form, setForm] = useState({
    email: "",
    password: "",
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState("");
  const [sessionNotice, setSessionNotice] = useState(() => consumeSessionNotice());
  const [loading, setLoading] = useState(false);

  // State Floating Chat Bantuan
  const [chatOpen, setChatOpen] = useState(false);
  const [selectedTopicId, setSelectedTopicId] = useState(null);
  const [supportInfo, setSupportInfo] = useState({
    admin_name: "Admin Pokja PKL",
    jabatan: "Koordinator Pokja PKL",
    phone_display: null,
    wa_number: null,
  });
  const chatBodyRef = useRef(null);

  useEffect(() => {
    const syncRedirect = () => {
      if (isLoggedIn()) {
        router.visit(homePath(), { replace: true });
      }
    };
    syncRedirect();
    return onAuthChange(syncRedirect);
  }, []);

  useEffect(() => {
    let active = true;
    api("/api/v1/login-help").then(({ ok, data }) => {
      if (active && ok && data?.data) {
        setSupportInfo((prev) => ({ ...prev, ...data.data }));
      }
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!chatOpen) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") setChatOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [chatOpen]);

  useEffect(() => {
    if (chatOpen && chatBodyRef.current) {
      chatBodyRef.current.scrollTo({
        top: chatBodyRef.current.scrollHeight,
        behavior: "smooth",
      });
    }
  }, [chatOpen, selectedTopicId]);

  if (isLoggedIn()) return null;

  const update = (field) => (e) => {
    setForm((f) => ({ ...f, [field]: e.target.value }));
    setFieldErrors((er) => ({ ...er, [field]: undefined }));
    setError("");
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    const email = form.email.trim().toLowerCase();

    const errs = {};
    if (!email) errs.email = "Email wajib diisi.";
    if (!form.password) errs.password = "Kata sandi wajib diisi.";
    setFieldErrors(errs);
    if (Object.keys(errs).length) return;

    setError("");
    setLoading(true);

    const { ok, status, data } = await api("/api/v1/login", {
      method: "POST",
      body: { email, password: form.password, portal: "public" },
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
            : "Tidak dapat terhubung ke server.")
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

  const activeTopic = HELP_TOPICS.find((t) => t.id === selectedTopicId) || null;

  const buildWhatsappUrl = () => {
    if (!supportInfo.wa_number) return null;
    const typedEmail = form.email.trim();
    const topicText = activeTopic ? ` terkait "${activeTopic.question}"` : "";
    const emailText = typedEmail ? `\nEmail terdaftar: ${typedEmail}` : "";
    const text = `Halo ${supportInfo.admin_name}, saya membutuhkan bantuan login akun SIPKL${topicText}.${emailText}\nNama Lengkap:\nPeran (Siswa/Guru/Mentor):`;
    return `https://wa.me/${supportInfo.wa_number}?text=${encodeURIComponent(text)}`;
  };

  const waUrl = buildWhatsappUrl();

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-gray-50 p-4 sm:p-6 font-poppins overflow-x-hidden">
      <div className="w-full max-w-md">
        <div className="bg-white px-6 py-7 sm:p-8 rounded-3xl shadow-md border border-slate-100">
          <Link
            href="/"
            title="Kembali ke Beranda SIPKL"
            className="mx-auto mb-5 block w-fit transition-transform hover:scale-[1.02]"
          >
            <img
              src={Logo}
              alt="Logo SIPKL"
              className="h-12 sm:h-14 w-auto object-contain mx-auto"
            />
          </Link>

          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 text-center">
            Masuk ke SIPKL
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1.5 mb-6 text-center">
            Masuk menggunakan email terdaftar untuk akun{" "}
            <span className="font-semibold text-slate-700">Siswa, Guru, atau Mentor</span>.
          </p>

          {sessionNotice && (
            <div
              role="status"
              className="mb-4 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs font-medium text-amber-900"
            >
              {sessionNotice}
            </div>
          )}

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
                placeholder="nama@email.com"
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

          <p className="mt-5 text-center text-xs leading-relaxed text-slate-400">
            Lupa kata sandi atau kendala masuk?{" "}
            <button
              type="button"
              onClick={() => setChatOpen(true)}
              className="font-semibold text-emerald-700 hover:text-emerald-800 hover:underline cursor-pointer"
            >
              Hubungi Admin Pokja PKL
            </button>
          </p>

          <div className="mt-5 border-t border-slate-100 pt-4 text-center">
            <Link
              href="/"
              className="inline-flex items-center justify-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold text-slate-500 transition hover:bg-slate-50 hover:text-emerald-800"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Kembali ke Beranda</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Floating Help Widget */}
      <div className="fixed bottom-5 right-5 sm:bottom-6 sm:right-6 z-50 flex flex-col items-end">
        {chatOpen && (
          <div
            role="dialog"
            aria-label="Pusat Bantuan Login SIPKL"
            className="mb-3.5 w-[calc(100vw-2.5rem)] max-w-[376px] overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-[0_20px_50px_-12px_rgba(13,59,34,0.25)] transition-all"
          >
            {/* Header */}
            <div className="relative bg-gradient-to-br from-[#0D3B22] via-[#104729] to-[#145833] px-4 py-4 text-white">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/12 ring-1 ring-white/15 backdrop-blur-xs">
                    <Headphones className="h-5 w-5 text-amber-300" />
                    <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-emerald-400 ring-2 ring-[#0D3B22]" />
                  </div>
                  <div>
                    <h2 className="text-[13px] font-bold tracking-tight text-white">
                      Pusat Bantuan Login
                    </h2>
                    <p className="mt-0.5 text-[11px] text-emerald-100/85">
                      {supportInfo.jabatan} • Siap membantu
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setChatOpen(false)}
                  aria-label="Tutup panel bantuan"
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-emerald-100/80 transition hover:bg-white/10 hover:text-white cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Body */}
            <div
              ref={chatBodyRef}
              className="max-h-[340px] space-y-3.5 overflow-y-auto bg-[#F8FAFC] p-4 text-xs"
            >
              {/* Pesan Sambutan */}
              <div className="flex items-start gap-2.5">
                <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#0D3B22] text-[10px] font-bold text-amber-300">
                  PKL
                </div>
                <div className="rounded-2xl rounded-tl-sm border border-slate-200/80 bg-white px-3.5 py-2.5 text-[12px] leading-relaxed text-slate-700 shadow-2xs">
                  Halo! Ada kendala saat masuk ke akun SIPKL? Silakan pilih topik bantuan di bawah ini:
                </div>
              </div>

              {!activeTopic ? (
                /* Daftar Topik Terstruktur */
                <div className="space-y-2 pl-9">
                  {HELP_TOPICS.map((topic) => {
                    const Icon = topic.icon;
                    return (
                      <button
                        key={topic.id}
                        type="button"
                        onClick={() => setSelectedTopicId(topic.id)}
                        className="group flex w-full items-center justify-between gap-2.5 rounded-xl border border-slate-200/90 bg-white px-3 py-2.5 text-left transition-all hover:border-emerald-600/50 hover:bg-emerald-50/50 hover:shadow-2xs active:scale-[0.99] cursor-pointer"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700 transition-colors group-hover:bg-emerald-700 group-hover:text-white">
                            <Icon className="h-3.5 w-3.5" />
                          </span>
                          <span className="truncate text-[12px] font-semibold text-slate-700 group-hover:text-emerald-950">
                            {topic.question}
                          </span>
                        </div>
                        <ChevronRight className="h-4 w-4 shrink-0 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-emerald-700" />
                      </button>
                    );
                  })}
                </div>
              ) : (
                /* Tampilan Percakapan Topik Terpilih */
                <div className="space-y-3">
                  <div className="flex justify-end">
                    <div className="max-w-[82%] rounded-2xl rounded-br-sm bg-[#0D3B22] px-3.5 py-2.5 text-[12px] font-medium text-white shadow-2xs">
                      {activeTopic.question}
                    </div>
                  </div>

                  <div className="flex items-start gap-2.5">
                    <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#0D3B22] text-[10px] font-bold text-amber-300">
                      PKL
                    </div>
                    <div className="space-y-2.5 rounded-2xl rounded-tl-sm border border-slate-200/80 bg-white px-3.5 py-3 text-[12px] leading-relaxed text-slate-700 shadow-2xs">
                      <p>{activeTopic.answer}</p>
                      <button
                        type="button"
                        onClick={() => setSelectedTopicId(null)}
                        className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-700 hover:text-emerald-900 cursor-pointer"
                      >
                        <ArrowLeft className="h-3 w-3" />
                        <span>Pilih topik bantuan lainnya</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Footer CTA */}
            <div className="border-t border-slate-100 bg-white p-3.5">
              {waUrl ? (
                <div className="space-y-1.5">
                  <a
                    href={waUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#16A34A] px-4 py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-[#15803D] active:scale-[0.99]"
                  >
                    <WhatsAppIcon className="h-4 w-4" />
                    <span>Hubungi via WhatsApp</span>
                  </a>
                  <p className="text-center text-[10px] text-slate-400">
                    Terhubung langsung dengan {supportInfo.admin_name}
                  </p>
                </div>
              ) : (
                <p className="rounded-xl border border-slate-200/70 bg-slate-50 px-3 py-2.5 text-center text-[11px] leading-relaxed text-slate-600">
                  Silakan datang ke ruang{" "}
                  <span className="font-semibold text-slate-800">Pokja PKL sekolah</span> untuk
                  bantuan reset kata sandi atau pengecekan akun.
                </p>
              )}
            </div>
          </div>
        )}

        {/* Tombol Bulat Floating Trigger */}
        <div className="group relative flex items-center">
          {!chatOpen && (
            <span className="pointer-events-none mr-3 hidden rounded-xl border border-slate-200/80 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-md opacity-0 transition-all duration-200 group-hover:opacity-100 sm:block">
              Butuh bantuan login?
            </span>
          )}
          <button
            type="button"
            onClick={() => setChatOpen((v) => !v)}
            aria-expanded={chatOpen}
            aria-label={chatOpen ? "Tutup bantuan login" : "Buka bantuan login"}
            className="relative flex h-13 w-13 items-center justify-center rounded-full bg-[#0D3B22] text-white shadow-[0_10px_25px_-5px_rgba(13,59,34,0.45)] transition-all duration-200 hover:scale-105 hover:bg-[#134e2e] active:scale-95 cursor-pointer"
          >
            {chatOpen ? (
              <X className="h-5 w-5 text-white" />
            ) : (
              <>
                <Headphones className="h-6 w-6 text-amber-300" />
                <span className="absolute top-0.5 right-0.5 flex h-3 w-3">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex h-3 w-3 rounded-full bg-emerald-400 ring-2 ring-white" />
                </span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

export default LoginPage;
