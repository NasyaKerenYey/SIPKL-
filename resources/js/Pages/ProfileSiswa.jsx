import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  Bell,
  Building2,
  CalendarRange,
  Camera,
  Check,
  Eye,
  EyeOff,
  Loader2,
  Mail,
  MapPin,
  ExternalLink,
  Menu,
  Pencil,
  Phone,
  ShieldCheck,
  X,
} from "lucide-react";
import { fileToCompressedDataUrl } from "../utils/attendance";
import useProfile from "../hooks/useProfile";
import { api } from "../utils/api";
import { getToken, setSession } from "../utils/auth";

const MAX_AVATAR_MB = 5;
const DAY_MS = 24 * 60 * 60 * 1000;
const MONTHS = [
  "Januari", "Februari", "Maret", "April", "Mei", "Juni",
  "Juli", "Agustus", "September", "Oktober", "November", "Desember",
];

const TABS = [
  { id: "biodata", label: "Biodata Lengkap" },
  { id: "pkl", label: "Detail Instansi PKL" },
  { id: "keamanan", label: "Keamanan Akun" },
];

const STRENGTH = [
  { label: "Terlalu lemah", bar: "bg-slate-300" },
  { label: "Lemah", bar: "bg-rose-500" },
  { label: "Cukup", bar: "bg-amber-500" },
  { label: "Kuat", bar: "bg-emerald-500" },
  { label: "Sangat kuat", bar: "bg-emerald-600" },
];

const formatDate = (key) => {
  if (!key) return "-";
  const d = new Date(`${String(key).slice(0, 10)}T00:00:00`);
  if (Number.isNaN(d.getTime())) return String(key);
  return `${String(d.getDate()).padStart(2, "0")} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
};

const isValidEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);
const isValidWhatsapp = (v) => /^(\+62|62|0)8\d{7,11}$/.test(v.replace(/[\s-]/g, ""));

const getStrength = (p) => {
  let s = 0;
  if (p.length >= 8) s++;
  if (/[a-z]/.test(p) && /[A-Z]/.test(p)) s++;
  if (/\d/.test(p)) s++;
  if (/[^A-Za-z0-9]/.test(p)) s++;
  return s;
};

const inputClass = (hasError) =>
  `w-full p-2.5 sm:p-3 bg-slate-50 border rounded-xl text-xs sm:text-sm outline-none transition focus:ring-2 min-h-[44px] ${
    hasError
      ? "border-rose-400 focus:ring-rose-200"
      : "border-slate-200 focus:border-emerald-500 focus:ring-emerald-200"
  }`;

function Field({ label, error, children }) {
  return (
    <label className="block">
      <span className="text-xs font-semibold text-slate-600">{label}</span>
      <div className="mt-1">{children}</div>
      {error && <p className="mt-1 text-[11px] font-medium text-rose-600">{error}</p>}
    </label>
  );
}

function InfoCard({ label, value, icon: Icon }) {
  return (
    <div className="p-3 bg-slate-50 rounded-xl space-y-1 min-w-0">
      <span className="text-slate-400 font-medium flex items-center gap-1.5 text-xs">
        {Icon && <Icon className="w-3.5 h-3.5" />}
        {label}
      </span>
      <p className="font-bold text-slate-800 text-xs sm:text-sm break-words">{value || "-"}</p>
    </div>
  );
}

function PasswordInput({ value, onChange, show, onToggle, hasError, autoComplete }) {
  return (
    <div className="relative flex items-center">
      <input
        type={show ? "text" : "password"}
        value={value}
        onChange={onChange}
        autoComplete={autoComplete}
        className={`${inputClass(hasError)} pr-11`}
      />
      <button
        type="button"
        onClick={onToggle}
        aria-label={show ? "Sembunyikan password" : "Tampilkan password"}
        className="absolute inset-y-0 right-0 px-3 text-slate-400 hover:text-slate-700 cursor-pointer min-h-[44px] min-w-[44px] flex items-center justify-center"
      >
        {show ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
      </button>
    </div>
  );
}

function ProfileSiswa() {
  const { profile, updateProfile, refreshProfile } = useProfile();
  const penempatan = profile?.penempatan || null;

  const [activeTab, setActiveTab] = useState(() =>
    profile?.must_change_password ? "keamanan" : "biodata"
  );

  useEffect(() => {
    if (profile?.must_change_password) {
      setActiveTab("keamanan");
    }
  }, [profile?.must_change_password]);

  const [toast, setToast] = useState({ show: false, message: "", type: "success" });
  const toastTimer = useRef(null);
  useEffect(() => () => clearTimeout(toastTimer.current), []);
  const showToast = (message, type = "success") => {
    clearTimeout(toastTimer.current);
    setToast({ show: true, message, type });
    toastTimer.current = setTimeout(() => setToast((t) => ({ ...t, show: false })), 3000);
  };

  const fileRef = useRef(null);
  const handleAvatarChange = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) return showToast("File harus berupa gambar.", "error");
    if (file.size > MAX_AVATAR_MB * 1024 * 1024)
      return showToast(`Ukuran foto maksimal ${MAX_AVATAR_MB} MB.`, "error");

    try {
      const avatar = await fileToCompressedDataUrl(file);
      updateProfile({ avatar });
      showToast("Foto profil diperbarui.");
    } catch {
      showToast("Gagal memproses foto.", "error");
    }
  };

  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState({ email: "", whatsapp: "" });
  const [errors, setErrors] = useState({});

  const startEdit = () => {
    setDraft({ email: profile.email || "", whatsapp: profile.whatsapp || "" });
    setErrors({});
    setIsEditing(true);
  };
  const cancelEdit = () => {
    setIsEditing(false);
    setErrors({});
  };
  const saveEdit = (e) => {
    e.preventDefault();
    const next = {};
    const email = draft.email.trim();
    const whatsapp = draft.whatsapp.trim();
    if (!isValidEmail(email)) next.email = "Format email tidak valid.";
    if (whatsapp && !isValidWhatsapp(whatsapp))
      next.whatsapp = "Nomor WhatsApp tidak valid (contoh: 0812-3456-7890).";
    setErrors(next);
    if (Object.keys(next).length) return;

    updateProfile({ email, whatsapp });
    setIsEditing(false);
    showToast("Kontak berhasil diperbarui.");
  };

  const [pw, setPw] = useState({ old: "", next: "", confirm: "" });
  const [pwErrors, setPwErrors] = useState({});
  const [showPw, setShowPw] = useState(false);
  const [savingPw, setSavingPw] = useState(false);
  const strength = getStrength(pw.next);

  const updatePw = (field) => (e) => {
    setPw((p) => ({ ...p, [field]: e.target.value }));
    setPwErrors((er) => ({ ...er, [field]: undefined }));
  };

  const submitPassword = async (e) => {
    e.preventDefault();
    if (savingPw) return;

    const er = {};
    if (!pw.old) er.old = "Password lama wajib diisi.";
    if (pw.next.length < 8) er.next = "Minimal 8 karakter.";
    else if (!/[A-Za-z]/.test(pw.next) || !/\d/.test(pw.next))
      er.next = "Harus mengandung huruf dan angka.";
    else if (pw.next === pw.old) er.next = "Password baru tidak boleh sama dengan password lama.";
    if (pw.confirm !== pw.next) er.confirm = "Konfirmasi password tidak cocok.";
    setPwErrors(er);
    if (Object.keys(er).some((k) => er[k])) return;

    setSavingPw(true);
    try {
      const res = await api("/api/v1/change-password", {
        method: "POST",
        body: {
          current_password: pw.old,
          password: pw.next,
          password_confirmation: pw.confirm,
        },
      });

      if (!res?.ok) {
        if (res?.status === 422 && res.data?.errors) {
          setPwErrors({
            old: res.data.errors.current_password?.[0],
            next: res.data.errors.password?.[0],
          });
        }
        showToast(res?.data?.message || "Gagal memperbarui password.", "error");
        return;
      }

      if (res.data?.data && getToken()) {
        setSession(getToken(), res.data.data);
      }
      await refreshProfile();
      setPw({ old: "", next: "", confirm: "" });
      setShowPw(false);
      showToast("Password berhasil diperbarui.");
    } finally {
      setSavingPw(false);
    }
  };

  const mapsUrls = useMemo(() => {
    if (!penempatan) return null;
    if (penempatan.lat !== null && penempatan.lng !== null) {
      return {
        link: `https://www.google.com/maps/search/?api=1&query=${penempatan.lat},${penempatan.lng}`,
        embed: `https://www.google.com/maps?q=${penempatan.lat},${penempatan.lng}&z=16&output=embed`,
      };
    }
    const query = encodeURIComponent(
      `${penempatan.perusahaan || ""} ${penempatan.alamat || ""}`.trim()
    );
    return {
      link: `https://www.google.com/maps/search/?api=1&query=${query}`,
      embed: `https://www.google.com/maps?q=${query}&output=embed`,
    };
  }, [penempatan]);

  const pkl = useMemo(() => {
    const mulai = penempatan?.mulai;
    const selesai = penempatan?.selesai;
    if (!mulai || !selesai) {
      return {
        total: 0,
        elapsed: 0,
        remaining: 0,
        percent: 0,
        status: penempatan ? "Aktif" : "Belum ditempatkan",
      };
    }
    const now = new Date();
    const start = new Date(`${String(mulai).slice(0, 10)}T00:00:00`);
    const end = new Date(`${String(selesai).slice(0, 10)}T23:59:59`);
    const total = Math.max(1, Math.ceil((end - start) / DAY_MS));
    const elapsed = Math.min(Math.max(Math.floor((now - start) / DAY_MS) + 1, 0), total);
    const status = now < start ? "Belum dimulai" : now > end ? "Selesai" : "Berlangsung";
    return {
      total,
      elapsed,
      remaining: Math.max(0, total - elapsed),
      percent: Math.min(100, Math.max(0, Math.round((elapsed / total) * 100))),
      status,
    };
  }, [penempatan]);

  return (
    <div>
      <div
        className={`fixed top-4 right-4 left-4 sm:left-auto z-[70] transition-all duration-300 ${
          toast.show ? "opacity-100 translate-y-0" : "opacity-0 -translate-y-4 pointer-events-none"
        }`}
        role="status"
        aria-live="polite"
      >
        <div className="bg-slate-900 text-white px-4 py-3 rounded-2xl shadow-xl flex items-center gap-3 sm:w-fit sm:ml-auto">
          <Bell
            className={`w-5 h-5 shrink-0 ${
              toast.type === "error" ? "text-rose-400" : "text-emerald-400"
            }`}
          />
          <span className="text-xs font-medium">{toast.message}</span>
        </div>
      </div>
      <div className="space-y-5 sm:space-y-6">
          <header className="flex items-center gap-3">
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900">Profil Saya</h1>
          </header>

          {profile?.must_change_password && (
            <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
              <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">Ganti Password Sementara Anda</p>
                <p className="mt-0.5 text-amber-800">
                  Akun Anda masih menggunakan kata sandi awal dari Admin. Segera perbarui pada tab{" "}
                  <span className="font-semibold">Keamanan Akun</span> di bawah ini.
                </p>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 sm:gap-6 lg:items-start">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-1 gap-5 sm:gap-6 md:items-start">
              <div className="bg-white p-5 sm:p-6 rounded-3xl shadow-sm border border-slate-100 flex flex-col items-center text-center">
                <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-full overflow-hidden border-4 border-emerald-500 mb-4 shadow-md">
                  <img
                    src={profile.avatar}
                    alt="Foto profil"
                    className="w-full h-full object-cover"
                  />
                </div>
                <h2 className="text-lg font-bold text-slate-900">{profile.name || "Siswa PKL"}</h2>
                <p className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full mt-1">
                  {profile.jurusan || "Kompetensi Keahlian"}
                </p>
                <p className="text-[11px] text-slate-400 mt-1">
                  NISN: {profile.nisn || "-"}
                </p>

                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*"
                  onChange={handleAvatarChange}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="mt-5 w-full py-2.5 min-h-[44px] bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <Camera className="w-4 h-4" /> Ubah Foto Profil
                </button>
                <p className="mt-2 text-[10px] text-slate-400">
                  JPG/PNG, maksimal {MAX_AVATAR_MB} MB (dikompres otomatis)
                </p>
              </div>

              <div className="bg-white p-5 rounded-3xl shadow-sm border border-slate-100 space-y-4">
                <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                  Status Lokasi PKL
                </h3>
                {penempatan ? (
                  <>
                    <div className="flex items-center gap-3">
                      <div className="p-3 bg-sky-100 text-sky-600 rounded-2xl shrink-0">
                        <Building2 className="w-6 h-6" />
                      </div>
                      <div className="min-w-0">
                        <h4 className="text-sm font-bold text-slate-800">
                          {penempatan.perusahaan}
                        </h4>
                        <p className="text-[11px] text-slate-500">
                          {penempatan.bidang_usaha || penempatan.mode}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start gap-2 text-[11px] text-slate-500">
                      <MapPin className="w-4 h-4 shrink-0 mt-0.5 text-slate-400" />
                      <span>{penempatan.alamat}</span>
                    </div>

                    {mapsUrls && (
                    <div className="space-y-3">
                        <div className="space-y-3">
                        <div className="rounded-2xl overflow-hidden border border-slate-200">
                          <iframe
                            title={`Lokasi ${penempatan.perusahaan}`}
                            src={mapsUrls.embed}
                            loading="lazy"
                            referrerPolicy="no-referrer-when-downgrade"
                            className="w-full h-40"
                          />
                        </div>
                        <a
                        href={mapsUrls.link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-full py-2.5 min-h-[44px] bg-sky-50 hover:bg-sky-100 text-sky-700 text-xs font-bold rounded-xl flex items-center justify-center gap-2 transition-colors"
                      >
                        <ExternalLink className="w-4 h-4" /> Buka di Google Maps
                      </a>
                      </div>
                      </div>
                    )}
                  </>
                ) : (
                  <p className="text-xs text-slate-500">
                    Belum ada data penempatan PKL aktif dari Admin.
                  </p>
                )}
              </div>
            </div>

            <div className="lg:col-span-2 bg-white p-4 sm:p-6 rounded-3xl shadow-sm border border-slate-100 space-y-6 min-w-0">
              <div role="tablist" className="grid grid-cols-3 gap-1.5 rounded-2xl bg-slate-100/90 p-1.5">
                {TABS.map((tab) => (
                  <button
                    key={tab.id}
                    role="tab"
                    aria-selected={activeTab === tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`whitespace-nowrap text-xs sm:text-sm font-bold py-2.5 px-3 min-h-[42px] rounded-xl transition-all cursor-pointer flex items-center justify-center ${activeTab === tab.id ? "bg-white text-emerald-700 shadow-xs" : "text-slate-500 hover:text-slate-800"}`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {activeTab === "biodata" && (
                <form onSubmit={saveEdit} className="space-y-4" noValidate>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 text-xs">
                    <InfoCard label="Nama Lengkap" value={profile.name} />
                    <InfoCard
                      label="Kelas / Kompetensi"
                      value={[profile.kelas, profile.jurusan].filter(Boolean).join(" • ")}
                    />

                    {isEditing ? (
                      <>
                        <Field label="Email" error={errors.email}>
                          <input
                            type="email"
                            value={draft.email}
                            onChange={(e) => setDraft((d) => ({ ...d, email: e.target.value }))}
                            className={inputClass(!!errors.email)}
                            autoComplete="email"
                          />
                        </Field>
                        <Field label="No. WhatsApp" error={errors.whatsapp}>
                          <input
                            type="tel"
                            value={draft.whatsapp}
                            onChange={(e) => setDraft((d) => ({ ...d, whatsapp: e.target.value }))}
                            className={inputClass(!!errors.whatsapp)}
                            autoComplete="tel"
                          />
                        </Field>
                      </>
                    ) : (
                      <>
                        <InfoCard label="Email" value={profile.email} icon={Mail} />
                        <InfoCard label="No. WhatsApp" value={profile.whatsapp} icon={Phone} />
                      </>
                    )}
                  </div>

                  {isEditing ? (
                    <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
                      <button
                        type="button"
                        onClick={cancelEdit}
                        className="py-2.5 px-4 min-h-[44px] bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition-colors cursor-pointer flex items-center justify-center w-full sm:w-auto"
                      >
                        Batal
                      </button>
                      <button
                        type="submit"
                        className="py-2.5 px-4 min-h-[44px] bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl transition-colors flex items-center justify-center gap-2 cursor-pointer w-full sm:w-auto"
                      >
                        <Check className="w-4 h-4" /> Simpan Perubahan
                      </button>
                    </div>
                  ) : (
                    <div className="flex sm:justify-end">
                      <button
                        type="button"
                        onClick={startEdit}
                        className="w-full sm:w-auto py-2.5 px-4 min-h-[44px] bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition-colors flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <Pencil className="w-4 h-4" /> Ubah Kontak
                      </button>
                    </div>
                  )}
                  <p className="text-[11px] text-slate-400">
                    Nama, NISN, dan kelas dikelola oleh sekolah. Hubungi admin jika ada yang perlu
                    dikoreksi.
                  </p>
                </form>
              )}

              {activeTab === "pkl" && (
                <div className="space-y-4 text-xs">
                  {penempatan ? (
                    <>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                        <InfoCard
                          label="Pembimbing Lapangan (Perusahaan)"
                          value={penempatan.mentor}
                        />
                        <InfoCard label="Guru Pembimbing (Sekolah)" value={penempatan.guru} />
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                        <InfoCard
                          label="Periode Pelaksanaan"
                          icon={CalendarRange}
                          value={`${formatDate(penempatan.mulai)} – ${formatDate(penempatan.selesai)}`}
                        />
                        <InfoCard
                          label="Jadwal & Mode Kerja"
                          value={`${penempatan.mode} • ${penempatan.jamMasuk} – ${penempatan.jamPulang} (${penempatan.hariKerja})`}
                        />
                      </div>

                      <div className="p-4 bg-emerald-50 border border-emerald-100 rounded-2xl space-y-3">
                        <div className="flex justify-between items-center">
                          <span className="font-bold text-emerald-800">Progres PKL</span>
                          <span className="font-black text-emerald-800 text-base">{pkl.percent}%</span>
                        </div>
                        <div className="h-2.5 bg-white rounded-full overflow-hidden">
                          <div
                            className="h-full bg-emerald-500 rounded-full transition-all duration-500"
                            style={{ width: `${pkl.percent}%` }}
                          />
                        </div>
                        <div className="grid grid-cols-3 gap-2 text-center">
                          <div>
                            <p className="font-black text-slate-900 text-base">{pkl.elapsed}</p>
                            <p className="text-[10px] text-slate-500">Hari berjalan</p>
                          </div>
                          <div>
                            <p className="font-black text-slate-900 text-base">{pkl.remaining}</p>
                            <p className="text-[10px] text-slate-500">Hari tersisa</p>
                          </div>
                          <div>
                            <p className="font-black text-slate-900 text-base">{pkl.total}</p>
                            <p className="text-[10px] text-slate-500">Total hari</p>
                          </div>
                        </div>
                      </div>
                    </>
                  ) : (
                    <div className="rounded-2xl border border-dashed border-slate-200 p-6 text-center text-slate-500">
                      Data penempatan instansi PKL belum ditetapkan oleh Admin sekolah.
                    </div>
                  )}
                </div>
              )}

              {activeTab === "keamanan" && (
                <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
                  <form onSubmit={submitPassword} className="xl:col-span-7 space-y-4" noValidate>
                    <Field label="Password Lama" error={pwErrors.old}>
                      <PasswordInput
                        value={pw.old}
                        onChange={updatePw("old")}
                        show={showPw}
                        onToggle={() => setShowPw((v) => !v)}
                        hasError={!!pwErrors.old}
                        autoComplete="current-password"
                      />
                    </Field>

                    <Field label="Password Baru" error={pwErrors.next}>
                      <PasswordInput
                        value={pw.next}
                        onChange={updatePw("next")}
                        show={showPw}
                        onToggle={() => setShowPw((v) => !v)}
                        hasError={!!pwErrors.next}
                        autoComplete="new-password"
                      />
                    </Field>

                    {pw.next && (
                      <div className="space-y-1">
                        <div className="grid grid-cols-4 gap-1.5">
                          {[0, 1, 2, 3].map((i) => (
                            <div
                              key={i}
                              className={`h-1.5 rounded-full transition-colors ${
                                i < strength ? STRENGTH[strength].bar : "bg-slate-200"
                              }`}
                            />
                          ))}
                        </div>
                        <p className="text-[11px] text-slate-500">
                          Kekuatan sandi: <span className="font-semibold text-slate-700">{STRENGTH[strength].label}</span>
                        </p>
                      </div>
                    )}

                    <Field label="Konfirmasi Password Baru" error={pwErrors.confirm}>
                      <PasswordInput
                        value={pw.confirm}
                        onChange={updatePw("confirm")}
                        show={showPw}
                        onToggle={() => setShowPw((v) => !v)}
                        hasError={!!pwErrors.confirm}
                        autoComplete="new-password"
                      />
                    </Field>

                    <div className="pt-1">
                      <button
                        type="submit"
                        disabled={savingPw}
                        className="w-full sm:w-auto py-2.5 px-6 min-h-[44px] bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-bold text-xs rounded-xl transition-colors cursor-pointer flex items-center justify-center gap-2"
                      >
                        {savingPw && <Loader2 className="w-4 h-4 animate-spin" />}
                        {savingPw ? "Menyimpan..." : "Simpan Password"}
                      </button>
                    </div>
                  </form>

                  <aside className="xl:col-span-5 rounded-2xl border border-slate-200/80 bg-slate-50/90 p-4 sm:p-5 space-y-4 text-xs">
                    <div className="flex items-start gap-3">
                      <div className="p-2 rounded-xl bg-emerald-100 text-emerald-700 shrink-0">
                        <ShieldCheck className="w-5 h-5" />
                      </div>
                      <div>
                        <h3 className="font-bold text-slate-900">Ketentuan Kata Sandi</h3>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          Jaga kerahasiaan akun PKL Anda dari pihak lain.
                        </p>
                      </div>
                    </div>

                    <ul className="space-y-2 text-[11px] text-slate-600">
                      <li className="flex items-start gap-2">
                        <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                        <span>Minimal <strong>8 karakter</strong> dengan kombinasi huruf dan angka.</span>
                      </li>
                      <li className="flex items-start gap-2">
                        <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                        <span>Wajib memasukkan password lama setiap kali memperbarui sandi.</span>
                      </li>
                      <li className="flex items-start gap-2">
                        <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                        <span>Jika lupa password, hubungi Guru Pembimbing atau Admin PKL untuk penerbitan kode pemulihan baru.</span>
                      </li>
                    </ul>

                    <div className={`rounded-xl border p-3 text-[11px] ${
                      profile?.must_change_password
                        ? "bg-amber-50 border-amber-200 text-amber-800"
                        : "bg-white border-slate-200 text-slate-600"
                    }`}>
                      <span className="font-bold block mb-0.5">
                        {profile?.must_change_password ? "Status: Menggunakan Sandi Awal" : "Status: Sandi Pribadi Aktif"}
                      </span>
                      <span>
                        {profile?.must_change_password
                          ? "Segera ganti password sementara Anda sekarang."
                          : "Akun Anda sudah terlindungi dengan kata sandi pribadi."}
                      </span>
                    </div>
                  </aside>
                </div>
              )}
            </div>
          </div>
      </div>
    </div>
  );
}

export default ProfileSiswa;
