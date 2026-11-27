import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  Building2,
  CalendarRange,
  Camera,
  Check,
  CheckCircle2,
  Clock,
  ExternalLink,
  Eye,
  EyeOff,
  GraduationCap,
  IdCard,
  Loader2,
  Mail,
  MapPin,
  Palette,
  Phone,
  ShieldCheck,
  SquarePen,
  Trash2,
  User,
  X,
} from "lucide-react";
import { fileToCompressedDataUrl } from "../utils/attendance";
import useProfile from "../hooks/useProfile";
import { api } from "../utils/api";
import { getToken, setSession } from "../utils/auth";

const SAMPUL_SMK = new URL("../assets/footersmk.png", import.meta.url).href;

const MAX_AVATAR_MB = 5;
const DAY_MS = 24 * 60 * 60 * 1000;
const MONTHS = [
  "Januari", "Februari", "Maret", "April", "Mei", "Juni",
  "Juli", "Agustus", "September", "Oktober", "November", "Desember",
];

const TABS = [
  ["biodata", "Biodata", User],
  ["pkl", "Tempat PKL", Building2],
  ["keamanan", "Keamanan", ShieldCheck],
];

const TEMA = [
  { nama: "Hijau", a: "#047857", b: "#064e3b" },
  { nama: "Biru", a: "#0369a1", b: "#0c4a6e" },
  { nama: "Ungu", a: "#6d28d9", b: "#4c1d95" },
  { nama: "Slate", a: "#475569", b: "#1e293b" },
  { nama: "Terakota", a: "#c2410c", b: "#7c2d12" },
  { nama: "Mawar", a: "#be123c", b: "#881337" },
];

const IKON = {
  emerald: "bg-emerald-50 text-emerald-700",
  sky: "bg-sky-50 text-sky-700",
  amber: "bg-amber-50 text-amber-700",
  rose: "bg-rose-50 text-rose-600",
  slate: "bg-slate-100 text-slate-500",
};

const STRENGTH = [
  { label: "Terlalu lemah", bar: "bg-slate-300" },
  { label: "Lemah", bar: "bg-rose-500" },
  { label: "Cukup", bar: "bg-amber-500" },
  { label: "Kuat", bar: "bg-emerald-500" },
  { label: "Sangat kuat", bar: "bg-emerald-600" },
];

const inisial = (nama) =>
  String(nama || "SW")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((k) => k[0])
    .join("")
    .toUpperCase() || "SW";

const formatDate = (key) => {
  if (!key) return "-";
  const d = new Date(`${String(key).slice(0, 10)}T00:00:00`);
  if (Number.isNaN(d.getTime())) return String(key);
  return `${String(d.getDate()).padStart(2, "0")} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
};

const formatWhatsappId = (val) => {
  const raw = String(val || "").trim();
  if (!raw || raw === "-") return "";
  if (raw === "+62") return "";
  let digits = raw.replace(/\D/g, "");
  if (!digits) return raw.startsWith("+") ? "+" : "";
  if (digits.startsWith("62")) {
    digits = digits.slice(2);
  } else if (digits.startsWith("0")) {
    digits = digits.slice(1);
  }
  digits = digits.slice(0, 13);
  if (!digits) return "+62 ";
  const p1 = digits.slice(0, 3);
  const p2 = digits.slice(3, 7);
  const p3 = digits.slice(7, 13);
  return `+62 ${[p1, p2, p3].filter(Boolean).join("-")}`;
};

const isValidEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);
const isValidWhatsapp = (v) => /^(\+62|62|0)8\d{7,12}$/.test(v.replace(/[\s-]/g, ""));

const getStrength = (p) => {
  let s = 0;
  if (p.length >= 8) s++;
  if (/[a-z]/.test(p) && /[A-Z]/.test(p)) s++;
  if (/\d/.test(p)) s++;
  if (/[^A-Za-z0-9]/.test(p)) s++;
  return s;
};

const kunciPref = (id) => `siswa_profil_pref_${id || "default"}`;
const bacaPref = (id) => {
  try {
    return JSON.parse(localStorage.getItem(kunciPref(id))) || {};
  } catch {
    return {};
  }
};

const inputClass = (hasError) =>
  `w-full rounded-xl border bg-white px-3.5 py-2.5 text-xs font-medium text-slate-800 outline-none transition focus:ring-2 min-h-[42px] ${
    hasError
      ? "border-rose-400 focus:ring-rose-200"
      : "border-slate-200 focus:border-emerald-600 focus:ring-emerald-600/15"
  }`;

function Field({ label, error, hint, children }) {
  return (
    <label className="block">
      <span className="text-xs font-semibold text-slate-700">{label}</span>
      <div className="mt-1.5">{children}</div>
      {error ? (
        <p className="mt-1 text-[11px] font-semibold text-rose-600">{error}</p>
      ) : (
        hint && <p className="mt-1 text-[11px] font-medium text-slate-400">{hint}</p>
      )}
    </label>
  );
}

function Kotak({ icon: Icon, label, warna = "emerald", aksi, children }) {
  return (
    <div className="flex min-w-0 items-center gap-3 rounded-2xl bg-slate-50 p-3.5">
      <span
        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${IKON[warna]}`}
      >
        <Icon className="h-5 w-5" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[11px] font-medium text-slate-400">{label}</p>
        <p className="mt-0.5 break-words text-xs font-semibold text-slate-800">
          {children || "-"}
        </p>
      </div>
      {aksi}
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
        className="absolute inset-y-0 right-0 flex min-h-[42px] min-w-[42px] cursor-pointer items-center justify-center px-3 text-slate-400 hover:text-slate-700"
      >
        {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
      </button>
    </div>
  );
}

function ProfileSiswa() {
  const { profile, updateProfile, refreshProfile } = useProfile();
  const penempatan = profile?.penempatan || null;
  const userKey = profile?.nisn || profile?.email || "default";

  const [pref, setPref] = useState(() => bacaPref(userKey));
  useEffect(() => {
    setPref(bacaPref(userKey));
  }, [userKey]);

  const tema = pref.tema || TEMA[0];
  const fotoAktif = pref.noPhoto ? "" : profile?.avatar || "";

  const simpanPref = (patch) => {
    const next = { ...pref, ...patch };
    try {
      localStorage.setItem(kunciPref(userKey), JSON.stringify(next));
    } catch {
      /* abaikan */
    }
    setPref(next);
  };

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

  const [palet, setPalet] = useState(false);
  const [tinggiKiri, setTinggiKiri] = useState(0);
  const fileRef = useRef(null);
  const kiriRef = useRef(null);

  useEffect(() => {
    const el = kiriRef.current;
    if (!el) return;
    const ukur = () => setTinggiKiri(el.offsetHeight);
    ukur();
    const ro = new ResizeObserver(ukur);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const handleAvatarChange = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) {
      return showToast("Format foto harus JPG atau PNG.", "error");
    }
    if (file.size > MAX_AVATAR_MB * 1024 * 1024) {
      return showToast(`Ukuran foto maksimal ${MAX_AVATAR_MB} MB.`, "error");
    }

    try {
      const avatar = await fileToCompressedDataUrl(file);
      simpanPref({ noPhoto: false });
      updateProfile({ avatar });
      showToast("Foto profil diperbarui.");
    } catch {
      showToast("Gagal memproses foto.", "error");
    }
  };

  const handleAvatarRemove = () => {
    simpanPref({ noPhoto: true });
    updateProfile({ avatar: "" });
    showToast("Foto profil dihapus.");
  };

  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState({ email: "", whatsapp: "" });
  const [errors, setErrors] = useState({});

  const startEdit = () => {
    setDraft({ email: profile.email || "", whatsapp: formatWhatsappId(profile.whatsapp || "") });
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
    const whatsapp = formatWhatsappId(draft.whatsapp.trim());
    if (!isValidEmail(email)) next.email = "Format email tidak valid.";
    if (whatsapp && !isValidWhatsapp(whatsapp)) {
      next.whatsapp = "Nomor WhatsApp tidak valid (contoh: +62 812-3456-7890).";
    }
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
    else if (!/[A-Za-z]/.test(pw.next) || !/\d/.test(pw.next)) {
      er.next = "Harus mengandung huruf dan angka.";
    } else if (pw.next === pw.old) {
      er.next = "Password baru tidak boleh sama dengan password lama.";
    }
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

  const rataBiodata = activeTab === "biodata";

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Banner Header */}
      <div className="relative min-h-[120px] overflow-hidden rounded-2xl border border-slate-200/80 bg-gradient-to-r from-white via-emerald-50/50 to-emerald-100/60 shadow-2xs sm:min-h-[126px] sm:rounded-3xl">
        <img
          src={SAMPUL_SMK}
          alt="Ilustrasi SMK Negeri 2 Pekanbaru dan siswa"
          style={{
            maskImage:
              "linear-gradient(to left, rgba(0,0,0,1) 66%, rgba(0,0,0,0) 100%)",
            WebkitMaskImage:
              "linear-gradient(to left, rgba(0,0,0,1) 66%, rgba(0,0,0,0) 100%)",
          }}
          className="pointer-events-none absolute bottom-0 right-0 h-24 w-auto max-w-[44%] object-contain object-right-bottom opacity-90 sm:h-36 sm:max-w-[52%] sm:opacity-100"
        />
        <div className="pointer-events-none absolute inset-y-0 left-0 w-[64%] bg-gradient-to-r from-white via-white/95 to-transparent sm:w-3/5 sm:from-white sm:via-emerald-50/40" />
        <div className="relative px-4 py-4 sm:px-7 sm:py-6">
          <div className="min-w-0 max-w-[58%] sm:max-w-xl">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100/90 px-2.5 py-1 text-[10px] font-semibold text-emerald-800 sm:gap-2 sm:px-3 sm:text-[11px]">
              <GraduationCap className="h-3 w-3 shrink-0 sm:h-3.5 sm:w-3.5" />
              <span className="truncate">Peserta PKL</span>
            </div>
            <h1 className="mt-2 text-lg font-extrabold tracking-tight text-slate-900 sm:mt-2.5 sm:text-2xl">
              Akun &amp; Profil Siswa
            </h1>
            <p className="mt-1 text-[11px] font-medium leading-snug text-slate-600 sm:text-sm">
              Kelola identitas, kontak, tempat PKL, dan keamanan akunmu.
            </p>
          </div>
        </div>
      </div>

      {/* Peringatan Password Sementara */}
      {profile?.must_change_password && (
        <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
          <div>
            <p className="font-bold">Ganti Password Sementara Anda</p>
            <p className="mt-0.5 text-amber-800">
              Akun Anda masih menggunakan kata sandi awal dari Admin. Segera perbarui pada tab{" "}
              <span className="font-semibold">Keamanan</span> di bawah ini.
            </p>
          </div>
        </div>
      )}

      {/* Grid Utama */}
      <div
        style={tinggiKiri ? { "--tinggi-kiri": `${tinggiKiri}px` } : undefined}
        className="grid gap-4 sm:gap-6 lg:grid-cols-[320px_minmax(0,1fr)] lg:items-start"
      >
        {/* Kartu Profil Kiri */}
        <div ref={kiriRef} className="flex flex-col">
          <div className="relative flex flex-1 flex-col rounded-2xl border border-slate-200/80 bg-white shadow-2xs sm:rounded-3xl">
            <div
              className="relative h-28 overflow-hidden rounded-t-2xl sm:rounded-t-3xl"
              style={{
                background: `linear-gradient(120deg, ${tema.a}, ${tema.b})`,
              }}
            >
              <div
                className="absolute inset-0"
                style={{
                  backgroundImage:
                    "radial-gradient(rgba(255,255,255,.18) 1px, transparent 1px)",
                  backgroundSize: "16px 16px",
                }}
              />
            </div>

            <button
              type="button"
              onClick={() => setPalet((v) => !v)}
              aria-label="Ganti warna sampul"
              title="Ganti warna sampul"
              className="absolute right-3 top-3 z-20 flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg bg-white/90 text-slate-700 transition hover:bg-white"
            >
              <Palette className="h-4 w-4" />
            </button>

            {palet && (
              <div className="absolute right-3 top-14 z-30 w-60 rounded-2xl border border-slate-200 bg-white p-3 shadow-lg">
                <p className="mb-2 text-[11px] font-semibold text-slate-500">
                  Warna sampul
                </p>
                <div className="flex flex-wrap gap-2">
                  {TEMA.map((t) => {
                    const dipakai = t.a === tema.a && t.b === tema.b;
                    return (
                      <button
                        key={t.nama}
                        type="button"
                        title={t.nama}
                        aria-label={`Warna ${t.nama}`}
                        onClick={() => simpanPref({ tema: { a: t.a, b: t.b } })}
                        className={`h-8 w-8 cursor-pointer rounded-full transition ${
                          dipakai
                            ? "ring-2 ring-slate-800 ring-offset-2"
                            : "hover:scale-110"
                        }`}
                        style={{
                          background: `linear-gradient(120deg, ${t.a}, ${t.b})`,
                        }}
                      />
                    );
                  })}
                  <label
                    title="Warna sendiri"
                    className="relative h-8 w-8 cursor-pointer overflow-hidden rounded-full border border-dashed border-slate-300 bg-slate-50 text-center text-xs leading-8 text-slate-500"
                  >
                    +
                    <input
                      type="color"
                      value={/^#[0-9a-f]{6}$/i.test(tema.a) ? tema.a : "#047857"}
                      onChange={(e) =>
                        simpanPref({
                          tema: { a: e.target.value, b: e.target.value },
                        })
                      }
                      className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                    />
                  </label>
                </div>
                <button
                  type="button"
                  onClick={() => setPalet(false)}
                  className="mt-3 w-full cursor-pointer rounded-lg bg-slate-100 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-200"
                >
                  Selesai
                </button>
              </div>
            )}

            <div className="flex flex-1 flex-col justify-between px-4 pb-5 text-center sm:px-6 sm:pb-6">
              <div>
                <div className="relative z-10 -mt-14 flex justify-center">
                <div className="relative">
                  <div className="flex h-28 w-28 items-center justify-center overflow-hidden rounded-full bg-emerald-50 text-3xl font-bold text-emerald-700 ring-4 ring-white">
                    {fotoAktif ? (
                      <img
                        src={fotoAktif}
                        alt={profile.name || "Foto profil"}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      inisial(profile.name)
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    aria-label="Ubah foto profil"
                    className="absolute bottom-1 right-1 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-emerald-700 text-white ring-2 ring-white transition hover:bg-emerald-800"
                  >
                    <Camera className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <h2 className="mt-3 break-words text-base font-bold text-slate-900">
                {profile.name || "Siswa PKL"}
              </h2>
              <p className="mt-2 inline-block self-center rounded-full bg-emerald-50 px-3.5 py-1 text-xs font-semibold text-emerald-700">
                {profile.jurusan || "Kompetensi Keahlian"}
              </p>
              <p className="mt-2 text-xs font-medium text-slate-500">
                NISN: {profile.nisn || "-"}
              </p>

              <ul className="mt-4 space-y-2 border-t border-slate-100 pt-4 text-left">
                {[
                  [GraduationCap, profile.kelas],
                  [Phone, formatWhatsappId(profile.whatsapp)],
                  [Mail, profile.email],
                ].map(([Icon, nilai], i) => (
                  <li
                    key={i}
                    className="flex items-start gap-2.5 text-xs font-medium text-slate-600"
                  >
                    <Icon className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
                    <span className="min-w-0 break-words">{nilai || "-"}</span>
                  </li>
                ))}
              </ul>
              </div>

              <div className="space-y-2 pt-4">
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                >
                  <Camera className="h-4 w-4" /> Ubah Foto Profil
                </button>
                <button
                  type="button"
                  disabled={!fotoAktif}
                  onClick={handleAvatarRemove}
                  className={`inline-flex w-full items-center justify-center gap-2 rounded-xl border px-4 py-2 text-xs font-semibold transition ${
                    fotoAktif
                      ? "cursor-pointer border-rose-200 bg-white text-rose-600 hover:border-rose-300 hover:bg-rose-50"
                      : "cursor-not-allowed border-slate-200 bg-white text-slate-400 opacity-50"
                  }`}
                >
                  <Trash2 className="h-4 w-4" /> Hapus Foto
                </button>
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/png,image/jpeg"
                  className="hidden"
                  onChange={handleAvatarChange}
                />
                <p className="text-[11px] font-medium text-slate-400">
                  JPG/PNG, maksimal {MAX_AVATAR_MB} MB (dikompres otomatis)
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Kartu Kanan */}
        <div className="flex min-w-0 flex-col">
          <div className="flex flex-1 min-w-0 flex-col rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs sm:rounded-3xl sm:p-6">
            {/* Tablist */}
            <div
              className="grid grid-cols-3 gap-1 rounded-2xl bg-slate-100 p-1.5"
              role="tablist"
            >
              {TABS.map(([key, label, Icon]) => (
                <button
                  key={key}
                  type="button"
                  role="tab"
                  aria-selected={activeTab === key}
                  onClick={() => setActiveTab(key)}
                  className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-xl px-1 py-2.5 text-xs font-semibold leading-tight transition ${
                    activeTab === key
                      ? "bg-white text-emerald-700 shadow-2xs"
                      : "text-slate-500 hover:text-slate-700"
                  }`}
                >
                  <Icon className="hidden h-4 w-4 sm:block" /> {label}
                </button>
              ))}
            </div>

            <div
              className={
                rataBiodata
                  ? "flex flex-1 flex-col justify-between gap-3 pt-4"
                  : "pt-5"
              }
            >
              {/* TAB BIODATA */}
              {activeTab === "biodata" && (
                <>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Kotak icon={User} label="Nama Lengkap" warna="emerald">
                      {profile.name}
                    </Kotak>
                    <Kotak icon={IdCard} label="NISN" warna="sky">
                      {profile.nisn}
                    </Kotak>
                    <Kotak
                      icon={GraduationCap}
                      label="Kelas / Kompetensi"
                      warna="emerald"
                    >
                      {[profile.kelas, profile.jurusan].filter(Boolean).join(" • ")}
                    </Kotak>
                    <Kotak
                      icon={Mail}
                      label="Email"
                      warna="slate"
                      aksi={
                        <button
                          type="button"
                          onClick={startEdit}
                          aria-label="Ubah email dan nomor WhatsApp"
                          className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-emerald-700 transition hover:bg-emerald-50"
                        >
                          <SquarePen className="h-4 w-4" />
                        </button>
                      }
                    >
                      {profile.email}
                    </Kotak>
                    <Kotak
                      icon={Phone}
                      label="No. WhatsApp"
                      warna="sky"
                      aksi={
                        <button
                          type="button"
                          onClick={startEdit}
                          aria-label="Ubah email dan nomor WhatsApp"
                          className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-emerald-700 transition hover:bg-emerald-50"
                        >
                          <SquarePen className="h-4 w-4" />
                        </button>
                      }
                    >
                      {formatWhatsappId(profile.whatsapp) || "Belum diisi"}
                    </Kotak>
                  </div>

                  <p className="rounded-2xl border border-slate-100 p-4 text-xs font-medium leading-relaxed text-slate-500">
                    Hanya email dan nomor WhatsApp yang bisa kamu ubah sendiri. Nama, NISN, dan kelas dikelola oleh sekolah, hubungi admin jika ada yang perlu dikoreksi.
                  </p>

                  <div className="rounded-2xl bg-gradient-to-br from-emerald-50/90 via-slate-50 to-teal-50/70 p-4 ring-1 ring-emerald-100/80">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <div>
                        <p className="text-xs font-bold text-slate-800">
                          Ringkasan Penempatan PKL
                        </p>
                        <p className="mt-0.5 text-[11px] font-medium text-slate-500">
                          {penempatan
                            ? `Penempatan aktif di: ${penempatan.perusahaan}`
                            : "Belum ada penempatan perusahaan aktif."}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setActiveTab("pkl")}
                        className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 self-start rounded-xl bg-white px-3.5 py-2 text-xs font-semibold text-emerald-700 shadow-2xs ring-1 ring-emerald-200/70 transition hover:bg-emerald-50 sm:self-center"
                      >
                        Lihat Tempat PKL <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </>
              )}

              {/* TAB TEMPAT PKL */}
              {activeTab === "pkl" && (
                <div className="space-y-4">
                  {penempatan ? (
                    <>
                      <div className="grid gap-3 sm:grid-cols-2">
                        <Kotak
                          icon={Building2}
                          label="Perusahaan / Instansi PKL"
                          warna="emerald"
                        >
                          {[penempatan.perusahaan, penempatan.bidang_usaha]
                            .filter(Boolean)
                            .join(" • ")}
                        </Kotak>
                        <Kotak
                          icon={MapPin}
                          label="Alamat Perusahaan"
                          warna="amber"
                        >
                          {penempatan.alamat}
                        </Kotak>
                        <Kotak
                          icon={User}
                          label="Pembimbing Lapangan (Mentor)"
                          warna="sky"
                        >
                          {penempatan.mentor}
                        </Kotak>
                        <Kotak
                          icon={GraduationCap}
                          label="Guru Pembimbing (Sekolah)"
                          warna="emerald"
                        >
                          {penempatan.guru}
                        </Kotak>
                        <Kotak
                          icon={CalendarRange}
                          label="Periode Pelaksanaan"
                          warna="sky"
                        >
                          {`${formatDate(penempatan.mulai)} – ${formatDate(penempatan.selesai)}`}
                        </Kotak>
                        <Kotak
                          icon={Clock}
                          label="Jadwal & Mode Kerja"
                          warna="amber"
                        >
                          {`${penempatan.mode} • ${penempatan.jamMasuk} – ${penempatan.jamPulang} (${penempatan.hariKerja})`}
                        </Kotak>
                      </div>

                      {mapsUrls && (
                        <>
                          <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
                            <a
                              href={mapsUrls.link}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                            >
                              <ExternalLink className="h-4 w-4" /> Buka di Google Maps
                            </a>
                          </div>

                          <iframe
                            title={`Peta ${penempatan.perusahaan}`}
                            src={mapsUrls.embed}
                            loading="lazy"
                            referrerPolicy="no-referrer-when-downgrade"
                            className="h-56 w-full rounded-2xl border border-slate-100"
                          />
                        </>
                      )}

                      <div className="space-y-3 rounded-2xl bg-emerald-50 p-4">
                        <div className="flex items-center justify-between">
                          <p className="text-xs font-bold text-emerald-800">
                            Progres PKL ({pkl.status})
                          </p>
                          <span className="text-xs font-extrabold text-emerald-700">
                            {pkl.percent}%
                          </span>
                        </div>
                        <div className="h-2 overflow-hidden rounded-full bg-white">
                          <div
                            className="h-full rounded-full bg-emerald-500 transition-all duration-500"
                            style={{ width: `${pkl.percent}%` }}
                          />
                        </div>
                        <div className="grid grid-cols-3 gap-2">
                          <div className="rounded-xl bg-white p-2.5 text-center">
                            <p className="text-sm font-extrabold text-slate-900">
                              {pkl.elapsed}
                            </p>
                            <p className="text-[11px] font-medium text-slate-400">
                              Hari berjalan
                            </p>
                          </div>
                          <div className="rounded-xl bg-white p-2.5 text-center">
                            <p className="text-sm font-extrabold text-slate-900">
                              {pkl.remaining}
                            </p>
                            <p className="text-[11px] font-medium text-slate-400">
                              Hari tersisa
                            </p>
                          </div>
                          <div className="rounded-xl bg-white p-2.5 text-center">
                            <p className="text-sm font-extrabold text-slate-900">
                              {pkl.total}
                            </p>
                            <p className="text-[11px] font-medium text-slate-400">
                              Total hari
                            </p>
                          </div>
                        </div>
                      </div>
                    </>
                  ) : (
                    <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/60 p-8 text-center">
                      <Building2 className="mx-auto h-8 w-8 text-slate-400" />
                      <p className="mt-2 text-xs font-bold text-slate-800">
                        Belum ada penempatan PKL
                      </p>
                      <p className="mt-1 text-xs font-medium text-slate-500">
                        Data penempatan instansi PKL belum ditetapkan oleh Admin sekolah.
                      </p>
                    </div>
                  )}
                </div>
              )}

              {/* TAB KEAMANAN */}
              {activeTab === "keamanan" && (
                <div className="grid items-start gap-5 md:grid-cols-[minmax(0,1fr)_260px]">
                  <form onSubmit={submitPassword} className="max-w-sm space-y-4" noValidate>
                    <Field label="Password lama" error={pwErrors.old}>
                      <PasswordInput
                        value={pw.old}
                        onChange={updatePw("old")}
                        show={showPw}
                        onToggle={() => setShowPw((v) => !v)}
                        hasError={!!pwErrors.old}
                        autoComplete="current-password"
                      />
                    </Field>

                    <Field
                      label="Password baru"
                      error={pwErrors.next}
                      hint="Minimal 8 karakter dan kombinasi huruf serta angka."
                    >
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
                        <p className="text-[11px] font-medium text-slate-500">
                          Kekuatan sandi:{" "}
                          <span className="font-semibold text-slate-700">
                            {STRENGTH[strength].label}
                          </span>
                        </p>
                      </div>
                    )}

                    <Field label="Ulangi password baru" error={pwErrors.confirm}>
                      <PasswordInput
                        value={pw.confirm}
                        onChange={updatePw("confirm")}
                        show={showPw}
                        onToggle={() => setShowPw((v) => !v)}
                        hasError={!!pwErrors.confirm}
                        autoComplete="new-password"
                      />
                    </Field>

                    <button
                      type="submit"
                      disabled={savingPw}
                      className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
                    >
                      {savingPw && <Loader2 className="h-4 w-4 animate-spin" />}
                      {savingPw ? "Menyimpan..." : "Simpan password baru"}
                    </button>
                  </form>

                  <div className="space-y-3">
                    <div className="rounded-2xl bg-slate-50 p-4">
                      <p className="flex items-center gap-2 text-xs font-bold text-slate-700">
                        <ShieldCheck className="h-4 w-4 text-emerald-700" /> Tips password aman
                      </p>
                      <ul className="mt-2 list-disc space-y-1 pl-4 text-xs font-medium text-slate-500">
                        <li>Minimal 8 karakter</li>
                        <li>Gabungkan huruf dan angka</li>
                        <li>Jangan pakai tanggal lahir</li>
                        <li>Jangan dibagikan ke siapa pun</li>
                      </ul>
                    </div>

                    <div
                      className={`rounded-2xl border p-3.5 text-xs ${
                        profile?.must_change_password
                          ? "border-amber-200 bg-amber-50 text-amber-800"
                          : "border-slate-100 bg-slate-50 text-slate-600"
                      }`}
                    >
                      <p className="font-bold">
                        {profile?.must_change_password
                          ? "Status: Menggunakan Sandi Awal"
                          : "Status: Sandi Pribadi Aktif"}
                      </p>
                      <p className="mt-0.5 text-[11px] font-medium">
                        {profile?.must_change_password
                          ? "Segera ganti password sementara Anda sekarang."
                          : "Akun Anda sudah terlindungi dengan kata sandi pribadi."}
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Modal Ubah Kontak */}
      {isEditing && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4"
          onClick={cancelEdit}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-white p-5 shadow-xl sm:rounded-3xl sm:p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-bold text-slate-900">
                Ubah Email &amp; No. WhatsApp
              </h3>
              <button
                type="button"
                onClick={cancelEdit}
                className="cursor-pointer rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={saveEdit} className="mt-4 space-y-4" noValidate>
              <Field label="Email" error={errors.email}>
                <input
                  type="email"
                  className={inputClass(!!errors.email)}
                  value={draft.email}
                  onChange={(e) =>
                    setDraft((d) => ({ ...d, email: e.target.value }))
                  }
                  autoComplete="email"
                />
              </Field>
              <Field
                label="No. WhatsApp"
                error={errors.whatsapp}
                hint="Contoh: +62 812-3456-7890"
              >
                <input
                  inputMode="tel"
                  className={inputClass(!!errors.whatsapp)}
                  value={draft.whatsapp}
                  onChange={(e) =>
                    setDraft((d) => ({ ...d, whatsapp: formatWhatsappId(e.target.value) }))
                  }
                  placeholder="Contoh: +62 812-3456-7890"
                  autoComplete="tel"
                />
              </Field>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={cancelEdit}
                  className="cursor-pointer rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
                >
                  <Check className="h-4 w-4" /> Simpan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {toast.show && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-2xl px-4 py-3 text-xs font-semibold text-white shadow-lg ${
            toast.type === "error" ? "bg-rose-600" : "bg-slate-900"
          }`}
        >
          <CheckCircle2
            className={`h-4 w-4 ${
              toast.type === "error" ? "text-white" : "text-emerald-400"
            }`}
          />
          <span>{toast.message}</span>
        </div>
      )}
    </div>
  );
}

export default ProfileSiswa;