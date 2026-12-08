import React, { useEffect, useMemo, useState } from "react";
import { Link, router } from "@inertiajs/react";
import {
  AlertCircle,
  ArrowLeft,
  Building2,
  CheckCircle2,
  Eye,
  EyeOff,
  GraduationCap,
  KeyRound,
  Loader2,
  MailCheck,
  ShieldCheck,
  UserCheck,
} from "lucide-react";
import { api } from "../utils/api";
import { homePath, setSession } from "../utils/auth";
import Logo from "../assets/logo sipkl.png";

const ROLE_INFO = {
  siswa: {
    label: "Siswa PKL",
    subtitle: "Lengkapi data akademik dan kontak aktif Anda untuk mulai menggunakan SIPKL.",
    badgeClass: "bg-emerald-50 text-emerald-800 border-emerald-200",
    icon: GraduationCap,
  },
  guru: {
    label: "Guru Pembimbing",
    subtitle: "Lengkapi identitas pembimbing sekolah dan kontak aktif Anda.",
    badgeClass: "bg-indigo-50 text-indigo-800 border-indigo-200",
    icon: UserCheck,
  },
  mentor: {
    label: "Mitra Industri / Pembimbing DUDI",
    subtitle: "Lengkapi profil perusahaan mitra dan jabatan Anda sebagai pembimbing industri.",
    badgeClass: "bg-sky-50 text-sky-800 border-sky-200",
    icon: Building2,
  },
  admin: {
    label: "Administrator Pokja PKL",
    subtitle: "Konfirmasi profil administrator dan buat kata sandi akun Anda.",
    badgeClass: "bg-amber-50 text-amber-800 border-amber-200",
    icon: ShieldCheck,
  },
};

const inputClass = (hasError) =>
  `w-full rounded-xl border bg-slate-50 px-3.5 py-2.5 text-xs sm:text-sm text-slate-900 outline-none transition focus:bg-white focus:ring-2 disabled:opacity-60 min-h-[42px] ${
    hasError
      ? "border-rose-400 focus:border-rose-500 focus:ring-rose-200"
      : "border-slate-200 focus:border-emerald-600 focus:ring-emerald-200"
  }`;

function formatIndonesianPhone(raw, isBlur = false) {
  const value = String(raw || "");
  let digits = value.replace(/\D/g, "");
  if (!digits) return "";
  if (digits.startsWith("62")) {
    digits = digits.slice(0, 14);
    if (/^628\d{9,12}$/.test(digits)) {
      const local = digits.slice(2);
      return `+62 ${local.slice(0, 3)}-${local.slice(3, 7)}-${local.slice(7)}`;
    }
    if (isBlur && /^628\d{8,12}$/.test(digits)) {
      const local = digits.slice(2);
      return `+62 ${local.slice(0, 3)}-${local.slice(3, 7)}-${local.slice(7)}`;
    }
    return value.trim().startsWith("+") ? `+${digits}` : digits;
  }
  digits = digits.slice(0, 13);
  if (/^08\d{9,11}$/.test(digits)) {
    const local = digits.slice(1);
    return `+62 ${local.slice(0, 3)}-${local.slice(3, 7)}-${local.slice(7)}`;
  }
  if (isBlur && /^08\d{8,11}$/.test(digits)) {
    const local = digits.slice(1);
    return `+62 ${local.slice(0, 3)}-${local.slice(3, 7)}-${local.slice(7)}`;
  }
  if (/^0[1-79]\d{2,11}$/.test(digits) && value.includes("-")) {
    const dashIdx = value.indexOf("-");
    if (dashIdx > 0 && dashIdx <= 5) {
      return `${digits.slice(0, dashIdx)}-${digits.slice(dashIdx)}`;
    }
  }
  return digits;
}

export default function ActivateAccount() {
  const initialQuery = useMemo(() => {
    if (typeof window === "undefined") return { email: "", token: "" };
    const params = new URLSearchParams(window.location.search);
    return {
      email: (params.get("email") || "").trim(),
      token: (params.get("token") || params.get("code") || "").trim(),
    };
  }, []);

  const [lookupForm, setLookupForm] = useState({
    email: initialQuery.email,
    token: initialQuery.token,
  });

  const [inspecting, setInspecting] = useState(Boolean(initialQuery.email && initialQuery.token));
  const [inspectError, setInspectError] = useState("");
  const [alreadyActivated, setAlreadyActivated] = useState(false);
  const [invitation, setInvitation] = useState(null);

  const [form, setForm] = useState({
    name: "",
    password: "",
    password_confirmation: "",
    no_telp: "",
    alamat: "",
    // Siswa
    nisn: "",
    kelas: "",
    jurusan: "",
    // Guru
    nip: "",
    nuptk: "",
    bidang_keahlian: "",
    // Mentor & Perusahaan
    jabatan: "PIC / Pembimbing Industri",
    nama_perusahaan: "",
    bidang_usaha: "",
    alamat_perusahaan: "",
    no_telp_perusahaan: "",
    website: "",
  });

  const [fieldErrors, setFieldErrors] = useState({});
  const [submitError, setSubmitError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [showPw, setShowPw] = useState(false);
  const [showConfirmPw, setShowConfirmPw] = useState(false);

  async function verifyInvitation(emailVal, tokenVal) {
    const cleanEmail = String(emailVal || "").trim().toLowerCase();
    const cleanToken = String(tokenVal || "").trim().toUpperCase();

    if (!cleanEmail || !cleanToken) {
      setInspectError("Masukkan email terdaftar dan kode aktivasi dari undangan email Anda.");
      return;
    }

    setInspecting(true);
    setInspectError("");
    setAlreadyActivated(false);

    const query = new URLSearchParams({ email: cleanEmail, token: cleanToken }).toString();
    const { ok, data } = await api(`/api/v1/activation/inspect?${query}`);

    if (!ok || !data?.data) {
      setInvitation(null);
      setAlreadyActivated(Boolean(data?.already_activated));
      setInspectError(
        data?.message || "Tautan atau kode aktivasi tidak valid atau sudah kedaluwarsa."
      );
      setInspecting(false);
      return;
    }

    const info = data.data;
    const p = info.profile || {};
    const comp = p.perusahaan || {};

    setInvitation({
      ...info,
      token: cleanToken,
    });

    setForm((prev) => ({
      ...prev,
      name: info.name || "",
      no_telp: formatIndonesianPhone(p.no_telp || "", true),
      alamat: p.alamat || "",
      nisn: p.nisn || "",
      kelas: p.kelas || "",
      jurusan: p.jurusan || "",
      nip: p.nip || "",
      nuptk: p.nuptk || "",
      bidang_keahlian: p.bidang_keahlian || "",
      jabatan: p.jabatan || (info.role === "mentor" ? "PIC / Pembimbing Industri" : "Admin Pokja PKL"),
      nama_perusahaan: comp.nama || "",
      bidang_usaha: comp.bidang_usaha || "",
      alamat_perusahaan: comp.alamat || "",
      no_telp_perusahaan: formatIndonesianPhone(comp.no_telp || "", true),
      website: comp.website || "",
    }));

    setInspecting(false);
  }

  useEffect(() => {
    if (initialQuery.email && initialQuery.token) {
      verifyInvitation(initialQuery.email, initialQuery.token);
    }
  }, [initialQuery.email, initialQuery.token]);

  const updateField = (key) => (e) => {
    const val = e.target.value;
    setForm((prev) => ({ ...prev, [key]: val }));
    setFieldErrors((prev) => ({ ...prev, [key]: undefined }));
    setSubmitError("");
  };

  async function handleSubmitActivation(e) {
    e.preventDefault();
    if (!invitation || submitting) return;

    setFieldErrors({});
    setSubmitError("");
    setSubmitting(true);

    const payload = {
      email: invitation.email,
      activation_code: invitation.token,
      name: form.name.trim(),
      password: form.password,
      password_confirmation: form.password_confirmation,
      no_telp: form.no_telp.trim(),
      alamat: form.alamat.trim() || null,
    };

    if (invitation.role === "siswa") {
      payload.nisn = form.nisn.trim();
      payload.kelas = form.kelas.trim();
      payload.jurusan = form.jurusan.trim();
    } else if (invitation.role === "guru") {
      payload.nip = form.nip.trim() || null;
      payload.nuptk = form.nuptk.trim() || null;
      payload.bidang_keahlian = form.bidang_keahlian.trim();
    } else if (invitation.role === "mentor") {
      payload.jabatan = form.jabatan.trim();
      payload.nama_perusahaan = form.nama_perusahaan.trim();
      payload.bidang_usaha = form.bidang_usaha.trim() || null;
      payload.alamat_perusahaan = form.alamat_perusahaan.trim();
      payload.no_telp_perusahaan = form.no_telp_perusahaan.trim() || null;
      payload.website = form.website.trim() || null;
    } else {
      payload.jabatan = form.jabatan.trim() || "Admin Pokja PKL";
    }

    const { ok, status, data } = await api("/api/v1/activate", {
      method: "POST",
      body: payload,
    });

    if (!ok) {
      if (status === 422 && data?.errors) {
        const mapped = {};
        Object.entries(data.errors).forEach(([k, msgs]) => {
          mapped[k] = Array.isArray(msgs) ? msgs[0] : String(msgs);
        });
        setFieldErrors(mapped);
      }
      setSubmitError(
        data?.message || "Aktivasi akun gagal. Periksa kembali kelengkapan data Anda."
      );
      setSubmitting(false);
      return;
    }

    const token = data?.data?.token;
    const user = data?.data?.user;

    if (token && user) {
      setSession(token, user);
      router.visit(homePath(user.role), { replace: true });
      return;
    }

    router.visit("/login", { replace: true });
  }

  const roleMeta = invitation ? ROLE_INFO[invitation.role] || ROLE_INFO.siswa : null;
  const RoleIcon = roleMeta?.icon || MailCheck;

  return (
    <div className="min-h-screen w-full bg-[#F5F7F6] px-4 py-8 sm:px-6 flex items-center justify-center font-poppins">
      <div className={`w-full ${invitation ? "max-w-2xl" : "max-w-md"} transition-all`}>
        <div className="rounded-3xl border border-slate-200/80 bg-white px-6 py-7 sm:p-8 shadow-sm">
          <Link
            href="/"
            className="mx-auto mb-5 block w-fit transition-transform hover:scale-[1.02]"
          >
            <img
              src={Logo}
              alt="Logo SIPKL"
              className="mx-auto h-12 sm:h-14 w-auto object-contain"
            />
          </Link>

          {inspecting ? (
            <div className="py-10 text-center space-y-3">
              <Loader2 className="mx-auto h-8 w-8 animate-spin text-[#1B5E3A]" />
              <p className="text-sm font-semibold text-slate-800">
                Memeriksa undangan aktivasi akun...
              </p>
              <p className="text-xs text-slate-500">
                Mohon tunggu sebentar, sistem sedang memverifikasi tautan Anda.
              </p>
            </div>
          ) : !invitation ? (
            <div>
              <h1 className="text-center text-xl sm:text-2xl font-bold text-slate-900">
                Aktivasi Akun SIPKL
              </h1>
              <p className="mt-1.5 mb-6 text-center text-xs sm:text-sm text-slate-500">
                Masukkan email terdaftar dan kode aktivasi yang Anda terima dari undangan Pokja PKL.
              </p>

              {inspectError && (
                <div
                  role="alert"
                  className={`mb-4 rounded-2xl border p-3.5 text-xs ${
                    alreadyActivated
                      ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                      : "border-rose-200 bg-rose-50 text-rose-700"
                  }`}
                >
                  <div className="flex items-start gap-2.5">
                    {alreadyActivated ? (
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
                    ) : (
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                    )}
                    <div className="space-y-2">
                      <p className="font-medium leading-relaxed">{inspectError}</p>
                      {alreadyActivated && (
                        <Link
                          href="/login"
                          className="inline-flex items-center gap-1.5 rounded-xl bg-[#1B5E3A] px-3.5 py-1.5 font-bold text-white hover:bg-[#154A2E]"
                        >
                          Lanjut ke Halaman Login
                        </Link>
                      )}
                    </div>
                  </div>
                </div>
              )}

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  verifyInvitation(lookupForm.email, lookupForm.token);
                }}
                className="space-y-4"
              >
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-600">
                    Email Terdaftar
                  </label>
                  <input
                    type="email"
                    required
                    value={lookupForm.email}
                    onChange={(e) =>
                      setLookupForm((prev) => ({ ...prev, email: e.target.value }))
                    }
                    placeholder="nama@email.com"
                    className={inputClass(false)}
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-600">
                    Kode Aktivasi
                  </label>
                  <input
                    type="text"
                    required
                    value={lookupForm.token}
                    onChange={(e) =>
                      setLookupForm((prev) => ({
                        ...prev,
                        token: e.target.value.toUpperCase(),
                      }))
                    }
                    placeholder="SIPKL-XXXXXXXX"
                    className={`${inputClass(false)} font-mono uppercase`}
                  />
                </div>

                <button
                  type="submit"
                  className="w-full min-h-[44px] rounded-xl bg-[#1B5E3A] py-3 text-xs sm:text-sm font-semibold text-white transition hover:bg-[#154A2E] active:scale-95 cursor-pointer"
                >
                  Verifikasi Undangan
                </button>
              </form>

              <div className="mt-5 border-t border-slate-100 pt-4 text-center">
                <Link
                  href="/login"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-[#1B5E3A]"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  <span>Kembali ke Halaman Masuk</span>
                </Link>
              </div>
            </div>
          ) : (
            <div>
              <div className="flex flex-col items-center text-center">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold ${roleMeta.badgeClass}`}
                >
                  <RoleIcon className="h-3.5 w-3.5" />
                  <span>Aktivasi Akun {roleMeta.label}</span>
                </span>
                <h1 className="mt-3 text-xl sm:text-2xl font-bold text-slate-900">
                  Selamat Datang, {invitation.name}
                </h1>
                <p className="mt-1 text-xs sm:text-sm text-slate-500 max-w-lg">
                  {roleMeta.subtitle}
                </p>
              </div>

              <form onSubmit={handleSubmitActivation} noValidate className="mt-6 space-y-5">
                {submitError && (
                  <div
                    role="alert"
                    className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700"
                  >
                    {submitError}
                  </div>
                )}

                {/* Bagian 1: Identitas & Kontak */}
                <div className="space-y-3.5 rounded-2xl border border-slate-200/80 bg-slate-50/60 p-4 sm:p-5">
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    1. Identitas &amp; Kontak Aktif
                  </p>

                  <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-700">
                        Email Terverifikasi
                      </label>
                      <input
                        type="email"
                        value={invitation.email}
                        disabled
                        className="w-full rounded-xl border border-slate-200 bg-slate-100 px-3.5 py-2.5 text-xs sm:text-sm font-medium text-slate-500"
                      />
                    </div>

                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-700">
                        {invitation.role === "mentor"
                          ? "Nama Penanggung Jawab (PIC) *"
                          : "Nama Lengkap *"}
                      </label>
                      <input
                        type="text"
                        required
                        value={form.name}
                        onChange={updateField("name")}
                        className={inputClass(!!fieldErrors.name)}
                      />
                      {fieldErrors.name && (
                        <p className="mt-1 text-[11px] font-medium text-rose-600">
                          {fieldErrors.name}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Field Khusus SISWA */}
                  {invitation.role === "siswa" && (
                    <>
                      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
                        <div>
                          <label className="mb-1 block text-xs font-semibold text-slate-700">
                            NISN (10 Digit) *
                          </label>
                          <input
                            type="text"
                            maxLength={10}
                            required
                            value={form.nisn}
                            onChange={(e) => {
                              setForm((prev) => ({
                                ...prev,
                                nisn: e.target.value.replace(/\D/g, ""),
                              }));
                              setFieldErrors((prev) => ({ ...prev, nisn: undefined }));
                            }}
                            placeholder="0071234567"
                            className={`${inputClass(!!fieldErrors.nisn)} font-mono`}
                          />
                          {fieldErrors.nisn && (
                            <p className="mt-1 text-[11px] font-medium text-rose-600">
                              {fieldErrors.nisn}
                            </p>
                          )}
                        </div>

                        <div>
                          <label className="mb-1 block text-xs font-semibold text-slate-700">
                            Kelas *
                          </label>
                          <input
                            type="text"
                            required
                            value={form.kelas}
                            onChange={updateField("kelas")}
                            placeholder="Contoh: XI PPLG 1"
                            className={inputClass(!!fieldErrors.kelas)}
                          />
                          {fieldErrors.kelas && (
                            <p className="mt-1 text-[11px] font-medium text-rose-600">
                              {fieldErrors.kelas}
                            </p>
                          )}
                        </div>

                        <div>
                          <label className="mb-1 block text-xs font-semibold text-slate-700">
                            Jurusan / Kompetensi *
                          </label>
                          <input
                            type="text"
                            required
                            value={form.jurusan}
                            onChange={updateField("jurusan")}
                            placeholder="Contoh: PPLG / TJKT"
                            className={inputClass(!!fieldErrors.jurusan)}
                          />
                          {fieldErrors.jurusan && (
                            <p className="mt-1 text-[11px] font-medium text-rose-600">
                              {fieldErrors.jurusan}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                        <div>
                          <label className="mb-1 block text-xs font-semibold text-slate-700">
                            No. HP / WhatsApp Aktif *
                          </label>
                          <input
                            type="text"
                            required
                            value={form.no_telp}
                            onChange={(e) => {
                              const formatted = formatIndonesianPhone(e.target.value, false);
                              setForm((prev) => ({ ...prev, no_telp: formatted }));
                              setFieldErrors((prev) => ({ ...prev, no_telp: "" }));
                            }}
                            onBlur={(e) => {
                              const formatted = formatIndonesianPhone(e.target.value, true);
                              setForm((prev) => ({ ...prev, no_telp: formatted }));
                            }}
                            placeholder="+62 812-xxxx-xxxx"
                            className={inputClass(!!fieldErrors.no_telp)}
                          />
                          {fieldErrors.no_telp && (
                            <p className="mt-1 text-[11px] font-medium text-rose-600">
                              {fieldErrors.no_telp}
                            </p>
                          )}
                        </div>

                        <div>
                          <label className="mb-1 block text-xs font-semibold text-slate-700">
                            Alamat Domisili (Opsional)
                          </label>
                          <input
                            type="text"
                            value={form.alamat}
                            onChange={updateField("alamat")}
                            placeholder="Alamat tempat tinggal saat ini"
                            className={inputClass(false)}
                          />
                        </div>
                      </div>
                    </>
                  )}

                  {/* Field Khusus GURU */}
                  {invitation.role === "guru" && (
                    <>
                      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                        <div>
                          <label className="mb-1 block text-xs font-semibold text-slate-700">
                            NIP (18 Digit, Opsional)
                          </label>
                          <input
                            type="text"
                            maxLength={18}
                            value={form.nip}
                            onChange={(e) => {
                              setForm((prev) => ({
                                ...prev,
                                nip: e.target.value.replace(/\D/g, ""),
                              }));
                              setFieldErrors((prev) => ({ ...prev, nip: undefined }));
                            }}
                            placeholder="198501012010011001"
                            className={`${inputClass(!!fieldErrors.nip)} font-mono`}
                          />
                          {fieldErrors.nip && (
                            <p className="mt-1 text-[11px] font-medium text-rose-600">
                              {fieldErrors.nip}
                            </p>
                          )}
                        </div>

                        <div>
                          <label className="mb-1 block text-xs font-semibold text-slate-700">
                            Bidang Keahlian / Mapel *
                          </label>
                          <input
                            type="text"
                            required
                            value={form.bidang_keahlian}
                            onChange={updateField("bidang_keahlian")}
                            placeholder="Contoh: Rekayasa Perangkat Lunak"
                            className={inputClass(!!fieldErrors.bidang_keahlian)}
                          />
                          {fieldErrors.bidang_keahlian && (
                            <p className="mt-1 text-[11px] font-medium text-rose-600">
                              {fieldErrors.bidang_keahlian}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                        <div>
                          <label className="mb-1 block text-xs font-semibold text-slate-700">
                            No. HP / WhatsApp Aktif *
                          </label>
                          <input
                            type="text"
                            required
                            value={form.no_telp}
                            onChange={(e) => {
                              const formatted = formatIndonesianPhone(e.target.value, false);
                              setForm((prev) => ({ ...prev, no_telp: formatted }));
                              setFieldErrors((prev) => ({ ...prev, no_telp: "" }));
                            }}
                            onBlur={(e) => {
                              const formatted = formatIndonesianPhone(e.target.value, true);
                              setForm((prev) => ({ ...prev, no_telp: formatted }));
                            }}
                            placeholder="+62 812-xxxx-xxxx"
                            className={inputClass(!!fieldErrors.no_telp)}
                          />
                          {fieldErrors.no_telp && (
                            <p className="mt-1 text-[11px] font-medium text-rose-600">
                              {fieldErrors.no_telp}
                            </p>
                          )}
                        </div>

                        <div>
                          <label className="mb-1 block text-xs font-semibold text-slate-700">
                            NUPTK (Opsional)
                          </label>
                          <input
                            type="text"
                            value={form.nuptk}
                            onChange={updateField("nuptk")}
                            placeholder="Nomor NUPTK jika ada"
                            className={inputClass(false)}
                          />
                        </div>
                      </div>
                    </>
                  )}

                  {/* Field Khusus MENTOR / PERUSAHAAN */}
                  {invitation.role === "mentor" && (
                    <>
                      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                        <div>
                          <label className="mb-1 block text-xs font-semibold text-slate-700">
                            Jabatan di Perusahaan *
                          </label>
                          <input
                            type="text"
                            required
                            value={form.jabatan}
                            onChange={updateField("jabatan")}
                            placeholder="HRD / Supervisor / Pembimbing PKL"
                            className={inputClass(!!fieldErrors.jabatan)}
                          />
                          {fieldErrors.jabatan && (
                            <p className="mt-1 text-[11px] font-medium text-rose-600">
                              {fieldErrors.jabatan}
                            </p>
                          )}
                        </div>

                        <div>
                          <label className="mb-1 block text-xs font-semibold text-slate-700">
                            No. HP / WhatsApp Pembimbing *
                          </label>
                          <input
                            type="text"
                            required
                            value={form.no_telp}
                            onChange={(e) => {
                              const formatted = formatIndonesianPhone(e.target.value, false);
                              setForm((prev) => ({ ...prev, no_telp: formatted }));
                              setFieldErrors((prev) => ({ ...prev, no_telp: "" }));
                            }}
                            onBlur={(e) => {
                              const formatted = formatIndonesianPhone(e.target.value, true);
                              setForm((prev) => ({ ...prev, no_telp: formatted }));
                            }}
                            placeholder="+62 812-xxxx-xxxx"
                            className={inputClass(!!fieldErrors.no_telp)}
                          />
                          {fieldErrors.no_telp && (
                            <p className="mt-1 text-[11px] font-medium text-rose-600">
                              {fieldErrors.no_telp}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                        <div>
                          <label className="mb-1 block text-xs font-semibold text-slate-700">
                            Nama Perusahaan / Instansi
                          </label>
                          <input
                            type="text"
                            value={form.nama_perusahaan}
                            onChange={updateField("nama_perusahaan")}
                            className={inputClass(!!fieldErrors.nama_perusahaan)}
                          />
                        </div>

                        <div>
                          <label className="mb-1 block text-xs font-semibold text-slate-700">
                            Bidang Usaha
                          </label>
                          <input
                            type="text"
                            value={form.bidang_usaha}
                            onChange={updateField("bidang_usaha")}
                            placeholder="Contoh: Teknologi Informasi & Digital"
                            className={inputClass(false)}
                          />
                        </div>
                      </div>

                      <div>
                        <label className="mb-1 block text-xs font-semibold text-slate-700">
                          Alamat Lengkap Kantor / Lokasi PKL *
                        </label>
                        <input
                          type="text"
                          required
                          value={form.alamat_perusahaan}
                          onChange={updateField("alamat_perusahaan")}
                          placeholder="Jl. Sudirman No. 10, Kota Pekanbaru"
                          className={inputClass(!!fieldErrors.alamat_perusahaan)}
                        />
                        {fieldErrors.alamat_perusahaan && (
                          <p className="mt-1 text-[11px] font-medium text-rose-600">
                            {fieldErrors.alamat_perusahaan}
                          </p>
                        )}
                      </div>

                      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                        <div>
                          <label className="mb-1 block text-xs font-semibold text-slate-700">
                            Telepon Kantor (Opsional)
                          </label>
                          <input
                            type="text"
                            value={form.no_telp_perusahaan}
                            onChange={(e) => setForm((prev) => ({ ...prev, no_telp_perusahaan: formatIndonesianPhone(e.target.value, false) }))}
                            onBlur={(e) => setForm((prev) => ({ ...prev, no_telp_perusahaan: formatIndonesianPhone(e.target.value, true) }))}
                            placeholder="+62 812-xxxx-xxxx / 0761-xxxxxx"
                            className={inputClass(false)}
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-xs font-semibold text-slate-700">
                            Website Perusahaan (Opsional)
                          </label>
                          <input
                            type="text"
                            value={form.website}
                            onChange={updateField("website")}
                            placeholder="https://perusahaan.co.id"
                            className={inputClass(false)}
                          />
                        </div>
                      </div>
                    </>
                  )}

                  {/* Field Khusus ADMIN */}
                  {invitation.role === "admin" && (
                    <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-slate-700">
                          Jabatan Pokja PKL
                        </label>
                        <input
                          type="text"
                          value={form.jabatan}
                          onChange={updateField("jabatan")}
                          placeholder="Koordinator Pokja PKL"
                          className={inputClass(false)}
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-slate-700">
                          No. HP / WhatsApp
                        </label>
                        <input
                          type="text"
                          value={form.no_telp}
                          onChange={(e) => {
                            const formatted = formatIndonesianPhone(e.target.value, false);
                            setForm((prev) => ({ ...prev, no_telp: formatted }));
                            setFieldErrors((prev) => ({ ...prev, no_telp: "" }));
                          }}
                          onBlur={(e) => {
                            const formatted = formatIndonesianPhone(e.target.value, true);
                            setForm((prev) => ({ ...prev, no_telp: formatted }));
                          }}
                          placeholder="+62 812-xxxx-xxxx"
                          className={inputClass(false)}
                        />
                      </div>
                    </div>
                  )}
                </div>

                {/* Bagian 2: Buat Kata Sandi Akun */}
                <div className="space-y-3.5 rounded-2xl border border-slate-200/80 bg-slate-50/60 p-4 sm:p-5">
                  <div className="flex items-center gap-2">
                    <KeyRound className="h-4 w-4 text-[#1B5E3A]" />
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      2. Buat Kata Sandi Akun
                    </p>
                  </div>

                  <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-700">
                        Password Baru *
                      </label>
                      <div className="relative">
                        <input
                          type={showPw ? "text" : "password"}
                          required
                          value={form.password}
                          onChange={updateField("password")}
                          placeholder="Minimal 8 karakter (huruf & angka)"
                          className={`${inputClass(!!fieldErrors.password)} pr-10`}
                        />
                        <button
                          type="button"
                          onClick={() => setShowPw((v) => !v)}
                          className="absolute inset-y-0 right-0 px-3 text-slate-400 hover:text-slate-700 cursor-pointer"
                        >
                          {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                      </div>
                      {fieldErrors.password && (
                        <p className="mt-1 text-[11px] font-medium text-rose-600">
                          {fieldErrors.password}
                        </p>
                      )}
                    </div>

                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-700">
                        Konfirmasi Password *
                      </label>
                      <div className="relative">
                        <input
                          type={showConfirmPw ? "text" : "password"}
                          required
                          value={form.password_confirmation}
                          onChange={updateField("password_confirmation")}
                          placeholder="Ulangi password baru"
                          className={`${inputClass(!!fieldErrors.password_confirmation)} pr-10`}
                        />
                        <button
                          type="button"
                          onClick={() => setShowConfirmPw((v) => !v)}
                          className="absolute inset-y-0 right-0 px-3 text-slate-400 hover:text-slate-700 cursor-pointer"
                        >
                          {showConfirmPw ? (
                            <EyeOff className="h-4 w-4" />
                          ) : (
                            <Eye className="h-4 w-4" />
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full min-h-[46px] rounded-xl bg-[#1B5E3A] py-3 text-xs sm:text-sm font-bold text-white shadow-sm transition hover:bg-[#154A2E] disabled:opacity-60 active:scale-[0.99] flex items-center justify-center gap-2 cursor-pointer"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Mengaktifkan Akun...</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="h-4 w-4" />
                      <span>Aktifkan Akun &amp; Masuk ke SIPKL</span>
                    </>
                  )}
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
