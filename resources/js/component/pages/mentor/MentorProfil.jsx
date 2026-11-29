import { useEffect, useMemo, useReducer, useRef, useState } from "react";
import {
  ArrowRight,
  Briefcase,
  Building2,
  Camera,
  ExternalLink,
  Eye,
  EyeOff,
  Lock,
  Mail,
  MapPin,
  Palette,
  Phone,
  ShieldCheck,
  SquarePen,
  Trash2,
  User,
  Users,
} from "lucide-react";
import useToast from "../../../hooks/useToast";
import { fileToCompressedDataUrl } from "../../../utils/attendance";
import { getCurrentMentor } from "../../../utils/mentorAuth";
import { api } from "../../../utils/api";
import { getToken, setSession } from "../../../utils/auth";
import {
  listPenempatan,
  ubahPasswordMentor,
  updateMentorFoto,
  updateMentorKontak,
} from "../../../utils/mentorData";
import { Link } from "../../../utils/router";
import MentorLayout from "../../layout/MentorLayout";
import { Badge, Modal } from "../../mentor/ui";

const SAMPUL_SMK = new URL("../../../assets/footersmk.png", import.meta.url).href;
const MAX_AVATAR_MB = 5;

const TABS = [
  ["biodata", "Biodata", User],
  ["perusahaan", "Perusahaan", Building2],
  ["keamanan", "Keamanan", ShieldCheck],
];

const TEMA = [
  { nama: "Emerald", a: "#065f46", b: "#047857" },
  { nama: "Teal", a: "#0f766e", b: "#115e59" },
  { nama: "Biru", a: "#0369a1", b: "#0c4a6e" },
  { nama: "Slate", a: "#334155", b: "#1e293b" },
  { nama: "Ungu", a: "#6d28d9", b: "#4c1d95" },
];

const IKON = {
  emerald: "bg-emerald-50 text-[#065f46]",
  sky: "bg-sky-50 text-sky-700",
  amber: "bg-amber-50 text-amber-600",
  rose: "bg-rose-50 text-rose-600",
  slate: "bg-slate-100 text-slate-500",
};

const STRENGTH = [
  { label: "Terlalu lemah", bar: "bg-slate-300" },
  { label: "Lemah", bar: "bg-rose-500" },
  { label: "Cukup", bar: "bg-amber-500" },
  { label: "Kuat", bar: "bg-emerald-500" },
  { label: "Sangat kuat", bar: "bg-[#065f46]" },
];

const inisial = (nama) =>
  String(nama || "")
    .split(" ")
    .filter((k) => k && !/\.$|^(Ibu|Bpk)$/.test(k))
    .slice(0, 2)
    .map((k) => k[0])
    .join("")
    .toUpperCase() || "AF";

const formatWaOtomatis = (nilai) => {
  let digits = String(nilai || "").replace(/\D/g, "");
  if (digits.startsWith("62")) digits = digits.slice(2);
  if (digits.startsWith("0")) digits = digits.slice(1);
  digits = digits.slice(0, 13);
  if (!digits) return "+62 ";
  const p1 = digits.slice(0, 3);
  const p2 = digits.slice(3, 7);
  const p3 = digits.slice(7, 11);
  const p4 = digits.slice(11);
  return "+62 " + [p1, p2, p3, p4].filter(Boolean).join("-");
};

const getStrength = (p) => {
  let s = 0;
  if (p.length >= 6) s++;
  if (/[a-z]/.test(p) && /[A-Z]/.test(p)) s++;
  if (/\d/.test(p)) s++;
  if (/[^A-Za-z0-9]/.test(p)) s++;
  return s;
};

const kunciTema = (id) => "mentor_profil_tema_admin_v1_" + id;
const bacaTema = (id) => {
  try {
    return JSON.parse(localStorage.getItem(kunciTema(id))) || TEMA[0];
  } catch {
    return TEMA[0];
  }
};

function Kotak({ icon: Icon, label, warna = "emerald", aksi, children }) {
  return (
    <div className="flex min-w-0 items-center gap-3 rounded-2xl border border-slate-100 bg-[#f8fafc] p-3.5">
      <span
        className={
          "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl " +
          IKON[warna]
        }
      >
        <Icon className="h-5 w-5" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[11px] font-medium text-slate-400">{label}</p>
        <div className="mt-0.5 break-words text-xs font-bold text-slate-800">
          {children || "-"}
        </div>
      </div>
      {aksi}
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
        className={`w-full rounded-xl border bg-white px-3.5 py-2.5 pr-10 text-xs font-normal text-slate-800 outline-none transition ${
          hasError
            ? "border-rose-400 focus:ring-2 focus:ring-rose-200"
            : "border-slate-200 focus:border-[#065f46] focus:ring-2 focus:ring-emerald-500/15"
        }`}
      />
      <button
        type="button"
        onClick={onToggle}
        aria-label={show ? "Sembunyikan password" : "Tampilkan password"}
        className="absolute inset-y-0 right-0 cursor-pointer px-3 text-slate-400 hover:text-slate-700"
      >
        {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
      </button>
    </div>
  );
}

export default function MentorProfil() {
  const [, refresh] = useReducer((x) => x + 1, 0);
  const mentor = getCurrentMentor() || {};
  const { toastEl, showToast } = useToast();

  const [tema, setTema] = useState(() => bacaTema(mentor.id));
  const [palet, setPalet] = useState(false);
  const [tab, setTab] = useState("biodata");
  const [edit, setEdit] = useState(false);
  const [telp, setTelp] = useState("");
  const [galat, setGalat] = useState("");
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

  const simpanTema = (t) => {
    setTema(t);
    try {
      localStorage.setItem(kunciTema(mentor.id), JSON.stringify(t));
    } catch {
      /* abaikan */
    }
  };

  const handleAvatarChange = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!["image/jpeg", "image/png"].includes(file.type)) {
      return showToast("Format foto harus JPG atau PNG.", "error");
    }
    if (file.size > MAX_AVATAR_MB * 1024 * 1024) {
      return showToast(`Ukuran foto maksimal ${MAX_AVATAR_MB} MB.`, "error");
    }

    try {
      const token = getToken();
      if (token && !token.endsWith(".dev")) {
        const fd = new FormData();
        fd.append("avatar", file);
        const apiRes = await api("/api/v1/profile/avatar", { method: "POST", body: fd });
        if (!apiRes?.ok || !apiRes.data?.data) return showToast(apiRes?.data?.message || "Gagal mengunggah foto profil.", "error");
        setSession(token, apiRes.data.data);
        updateMentorFoto(mentor.id, apiRes.data.avatar_url || apiRes.data.data?.avatar_url || "");
        refresh();
        return showToast("Foto profil diperbarui.");
      }
      const dataUrl = await fileToCompressedDataUrl(file);
      const res = updateMentorFoto(mentor.id, dataUrl);
      if (!res.ok) return showToast("Gagal menyimpan foto profil.", "error");
      refresh();
      showToast("Foto profil diperbarui.");
    } catch {
      showToast("Gagal memproses foto.", "error");
    }
  };

  const hapusFoto = async () => {
    const token = getToken();
    if (token && !token.endsWith(".dev")) {
      const apiRes = await api("/api/v1/profile/avatar", { method: "DELETE" });
      if (!apiRes?.ok || !apiRes.data?.data) return showToast(apiRes?.data?.message || "Gagal menghapus foto profil.", "error");
      setSession(token, apiRes.data.data);
    }
    const res = updateMentorFoto(mentor.id, "");
    if (!res.ok) return showToast("Gagal menghapus foto profil.", "error");
    refresh();
    showToast("Foto profil dihapus.");
  };

  const bukaEdit = () => {
    setTelp(mentor?.telepon ? formatWaOtomatis(mentor.telepon) : "+62 ");
    setGalat("");
    setEdit(true);
  };

  const simpanEdit = (e) => {
    e.preventDefault();
    const formatted = formatWaOtomatis(telp).trim();
    const localDigits = formatted.replace(/\D/g, "").replace(/^62/, "");
    if (localDigits.length < 8 || localDigits.length > 13) {
      return setGalat("Nomor WhatsApp harus 8-13 angka setelah +62.");
    }
    const res = updateMentorKontak(mentor.id, formatted);
    if (!res.ok) {
      return showToast("Gagal memperbarui nomor WhatsApp.", "error");
    }
    setEdit(false);
    setGalat("");
    refresh();
    showToast("Nomor WhatsApp diperbarui.");
  };

  const [pw, setPw] = useState({ old: "", next: "", confirm: "" });
  const [pwErrors, setPwErrors] = useState({});
  const [showPw, setShowPw] = useState({ old: false, next: false, confirm: false });
  const strength = getStrength(pw.next);

  const updatePw = (field) => (e) => {
    setPw((p) => ({ ...p, [field]: e.target.value }));
    setPwErrors((er) => ({ ...er, [field]: undefined }));
  };

  const submitPassword = async (e) => {
    e.preventDefault();
    const er = {};
    if (!pw.old) er.old = "Password lama wajib diisi.";
    if (pw.next.length < 8) er.next = "Minimal 8 karakter.";
    else if (pw.next === pw.old)
      er.next = "Password baru tidak boleh sama dengan password lama.";
    if (pw.confirm !== pw.next) er.confirm = "Konfirmasi password tidak cocok.";
    setPwErrors(er);
    if (Object.keys(er).some((k) => er[k])) return;

    const res = await ubahPasswordMentor(mentor.id, pw.old, pw.next);
    if (!res.ok) {
      if (res.reason === "wrong_old") {
        setPwErrors({ old: res.message || "Password lama tidak sesuai." });
        return showToast(res.message || "Password lama tidak sesuai.", "error");
      }
      if (res.reason === "short") {
        setPwErrors({ next: res.message || "Minimal 8 karakter." });
        return showToast(res.message || "Password baru minimal 8 karakter.", "error");
      }
      if (res.reason === "same") {
        setPwErrors({
          next: res.message || "Password baru tidak boleh sama dengan password lama.",
        });
        return showToast(
          res.message || "Password baru tidak boleh sama dengan password lama.",
          "error"
        );
      }
      return showToast(res.message || "Gagal mengubah password.", "error");
    }

    setPw({ old: "", next: "", confirm: "" });
    setShowPw({ old: false, next: false, confirm: false });
    showToast("Password berhasil diubah.");
  };

  const penempatanAktif = useMemo(
    () => (mentor.id ? listPenempatan(mentor.id).filter((p) => !p.terkunci) : []),
    [mentor.id]
  );
  const siswaAktif = penempatanAktif.length;
  const namaPerusahaan =
    typeof mentor?.perusahaan === "string"
      ? mentor.perusahaan
      : mentor?.perusahaan?.nama || "PT Netviro";
  const alamatPerusahaan =
    typeof mentor?.perusahaan === "object" ? mentor?.perusahaan?.alamat : "";
  const statusPerusahaan =
    typeof mentor?.perusahaan === "object"
      ? mentor?.perusahaan?.status ?? "aktif"
      : "aktif";
  const jabatanMentor = mentor.jabatan || "Pembimbing Lapangan";
  const rataBiodata = tab === "biodata";

  return (
    <MentorLayout
      title="Profil Mentor"
      subtitle="Pengaturan akun Pembimbing Lapangan dan tahun ajaran aktif"
      toastEl={toastEl}
      hideProfile
      hideSearch
    >
      <div className="space-y-4 sm:space-y-6">
        {/* Banner Atas Ilustrasi Sekolah (persis konsep Profil Admin) */}
        <div className="relative min-h-[120px] overflow-hidden rounded-2xl border border-slate-200/80 bg-gradient-to-r from-[#f2fbf6] via-[#f7fcfa] to-[#e6f5ed] shadow-2xs sm:min-h-[130px] sm:rounded-3xl">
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
          <div className="pointer-events-none absolute inset-y-0 left-0 w-[64%] bg-gradient-to-r from-[#f2fbf6] via-[#f4fbf8]/95 to-transparent sm:w-3/5" />

          <div className="relative px-4 py-4 sm:px-7 sm:py-6">
            <div className="min-w-0 max-w-[62%] sm:max-w-xl">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-[#dff2e8] px-3 py-1 text-[10px] font-semibold text-[#065f46] sm:text-[11px]">
                <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">
                  Pembimbing Lapangan · {namaPerusahaan}
                </span>
              </div>
              <h2 className="mt-2 text-lg font-extrabold tracking-tight text-slate-900 sm:mt-2.5 sm:text-2xl">
                Akun &amp; Profil Mentor
              </h2>
              <p className="mt-1 text-[11px] font-normal leading-snug text-slate-600 sm:text-xs">
                Kelola identitas, kontak, ringkasan bimbingan lapangan, dan
                keamanan akun.
              </p>
            </div>
          </div>
        </div>

        {/* Grid Utama: Kartu Profil Kiri & Kartu Tab Kanan */}
        <div
          style={tinggiKiri ? { "--tinggi-kiri": tinggiKiri + "px" } : undefined}
          className="grid gap-4 sm:gap-6 lg:grid-cols-[310px_minmax(0,1fr)] lg:items-start"
        >
          {/* Kartu Kiri */}
          <div ref={kiriRef}>
            <div className="relative flex flex-col rounded-2xl border border-slate-200/80 bg-white shadow-2xs sm:rounded-3xl">
              <div
                className="relative h-28 overflow-hidden rounded-t-2xl sm:rounded-t-3xl"
                style={{
                  background:
                    "linear-gradient(120deg, " + tema.a + ", " + tema.b + ")",
                }}
              >
                <div
                  className="absolute inset-0"
                  style={{
                    backgroundImage:
                      "radial-gradient(rgba(255,255,255,.16) 1px, transparent 1px)",
                    backgroundSize: "14px 14px",
                  }}
                />
              </div>

              <button
                type="button"
                onClick={() => setPalet((v) => !v)}
                aria-label="Ganti warna sampul"
                title="Ganti warna sampul"
                className="absolute right-3 top-3 z-20 flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl bg-white/95 text-slate-700 shadow-2xs transition hover:bg-white"
              >
                <Palette className="h-4 w-4" />
              </button>

              {palet && (
                <div className="absolute right-3 top-13 z-30 w-56 rounded-2xl border border-slate-200 bg-white p-3 shadow-md">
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
                          aria-label={"Warna " + t.nama}
                          onClick={() => simpanTema({ a: t.a, b: t.b })}
                          className={
                            "h-7 w-7 cursor-pointer rounded-full transition " +
                            (dipakai
                              ? "ring-2 ring-slate-800 ring-offset-2"
                              : "hover:scale-110")
                          }
                          style={{
                            background:
                              "linear-gradient(120deg, " +
                              t.a +
                              ", " +
                              t.b +
                              ")",
                          }}
                        />
                      );
                    })}
                    <label
                      title="Warna sendiri"
                      className="relative h-7 w-7 cursor-pointer overflow-hidden rounded-full border border-dashed border-slate-300 bg-slate-50 text-center text-xs leading-7 text-slate-500"
                    >
                      +
                      <input
                        type="color"
                        value={
                          /^#[0-9a-f]{6}$/i.test(tema.a) ? tema.a : "#065f46"
                        }
                        onChange={(e) =>
                          simpanTema({ a: e.target.value, b: e.target.value })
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

              <div className="flex flex-col px-4 pb-5 text-center sm:px-6">
                <div className="relative z-10 -mt-14 flex justify-center">
                  <div className="relative">
                    <div className="flex h-26 w-26 items-center justify-center overflow-hidden rounded-full bg-[#e6f5ed] text-2xl font-extrabold text-[#065f46] ring-4 ring-white shadow-2xs">
                      {mentor.foto ? (
                        <img
                          src={mentor.foto}
                          alt={mentor.nama}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        inisial(mentor.nama)
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => fileRef.current?.click()}
                      aria-label="Ubah foto profil"
                      className="absolute bottom-0.5 right-0.5 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-[#065f46] text-white ring-2 ring-white transition hover:bg-[#044e3a]"
                    >
                      <Camera className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <h3 className="mt-3 break-words text-base font-extrabold text-slate-900">
                  {mentor.nama || "Bpk. Ahmad Fauzi, S.T."}
                </h3>
                <p className="mt-1.5 inline-block self-center rounded-full bg-[#e6f5ed] px-3.5 py-1 text-[11px] font-semibold text-[#065f46]">
                  {jabatanMentor}
                </p>
                <p className="mt-2 text-[11px] font-medium text-slate-400">
                  Periode Aktif: Tahun Ajaran 2026/2027
                </p>

                <ul className="mt-4 space-y-2.5 border-t border-slate-100 pt-4 text-left">
                  {[
                    [Building2, namaPerusahaan],
                    [Phone, mentor.telepon || "-"],
                    [Mail, mentor.email || "-"],
                  ].map(([Icon, nilai], i) => (
                    <li
                      key={i}
                      className="flex items-center gap-2.5 text-xs font-medium text-slate-600"
                    >
                      <Icon className="h-4 w-4 shrink-0 text-[#065f46]" />
                      <span className="min-w-0 truncate">{nilai}</span>
                    </li>
                  ))}
                </ul>

                <div className="space-y-2 pt-4">
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                  >
                    <Camera className="h-4 w-4 text-slate-600" /> Ubah Foto Profil
                  </button>
                  <button
                    type="button"
                    disabled={!mentor.foto}
                    onClick={hapusFoto}
                    className={
                      "inline-flex w-full items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-semibold transition " +
                      (mentor.foto
                        ? "cursor-pointer border-rose-200 bg-white text-rose-600 hover:border-rose-300 hover:bg-rose-50"
                        : "cursor-not-allowed border-slate-200/80 bg-white text-slate-300")
                    }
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
                  <p className="pt-0.5 text-[10px] font-medium text-slate-400">
                    JPG/PNG, maksimal {MAX_AVATAR_MB} MB (dikompres otomatis)
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Kartu Kanan (Tab Biodata, Perusahaan, Keamanan) */}
          <div className="min-w-0">
            <div
              className={
                "flex min-w-0 flex-col rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs sm:rounded-3xl sm:p-6 " +
                (rataBiodata && tinggiKiri
                  ? "lg:min-h-[var(--tinggi-kiri)]"
                  : "")
              }
            >
              <div
                className="grid grid-cols-3 gap-1 rounded-2xl bg-[#f1f5f9] p-1.5"
                role="tablist"
              >
                {TABS.map(([key, label, Icon]) => (
                  <button
                    key={key}
                    type="button"
                    role="tab"
                    aria-selected={tab === key}
                    onClick={() => setTab(key)}
                    className={
                      "flex cursor-pointer items-center justify-center gap-1.5 rounded-xl px-2 py-2.5 text-xs font-semibold leading-tight transition " +
                      (tab === key
                        ? "bg-white text-[#065f46] shadow-2xs"
                        : "text-slate-500 hover:text-slate-700")
                    }
                  >
                    <Icon className="hidden h-4 w-4 sm:block" /> {label}
                  </button>
                ))}
              </div>

              <div
                className={
                  rataBiodata
                    ? "flex flex-1 flex-col justify-between gap-4 pt-5"
                    : "pt-5"
                }
              >
                {tab === "biodata" && (
                  <>
                    {/* 6 Kotak 2x3 Persis Layout Profil Admin */}
                    <div className="grid gap-3 sm:grid-cols-2">
                      <Kotak icon={User} label="Nama Lengkap" warna="emerald">
                        {mentor.nama || "Bpk. Ahmad Fauzi, S.T."}
                      </Kotak>

                      <Kotak icon={Briefcase} label="Jabatan" warna="sky">
                        {jabatanMentor}
                      </Kotak>

                      <Kotak
                        icon={ShieldCheck}
                        label="Hak Akses Sistem"
                        warna="emerald"
                      >
                        Mentor Industri ({namaPerusahaan})
                      </Kotak>

                      <Kotak
                        icon={Mail}
                        label="Email Login (utama)"
                        warna="slate"
                        aksi={
                          <span className="flex h-8 w-8 shrink-0 items-center justify-center">
                            <Lock className="h-4 w-4 text-slate-300" />
                          </span>
                        }
                      >
                        {mentor.email}
                      </Kotak>

                      <Kotak
                        icon={Phone}
                        label="No. WhatsApp"
                        warna="sky"
                        aksi={
                          <button
                            type="button"
                            onClick={bukaEdit}
                            aria-label="Ubah nomor WhatsApp"
                            className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-[#065f46] transition hover:bg-emerald-50"
                          >
                            <SquarePen className="h-4 w-4" />
                          </button>
                        }
                      >
                        {mentor.telepon}
                      </Kotak>

                      <Kotak
                        icon={Users}
                        label="Total Siswa Terkelola"
                        warna="amber"
                      >
                        {siswaAktif} Siswa Bimbingan
                      </Kotak>
                    </div>

                    <p className="rounded-2xl border border-slate-200/70 bg-white p-4 text-xs font-normal leading-relaxed text-slate-500">
                      Gunakan tombol ubah pada kotak No. WhatsApp untuk
                      memperbarui kontak. Nama, jabatan, dan email login utama
                      dikelola oleh admin sekolah untuk menjaga integritas data
                      sistem.
                    </p>

                    <div className="rounded-2xl border border-emerald-100 bg-[#f2f9f5] p-4">
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                          <p className="text-xs font-bold text-slate-900">
                            Ringkasan Bimbingan Lapangan (Tahun Ajaran
                            2026/2027)
                          </p>
                          <p className="mt-0.5 text-[11px] font-medium text-slate-500">
                            {siswaAktif > 0
                              ? `Membimbing ${siswaAktif} siswa aktif di ${namaPerusahaan}.`
                              : `Belum ada penempatan siswa aktif di ${namaPerusahaan}.`}
                          </p>
                        </div>
                        <Link
                          to="/mentor"
                          className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-xl border border-emerald-200 bg-white px-4 py-2 text-xs font-semibold text-[#065f46] shadow-2xs transition hover:bg-emerald-50 sm:self-center"
                        >
                          Lihat Siswa PKL <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                      </div>
                    </div>
                  </>
                )}

                {tab === "perusahaan" && (
                  <div className="space-y-4">
                    <div className="grid gap-3 sm:grid-cols-2">
                      <Kotak
                        icon={Building2}
                        label="Nama Perusahaan"
                        warna="emerald"
                      >
                        {namaPerusahaan}
                      </Kotak>
                      <Kotak
                        icon={ShieldCheck}
                        label="Status Perusahaan"
                        warna="sky"
                      >
                        <div className="mt-0.5">
                          <Badge
                            tone={
                              statusPerusahaan === "aktif" ? "emerald" : "slate"
                            }
                          >
                            {statusPerusahaan}
                          </Badge>
                        </div>
                      </Kotak>
                      <Kotak
                        icon={Users}
                        label="Jumlah Siswa Aktif"
                        warna="emerald"
                      >
                        {siswaAktif} siswa
                      </Kotak>
                      <Kotak
                        icon={MapPin}
                        label="Alamat Perusahaan"
                        warna="amber"
                      >
                        {alamatPerusahaan || "-"}
                      </Kotak>
                    </div>

                    {(namaPerusahaan || alamatPerusahaan) && (
                      <>
                        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
                          <a
                            href={
                              "https://www.google.com/maps/search/?api=1&query=" +
                              encodeURIComponent(
                                [namaPerusahaan, alamatPerusahaan]
                                  .filter(Boolean)
                                  .join(", ")
                              )
                            }
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                          >
                            <ExternalLink className="h-4 w-4" /> Buka di Google Maps
                          </a>
                          <Link
                            to="/mentor"
                            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#065f46] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#044e3a]"
                          >
                            Lihat Siswa PKL <ArrowRight className="h-3.5 w-3.5" />
                          </Link>
                        </div>

                        {alamatPerusahaan && (
                          <iframe
                            title={"Peta " + namaPerusahaan}
                            src={
                              "https://maps.google.com/maps?output=embed&q=" +
                              encodeURIComponent(
                                [namaPerusahaan, alamatPerusahaan]
                                  .filter(Boolean)
                                  .join(", ")
                              )
                            }
                            loading="lazy"
                            className="h-52 w-full rounded-2xl border border-slate-200/80"
                          />
                        )}
                      </>
                    )}

                    <div className="rounded-2xl border border-emerald-100 bg-[#f2f9f5] p-4">
                      <p className="mb-3 text-xs font-bold text-[#065f46]">
                        Siswa PKL bimbingan di perusahaan
                      </p>
                      {penempatanAktif.length === 0 ? (
                        <p className="text-xs font-medium text-slate-500">
                          Belum ada siswa PKL aktif yang ditempatkan.
                        </p>
                      ) : (
                        <div className="space-y-2">
                          {penempatanAktif.map((p, idx) => {
                            const namaSiswa =
                              p.siswa?.nama ||
                              p.namaSiswa ||
                              p.nama ||
                              `Siswa ${idx + 1}`;
                            const infoKelas =
                              p.siswa?.kelas ||
                              p.kelas ||
                              p.jurusan ||
                              "Peserta PKL";
                            const pembimbing =
                              p.guru?.nama ||
                              p.namaGuru ||
                              p.pembimbingSekolah ||
                              "";
                            return (
                              <div
                                key={p.id || namaSiswa + idx}
                                className="flex items-center justify-between gap-3 rounded-xl border border-slate-200/70 bg-white p-3 transition hover:bg-slate-50"
                              >
                                <div className="min-w-0">
                                  <p className="truncate text-xs font-bold text-slate-800">
                                    {namaSiswa}
                                  </p>
                                  <p className="mt-0.5 truncate text-[11px] font-medium text-slate-400">
                                    {infoKelas}
                                    {pembimbing ? ` • Guru: ${pembimbing}` : ""}
                                  </p>
                                </div>
                                <span className="shrink-0 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-[#065f46]">
                                  Aktif
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {tab === "keamanan" && (
                  <div className="grid items-start gap-5 md:grid-cols-[minmax(0,1fr)_270px]">
                    <form
                      onSubmit={submitPassword}
                      className="max-w-sm space-y-3.5"
                      noValidate
                    >
                      <label className="block">
                        <span className="mb-1.5 block text-xs font-semibold text-slate-700">
                          Password Lama
                        </span>
                        <PasswordInput
                          value={pw.old}
                          onChange={updatePw("old")}
                          show={showPw.old}
                          onToggle={() => setShowPw((v) => ({ ...v, old: !v.old }))}
                          hasError={!!pwErrors.old}
                          autoComplete="current-password"
                        />
                        {pwErrors.old && (
                          <p className="mt-1 text-[11px] font-medium text-rose-600">
                            {pwErrors.old}
                          </p>
                        )}
                      </label>

                      <label className="block">
                        <span className="mb-1.5 block text-xs font-semibold text-slate-700">
                          Password Baru
                        </span>
                        <PasswordInput
                          value={pw.next}
                          onChange={updatePw("next")}
                          show={showPw.next}
                          onToggle={() => setShowPw((v) => ({ ...v, next: !v.next }))}
                          hasError={!!pwErrors.next}
                          autoComplete="new-password"
                        />
                        {pw.next && (
                          <div className="mt-2">
                            <div className="grid grid-cols-4 gap-1">
                              {[1, 2, 3, 4].map((idx) => (
                                <div
                                  key={idx}
                                  className={
                                    "h-1.5 rounded-full " +
                                    (strength >= idx
                                      ? STRENGTH[strength].bar
                                      : "bg-slate-200")
                                  }
                                />
                              ))}
                            </div>
                            <p className="mt-1 text-[11px] font-medium text-slate-500">
                              Kekuatan: {STRENGTH[strength].label}
                            </p>
                          </div>
                        )}
                        {pwErrors.next && (
                          <p className="mt-1 text-[11px] font-medium text-rose-600">
                            {pwErrors.next}
                          </p>
                        )}
                      </label>

                      <label className="block">
                        <span className="mb-1.5 block text-xs font-semibold text-slate-700">
                          Konfirmasi Password Baru
                        </span>
                        <PasswordInput
                          value={pw.confirm}
                          onChange={updatePw("confirm")}
                          show={showPw.confirm}
                          onToggle={() => setShowPw((v) => ({ ...v, confirm: !v.confirm }))}
                          hasError={!!pwErrors.confirm}
                          autoComplete="new-password"
                        />
                        {pwErrors.confirm && (
                          <p className="mt-1 text-[11px] font-medium text-rose-600">
                            {pwErrors.confirm}
                          </p>
                        )}
                      </label>

                      <button
                        type="submit"
                        className="w-full cursor-pointer rounded-xl bg-[#065f46] px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-[#044e3a] sm:w-auto"
                      >
                        Simpan Password
                      </button>
                    </form>

                    <div className="space-y-3">
                      <div className="rounded-2xl border border-slate-100 bg-[#f8fafc] p-4">
                        <p className="flex items-center gap-2 text-xs font-bold text-slate-700">
                          <ShieldCheck className="h-4 w-4 text-[#065f46]" />
                          Tips password aman
                        </p>
                        <ul className="mt-2 list-disc space-y-1 pl-4 text-xs font-normal text-slate-500">
                          <li>Minimal 6 karakter</li>
                          <li>Pastikan berbeda dari password lama</li>
                          <li>Gabungkan huruf besar, kecil, dan angka</li>
                          <li>Jangan dibagikan ke siapa pun</li>
                        </ul>
                      </div>

                      <div className="rounded-2xl border border-emerald-100 bg-[#f2f9f5] p-4">
                        <p className="text-xs font-bold text-[#065f46]">
                          Status Akun Mentor
                        </p>
                        <p className="mt-1 text-[11px] font-medium leading-relaxed text-slate-600">
                          Akun aktif untuk{" "}
                          <span className="font-bold text-slate-800">
                            {namaPerusahaan}
                          </span>
                          . Perubahan email login utama dan jabatan dilakukan
                          oleh admin sekolah.
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Modal Ubah No. WhatsApp */}
      {edit && (
        <Modal title="Ubah No. WhatsApp" onClose={() => setEdit(false)}>
          <form onSubmit={simpanEdit} className="space-y-4">
            <label className="block">
              <span className="mb-1.5 block text-xs font-semibold text-slate-700">
                No. WhatsApp
              </span>
              <input
                type="tel"
                inputMode="numeric"
                value={telp}
                onChange={(e) => {
                  setTelp(formatWaOtomatis(e.target.value));
                  if (galat) setGalat("");
                }}
                onKeyDown={(e) => {
                  if (e.key === "Backspace" && telp.trim() === "+62") {
                    e.preventDefault();
                  }
                }}
                className="block w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs font-medium text-slate-900 placeholder:text-slate-400 focus:border-[#065f46] focus:outline-none"
              />
              {galat && (
                <p className="mt-1 text-xs font-medium text-rose-600" role="alert">
                  {galat}
                </p>
              )}
            </label>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEdit(false)}
                className="cursor-pointer rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
              >
                Batal
              </button>
              <button
                type="submit"
                className="cursor-pointer rounded-xl bg-[#065f46] px-3.5 py-2 text-xs font-medium text-white transition hover:bg-[#044e3a]"
              >
                Simpan
              </button>
            </div>
          </form>
        </Modal>
      )}
    </MentorLayout>
  );
}
