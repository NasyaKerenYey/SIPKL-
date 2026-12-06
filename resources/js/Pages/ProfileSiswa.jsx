import React, { useEffect, useMemo, useRef, useState } from "react";
import Sidebar from "../component/layout/Sidebar";
import {
    Bell,
    Building2,
    CalendarRange,
    Camera,
    Check,
    Eye,
    EyeOff,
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
import { STUDENT, PKL } from "../utils/profile";

const PROFILE_KEY = "sipkl_profile";
const MAX_AVATAR_MB = 5; // batas file asli sebelum dikompres
const DAY_MS = 24 * 60 * 60 * 1000;
const MONTHS = [
    "Januari",
    "Februari",
    "Maret",
    "April",
    "Mei",
    "Juni",
    "Juli",
    "Agustus",
    "September",
    "Oktober",
    "November",
    "Desember",
];

const MAPS_QUERY = encodeURIComponent(`${PKL.perusahaan} ${PKL.alamat}`);
const MAPS_LINK = `https://www.google.com/maps/search/?api=1&query=${MAPS_QUERY}`;
const MAPS_EMBED = `https://www.google.com/maps?q=${MAPS_QUERY}&output=embed`;

// Data yang boleh diubah siswa
const DEFAULT_PROFILE = {
    avatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=200",
    email: "nasyava@smkn2-pekanbaru.sch.id",
    whatsapp: "+62 812-3456-7890",
};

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
    const d = new Date(`${key}T00:00:00`);
    return `${String(d.getDate()).padStart(2, "0")} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
};

const isValidEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);
const isValidWhatsapp = (v) =>
    /^(\+62|62|0)8\d{7,11}$/.test(v.replace(/[\s-]/g, ""));

const getStrength = (p) => {
    let s = 0;
    if (p.length >= 8) s++;
    if (/[a-z]/.test(p) && /[A-Z]/.test(p)) s++;
    if (/\d/.test(p)) s++;
    if (/[^A-Za-z0-9]/.test(p)) s++;
    return s;
};

const inputClass = (hasError) =>
    `w-full p-2.5 bg-slate-50 border rounded-xl text-xs outline-none transition focus:ring-2 ${
        hasError
            ? "border-rose-400 focus:ring-rose-200"
            : "border-slate-200 focus:border-emerald-500 focus:ring-emerald-200"
    }`;

/* ============================== KOMPONEN KECIL ============================== */

function Field({ label, error, children }) {
    return (
        <label className="block">
            <span className="text-xs font-semibold text-slate-600">
                {label}
            </span>
            <div className="mt-1">{children}</div>
            {error && (
                <p className="mt-1 text-[11px] font-medium text-rose-600">
                    {error}
                </p>
            )}
        </label>
    );
}

function InfoCard({ label, value, icon: Icon }) {
    return (
        <div className="p-3 bg-slate-50 rounded-xl space-y-1 min-w-0">
            <span className="text-slate-400 font-medium flex items-center gap-1.5">
                {Icon && <Icon className="w-3.5 h-3.5" />}
                {label}
            </span>
            <p className="font-bold text-slate-800 break-words">{value}</p>
        </div>
    );
}

function PasswordInput({
    value,
    onChange,
    show,
    onToggle,
    hasError,
    autoComplete,
}) {
    return (
        <div className="relative">
            <input
                type={show ? "text" : "password"}
                value={value}
                onChange={onChange}
                autoComplete={autoComplete}
                className={`${inputClass(hasError)} pr-10`}
            />
            <button
                type="button"
                onClick={onToggle}
                aria-label={
                    show ? "Sembunyikan password" : "Tampilkan password"
                }
                className="absolute inset-y-0 right-0 px-3 text-slate-400 hover:text-slate-700 cursor-pointer"
            >
                {show ? (
                    <EyeOff className="w-4 h-4" />
                ) : (
                    <Eye className="w-4 h-4" />
                )}
            </button>
        </div>
    );
}

/* ============================== HALAMAN ============================== */

function ProfileSiswa() {
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);
    const [activeTab, setActiveTab] = useState("biodata");

    // Toast
    const [toast, setToast] = useState({
        show: false,
        message: "",
        type: "success",
    });
    const toastTimer = useRef(null);
    useEffect(() => () => clearTimeout(toastTimer.current), []);
    const showToast = (message, type = "success") => {
        clearTimeout(toastTimer.current);
        setToast({ show: true, message, type });
        toastTimer.current = setTimeout(
            () => setToast((t) => ({ ...t, show: false })),
            3000,
        );
    };

    // Profil (disimpan di localStorage)
    const [profile, setProfile] = useState(() => {
        try {
            const raw = localStorage.getItem(PROFILE_KEY);
            return raw
                ? { ...DEFAULT_PROFILE, ...JSON.parse(raw) }
                : DEFAULT_PROFILE;
        } catch {
            return DEFAULT_PROFILE;
        }
    });
    useEffect(() => {
        try {
            localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
        } catch {
            /* storage penuh / diblokir */
        }
    }, [profile]);

    // Ubah foto
    const fileRef = useRef(null);
    const handleAvatarChange = async (e) => {
        const file = e.target.files?.[0];
        e.target.value = "";
        if (!file) return;
        if (!file.type.startsWith("image/"))
            return showToast("File harus berupa gambar.", "error");
        if (file.size > MAX_AVATAR_MB * 1024 * 1024)
            return showToast(
                `Ukuran foto maksimal ${MAX_AVATAR_MB} MB.`,
                "error",
            );

        try {
            const avatar = await fileToCompressedDataUrl(file);
            setProfile((p) => ({ ...p, avatar }));
            showToast("Foto profil diperbarui.");
        } catch {
            showToast("Gagal memproses foto.", "error");
        }
    };

    // Edit kontak
    const [isEditing, setIsEditing] = useState(false);
    const [draft, setDraft] = useState({ email: "", whatsapp: "" });
    const [errors, setErrors] = useState({});

    const startEdit = () => {
        setDraft({ email: profile.email, whatsapp: profile.whatsapp });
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
        if (!isValidWhatsapp(whatsapp))
            next.whatsapp =
                "Nomor WhatsApp tidak valid (contoh: 0812-3456-7890).";
        setErrors(next);
        if (Object.keys(next).length) return;

        setProfile((p) => ({ ...p, email, whatsapp }));
        setIsEditing(false);
        showToast("Biodata berhasil diperbarui.");
    };

    // Ganti password
    const [pw, setPw] = useState({ old: "", next: "", confirm: "" });
    const [pwErrors, setPwErrors] = useState({});
    const [showPw, setShowPw] = useState(false);
    const strength = getStrength(pw.next);

    const updatePw = (field) => (e) => {
        setPw((p) => ({ ...p, [field]: e.target.value }));
        setPwErrors((er) => ({ ...er, [field]: undefined }));
    };

    const submitPassword = (e) => {
        e.preventDefault();
        const er = {};
        if (!pw.old) er.old = "Password lama wajib diisi.";
        if (pw.next.length < 8) er.next = "Minimal 8 karakter.";
        else if (!/[A-Za-z]/.test(pw.next) || !/\d/.test(pw.next))
            er.next = "Harus mengandung huruf dan angka.";
        else if (pw.next === pw.old)
            er.next = "Password baru tidak boleh sama dengan password lama.";
        if (pw.confirm !== pw.next)
            er.confirm = "Konfirmasi password tidak cocok.";
        setPwErrors(er);
        if (Object.keys(er).some((k) => er[k])) return;

        // TODO: kirim ke API. Password lama HARUS diverifikasi di server, bukan di frontend.
        setPw({ old: "", next: "", confirm: "" });
        setShowPw(false);
        showToast("Password berhasil diubah.");
    };

    // Progress PKL (dari periode di utils/profile)
    const pkl = useMemo(() => {
        const now = new Date();
        const start = new Date(`${PKL.mulai}T00:00:00`);
        const end = new Date(`${PKL.selesai}T23:59:59`);
        const total = Math.ceil((end - start) / DAY_MS);
        const elapsed = Math.min(
            Math.max(Math.floor((now - start) / DAY_MS) + 1, 0),
            total,
        );
        const status =
            now < start
                ? "Belum dimulai"
                : now > end
                  ? "Selesai"
                  : "Berlangsung";
        return {
            total,
            elapsed,
            remaining: total - elapsed,
            percent: Math.round((elapsed / total) * 100),
            status,
        };
    }, []);

    return (
        <div className="min-h-screen w-full bg-slate-100 font-poppins text-slate-800">
            {/* TOAST */}
            <div
                className={`fixed top-4 right-4 left-4 sm:left-auto z-[70] transition-all duration-300 ${
                    toast.show
                        ? "opacity-100 translate-y-0"
                        : "opacity-0 -translate-y-4 pointer-events-none"
                }`}
                role="status"
                aria-live="polite"
            >
                <div className="bg-slate-900 text-white px-4 py-3 rounded-2xl shadow-xl flex items-center gap-3 sm:w-fit sm:ml-auto">
                    <Bell
                        className={`w-5 h-5 shrink-0 ${
                            toast.type === "error"
                                ? "text-rose-400"
                                : "text-emerald-400"
                        }`}
                    />
                    <span className="text-xs font-medium">{toast.message}</span>
                </div>
            </div>

            {/* OVERLAY MOBILE/TABLET */}
            {isSidebarOpen && (
                <div
                    className="fixed inset-0 bg-slate-900/40 z-30 lg:hidden backdrop-blur-sm"
                    onClick={() => setIsSidebarOpen(false)}
                />
            )}

            <Sidebar
                isOpen={isSidebarOpen}
                onClose={() => setIsSidebarOpen(false)}
            />

            <div className="lg:pl-24">
                <main className="w-full max-w-6xl mx-auto p-4 sm:p-6 lg:p-8 space-y-5 sm:space-y-6">
                    {/* HEADER */}
                    <header className="flex items-center gap-3">
                        <button
                            onClick={() => setIsSidebarOpen((v) => !v)}
                            aria-label="Buka menu"
                            className="p-2 text-slate-700 hover:text-emerald-700 lg:hidden rounded-xl bg-white shadow-sm border border-slate-200 cursor-pointer transition-all active:scale-95"
                        >
                            {isSidebarOpen ? (
                                <X className="w-5 h-5" />
                            ) : (
                                <Menu className="w-5 h-5" />
                            )}
                        </button>
                        <h1 className="text-xl sm:text-2xl font-bold text-slate-900">
                            Profil Saya
                        </h1>
                    </header>

                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 sm:gap-6 lg:items-start">
                        {/* KOLOM KIRI */}
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-1 gap-5 sm:gap-6 md:items-start">
                            {/* Identitas */}
                            <div className="bg-white p-5 sm:p-6 rounded-3xl shadow-sm border border-slate-100 flex flex-col items-center text-center">
                                <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-full overflow-hidden border-4 border-emerald-500 mb-4 shadow-md">
                                    <img
                                        src={profile.avatar}
                                        alt="Foto profil"
                                        className="w-full h-full object-cover"
                                    />
                                </div>
                                <h2 className="text-lg font-bold text-slate-900">
                                    {STUDENT.nama}
                                </h2>
                                <p className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full mt-1">
                                    {STUDENT.jurusan}
                                </p>
                                <p className="text-[11px] text-slate-400 mt-1">
                                    NISN: {STUDENT.nisn}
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
                                    className="mt-5 w-full py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl flex items-center justify-center gap-2 transition-colors cursor-pointer"
                                >
                                    <Camera className="w-4 h-4" /> Ubah Foto
                                    Profil
                                </button>
                                <p className="mt-2 text-[10px] text-slate-400">
                                    JPG/PNG, maksimal {MAX_AVATAR_MB} MB
                                    (dikompres otomatis)
                                </p>
                            </div>

                            {/* Lokasi PKL */}
                            <div className="bg-white p-5 rounded-3xl shadow-sm border border-slate-100 space-y-4">
                                <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                                    Status Lokasi PKL
                                </h3>
                                <div className="flex items-center gap-3">
                                    <div className="p-3 bg-sky-100 text-sky-600 rounded-2xl shrink-0">
                                        <Building2 className="w-6 h-6" />
                                    </div>
                                    <div className="min-w-0">
                                        <h4 className="text-sm font-bold text-slate-800">
                                            {PKL.perusahaan}
                                        </h4>
                                        <p className="text-[11px] text-slate-500">
                                            {PKL.kota}
                                        </p>
                                    </div>
                                </div>

                                <div className="flex items-start gap-2 text-[11px] text-slate-500">
                                    <MapPin className="w-4 h-4 shrink-0 mt-0.5 text-slate-400" />
                                    <span>{PKL.alamat}</span>
                                </div>

                                <a
                                    href={MAPS_LINK}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="w-full py-2 bg-sky-50 hover:bg-sky-100 text-sky-700 text-xs font-bold rounded-xl flex items-center justify-center gap-2 transition-colors"
                                >
                                    <ExternalLink className="w-4 h-4" /> Buka di
                                    Google Maps
                                </a>

                                <div className="space-y-1.5">
                                    <div className="flex justify-between text-[11px] font-semibold">
                                        <span className="text-slate-500">
                                            {pkl.status}
                                        </span>
                                        <span className="text-emerald-700">
                                            {pkl.percent}%
                                        </span>
                                    </div>
                                    <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                                        <div
                                            className="h-full bg-emerald-500 rounded-full transition-all duration-500"
                                            style={{ width: `${pkl.percent}%` }}
                                        />
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* KOLOM KANAN */}
                        <div className="lg:col-span-2 bg-white p-4 sm:p-6 rounded-3xl shadow-sm border border-slate-100 space-y-6 min-w-0">
                            {/* Tab */}
                            <div
                                role="tablist"
                                className="flex gap-5 border-b border-slate-100 overflow-x-auto"
                            >
                                {TABS.map((tab) => (
                                    <button
                                        key={tab.id}
                                        role="tab"
                                        aria-selected={activeTab === tab.id}
                                        onClick={() => setActiveTab(tab.id)}
                                        className={`shrink-0 whitespace-nowrap text-xs sm:text-sm font-bold pb-3 -mb-px border-b-2 transition-all cursor-pointer ${
                                            activeTab === tab.id
                                                ? "text-emerald-600 border-emerald-600"
                                                : "text-slate-400 border-transparent hover:text-slate-600"
                                        }`}
                                    >
                                        {tab.label}
                                    </button>
                                ))}
                            </div>

                            {/* TAB 1: BIODATA */}
                            {activeTab === "biodata" && (
                                <form
                                    onSubmit={saveEdit}
                                    className="space-y-4"
                                    noValidate
                                >
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 text-xs">
                                        <InfoCard
                                            label="Nama Lengkap"
                                            value={STUDENT.nama}
                                        />
                                        <InfoCard
                                            label="Kelas / Kompetensi"
                                            value={STUDENT.kelas}
                                        />

                                        {isEditing ? (
                                            <>
                                                <Field
                                                    label="Email"
                                                    error={errors.email}
                                                >
                                                    <input
                                                        type="email"
                                                        value={draft.email}
                                                        onChange={(e) =>
                                                            setDraft((d) => ({
                                                                ...d,
                                                                email: e.target
                                                                    .value,
                                                            }))
                                                        }
                                                        className={inputClass(
                                                            !!errors.email,
                                                        )}
                                                        autoComplete="email"
                                                    />
                                                </Field>
                                                <Field
                                                    label="No. WhatsApp"
                                                    error={errors.whatsapp}
                                                >
                                                    <input
                                                        type="tel"
                                                        value={draft.whatsapp}
                                                        onChange={(e) =>
                                                            setDraft((d) => ({
                                                                ...d,
                                                                whatsapp:
                                                                    e.target
                                                                        .value,
                                                            }))
                                                        }
                                                        className={inputClass(
                                                            !!errors.whatsapp,
                                                        )}
                                                        autoComplete="tel"
                                                    />
                                                </Field>
                                            </>
                                        ) : (
                                            <>
                                                <InfoCard
                                                    label="Email"
                                                    value={profile.email}
                                                    icon={Mail}
                                                />
                                                <InfoCard
                                                    label="No. WhatsApp"
                                                    value={profile.whatsapp}
                                                    icon={Phone}
                                                />
                                            </>
                                        )}
                                    </div>

                                    {isEditing ? (
                                        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
                                            <button
                                                type="button"
                                                onClick={cancelEdit}
                                                className="py-2.5 px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition-colors cursor-pointer"
                                            >
                                                Batal
                                            </button>
                                            <button
                                                type="submit"
                                                className="py-2.5 px-4 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl transition-colors flex items-center justify-center gap-2 cursor-pointer"
                                            >
                                                <Check className="w-4 h-4" />{" "}
                                                Simpan Perubahan
                                            </button>
                                        </div>
                                    ) : (
                                        <div className="flex sm:justify-end">
                                            <button
                                                type="button"
                                                onClick={startEdit}
                                                className="w-full sm:w-auto py-2.5 px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition-colors flex items-center justify-center gap-2 cursor-pointer"
                                            >
                                                <Pencil className="w-4 h-4" />{" "}
                                                Ubah Kontak
                                            </button>
                                        </div>
                                    )}
                                    <p className="text-[11px] text-slate-400">
                                        Nama dan kelas dikelola oleh sekolah.
                                        Hubungi admin jika ada yang perlu
                                        dikoreksi.
                                    </p>
                                </form>
                            )}

                            {/* TAB 2: INSTANSI PKL */}
                            {activeTab === "pkl" && (
                                <div className="space-y-4 text-xs">
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                                        <InfoCard
                                            label="Pembimbing Lapangan (Perusahaan)"
                                            value={PKL.pembimbingLapangan}
                                        />
                                        <InfoCard
                                            label="Guru Pembimbing (Sekolah)"
                                            value={PKL.guruPembimbing}
                                        />
                                    </div>
                                    <InfoCard
                                        label="Periode Pelaksanaan"
                                        icon={CalendarRange}
                                        value={`${formatDate(PKL.mulai)} – ${formatDate(PKL.selesai)}`}
                                    />

                                    <div className="rounded-2xl overflow-hidden border border-slate-200">
                                        <iframe
                                            title={`Lokasi ${PKL.perusahaan}`}
                                            src={MAPS_EMBED}
                                            loading="lazy"
                                            referrerPolicy="no-referrer-when-downgrade"
                                            className="w-full h-56 sm:h-64"
                                        />
                                    </div>

                                    <div className="p-4 bg-emerald-50 border border-emerald-100 rounded-2xl space-y-3">
                                        <div className="flex justify-between items-center">
                                            <span className="font-bold text-emerald-800">
                                                Progres PKL
                                            </span>
                                            <span className="font-black text-emerald-800 text-base">
                                                {pkl.percent}%
                                            </span>
                                        </div>
                                        <div className="h-2.5 bg-white rounded-full overflow-hidden">
                                            <div
                                                className="h-full bg-emerald-500 rounded-full transition-all duration-500"
                                                style={{
                                                    width: `${pkl.percent}%`,
                                                }}
                                            />
                                        </div>
                                        <div className="grid grid-cols-3 gap-2 text-center">
                                            <div>
                                                <p className="font-black text-slate-900 text-base">
                                                    {pkl.elapsed}
                                                </p>
                                                <p className="text-[10px] text-slate-500">
                                                    Hari berjalan
                                                </p>
                                            </div>
                                            <div>
                                                <p className="font-black text-slate-900 text-base">
                                                    {pkl.remaining}
                                                </p>
                                                <p className="text-[10px] text-slate-500">
                                                    Hari tersisa
                                                </p>
                                            </div>
                                            <div>
                                                <p className="font-black text-slate-900 text-base">
                                                    {pkl.total}
                                                </p>
                                                <p className="text-[10px] text-slate-500">
                                                    Total hari
                                                </p>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* TAB 3: KEAMANAN */}
                            {activeTab === "keamanan" && (
                                <form
                                    onSubmit={submitPassword}
                                    className="space-y-4 max-w-sm"
                                    noValidate
                                >
                                    <div className="flex items-start gap-2 p-3 bg-slate-50 rounded-xl text-[11px] text-slate-500">
                                        <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                                        <span>
                                            Gunakan minimal 8 karakter dengan
                                            kombinasi huruf dan angka.
                                        </span>
                                    </div>

                                    <Field
                                        label="Password Lama"
                                        error={pwErrors.old}
                                    >
                                        <PasswordInput
                                            value={pw.old}
                                            onChange={updatePw("old")}
                                            show={showPw}
                                            onToggle={() =>
                                                setShowPw((v) => !v)
                                            }
                                            hasError={!!pwErrors.old}
                                            autoComplete="current-password"
                                        />
                                    </Field>

                                    <Field
                                        label="Password Baru"
                                        error={pwErrors.next}
                                    >
                                        <PasswordInput
                                            value={pw.next}
                                            onChange={updatePw("next")}
                                            show={showPw}
                                            onToggle={() =>
                                                setShowPw((v) => !v)
                                            }
                                            hasError={!!pwErrors.next}
                                            autoComplete="new-password"
                                        />
                                    </Field>

                                    {pw.next && (
                                        <div className="space-y-1">
                                            <div className="grid grid-cols-4 gap-1">
                                                {[0, 1, 2, 3].map((i) => (
                                                    <div
                                                        key={i}
                                                        className={`h-1.5 rounded-full transition-colors ${
                                                            i < strength
                                                                ? STRENGTH[
                                                                      strength
                                                                  ].bar
                                                                : "bg-slate-200"
                                                        }`}
                                                    />
                                                ))}
                                            </div>
                                            <p className="text-[11px] text-slate-500">
                                                Kekuatan:{" "}
                                                {STRENGTH[strength].label}
                                            </p>
                                        </div>
                                    )}

                                    <Field
                                        label="Konfirmasi Password Baru"
                                        error={pwErrors.confirm}
                                    >
                                        <PasswordInput
                                            value={pw.confirm}
                                            onChange={updatePw("confirm")}
                                            show={showPw}
                                            onToggle={() =>
                                                setShowPw((v) => !v)
                                            }
                                            hasError={!!pwErrors.confirm}
                                            autoComplete="new-password"
                                        />
                                    </Field>

                                    <button
                                        type="submit"
                                        className="w-full sm:w-auto py-2.5 px-5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl transition-colors cursor-pointer"
                                    >
                                        Simpan Password
                                    </button>
                                </form>
                            )}
                        </div>
                    </div>
                </main>
            </div>
        </div>
    );
}

export default ProfileSiswa;
