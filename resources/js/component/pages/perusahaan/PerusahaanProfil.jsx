import { useEffect, useMemo, useReducer, useRef, useState } from "react";
import { Link } from "../../../utils/router";
import {
  ArrowRight,
  Briefcase,
  Building2,
  Camera,
  ExternalLink,
  Eye,
  EyeOff,
  KeyRound,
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
import PerusahaanLayout from "../../layout/PerusahaanLayout";
import { Button, Card, Field, StatusBadge, inputCls } from "../../guru/ui";
import { Modal } from "../../mentor/ui";
import useToast from "../../../hooks/useToast";
import { api } from "../../../utils/api";
import { getToken, setSession } from "../../../utils/auth";
import {
  getPerusahaanSession,
  updatePerusahaanSession,
} from "../../../utils/perusahaanAuth";
import {
  listPenempatan,
  ubahPasswordPerusahaan,
  updatePerusahaanKontak,
  usePerusahaanLiveSync,
} from "../../../utils/perusahaanData";
import {
  fileToCompressedDataUrl,
} from "../../../utils/attendance";
const SAMPUL_SMK = new URL("../../../assets/footersmk.png", import.meta.url).href;

const TEMA = [
  { nama: "Hijau Sekolah", a: "#065f46", b: "#047857" },
  { nama: "Zamrud", a: "#047857", b: "#10b981" },
  { nama: "Toska", a: "#0f766e", b: "#0d9488" },
  { nama: "Biru Laut", a: "#1d4ed8", b: "#0284c7" },
  { nama: "Nila", a: "#4338ca", b: "#3b82f6" },
  { nama: "Arang", a: "#1e293b", b: "#475569" },
];

const IKON = {
  emerald: "bg-[#0D3B22]/10 text-[#1B5E3A]",
  sky: "bg-sky-50 text-sky-600",
  amber: "bg-amber-50 text-amber-600",
  slate: "bg-gray-100 text-gray-500",
};

const TABS = [
  ["biodata", "Biodata PIC", User],
  ["perusahaan", "Perusahaan", Building2],
  ["keamanan", "Keamanan", KeyRound],
];

const STRENGTH = [
  null,
  { label: "Lemah", bar: "bg-rose-500" },
  { label: "Sedang", bar: "bg-amber-500" },
  { label: "Kuat", bar: "bg-[#0D3B22]/100" },
  { label: "Sangat kuat", bar: "bg-[#0D3B22]" },
];

const inisial = (nama) =>
  String(nama || "")
    .split(" ")
    .filter((k) => k && !/\.$|^(Ibu|Bpk|PT|CV)$/.test(k))
    .slice(0, 2)
    .map((k) => k[0])
    .join("")
    .toUpperCase() || "PR";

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

const kunciTema = (id) => "perusahaan_profil_tema_v1_" + id;
const bacaTema = (id) => {
  try {
    return JSON.parse(localStorage.getItem(kunciTema(id))) || TEMA[0];
  } catch {
    return TEMA[0];
  }
};

function Kotak({ icon: Icon, label, warna = "emerald", aksi, children }) {
  return (
    <div className="flex min-w-0 items-center gap-3 rounded-2xl bg-[#F6F7F5] p-3.5">
      <span
        className={
          "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl " +
          IKON[warna]
        }
      >
        <Icon className="h-5 w-5" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[11px] font-medium text-gray-400">{label}</p>
        <div className="mt-0.5 break-words text-xs font-semibold text-[#111827]">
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
        className={`${inputCls} pr-10 ${
          hasError
            ? "border-rose-400 focus:border-rose-500 focus:ring-rose-200"
            : ""
        }`}
      />
      <button
        type="button"
        onClick={onToggle}
        aria-label={show ? "Sembunyikan password" : "Tampilkan password"}
        className="absolute inset-y-0 right-0 cursor-pointer px-3 text-gray-400 hover:text-gray-700"
      >
        {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
      </button>
    </div>
  );
}

export default function PerusahaanProfil() {
  const [, refresh] = useReducer((x) => x + 1, 0);
  const akun = getPerusahaanSession() || {};
  usePerusahaanLiveSync(akun.id);
  const { toastEl, showToast } = useToast();

  const [tema, setTema] = useState(() => bacaTema(akun.id));
  const [palet, setPalet] = useState(false);
  const [tab, setTab] = useState("biodata");
  const [edit, setEdit] = useState(false);
  const [telp, setTelp] = useState("");
  const [fotoOverride, setFotoOverride] = useState(null);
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
      localStorage.setItem(kunciTema(akun.id), JSON.stringify(t));
    } catch {
      /* abaikan */
    }
  };

  const pilihFoto = async (file) => {
    if (!file) return;
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) {
      return showToast("Format foto harus JPG atau PNG.", "error");
    }
    if (file.size > 5 * 1024 * 1024) {
      return showToast("Ukuran foto maksimal 5 MB.", "error");
    }

    const simpanFotoLokal = (dataUrl) => {
      setFotoOverride(dataUrl);
      try {
        localStorage.setItem("perusahaan_foto_v1_" + (akun.id || "default"), dataUrl);
      } catch {}
      updatePerusahaanSession({ foto: dataUrl });
      refresh();
      showToast("Foto profil berhasil diperbarui.");
    };

    const token = getToken();
    if (token && !token.endsWith(".dev")) {
      const fd = new FormData();
      fd.append("avatar", file);
      const res = await api("/api/v1/profile/avatar", {
        method: "POST",
        body: fd,
      });
      if (res?.ok && res.data?.data) {
        setSession(token, res.data.data);
        const urlBaru =
          res.data.avatar_url ||
          res.data.data?.avatar_url ||
          res.data.data?.foto ||
          "";
        if (urlBaru) {
          setFotoOverride(urlBaru);
          updatePerusahaanSession({ foto: urlBaru });
          refresh();
          return showToast("Foto profil berhasil diperbarui.");
        }
      }
    }

    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const s = Math.min(1, 480 / Math.max(img.width, img.height));
        const c = document.createElement("canvas");
        c.width = Math.round(img.width * s);
        c.height = Math.round(img.height * s);
        c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
        simpanFotoLokal(c.toDataURL("image/jpeg", 0.82));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  };

  const hapusFoto = async () => {
    const token = getToken();
    if (token && !token.endsWith(".dev")) {
      const apiRes = await api("/api/v1/profile/avatar", { method: "DELETE" });
      if (!apiRes?.ok || !apiRes.data?.data) {
        return showToast(
          apiRes?.data?.message || "Gagal menghapus foto profil.",
          "error"
        );
      }
      setSession(token, apiRes.data.data);
    }
    setFotoOverride(null);
    try {
      localStorage.removeItem("perusahaan_foto_v1_" + (akun.id || "default"));
    } catch {}
    updatePerusahaanSession({ foto: null });
    refresh();
    showToast("Foto profil dihapus.");
  };

  const bukaEdit = () => {
    setTelp(akun?.telepon ? formatWaOtomatis(akun.telepon) : "+62 ");
    setGalat("");
    setEdit(true);
  };

  const simpanEdit = async (e) => {
    e.preventDefault();
    const formatted = formatWaOtomatis(telp).trim();
    const localDigits = formatted.replace(/\D/g, "").replace(/^62/, "");
    if (localDigits.length < 8 || localDigits.length > 13) {
      return setGalat(
        "Masukkan nomor WhatsApp yang valid (8-13 digit setelah +62)."
      );
    }
    const res = await updatePerusahaanKontak(formatted);
    if (!res.ok) {
      return showToast(res.message || "Gagal memperbarui nomor WhatsApp.", "error");
    }
    setEdit(false);
    setGalat("");
    refresh();
    showToast("Nomor WhatsApp diperbarui.");
  };

  const [pw, setPw] = useState({ old: "", next: "", confirm: "" });
  const [pwErrors, setPwErrors] = useState({});
  const [showPw, setShowPw] = useState({
    old: false,
    next: false,
    confirm: false,
  });
  const strength = getStrength(pw.next);

  const updatePw = (field) => (e) => {
    setPw((p) => ({ ...p, [field]: e.target.value }));
    setPwErrors((er) => ({ ...er, [field]: undefined }));
  };

  const submitPassword = async (e) => {
    e.preventDefault();
    const er = {};
    if (!pw.old) er.old = "Kata sandi lama wajib diisi.";
    if (pw.next.length < 8) er.next = "Minimal 8 karakter.";
    else if (pw.next === pw.old)
      er.next = "Kata sandi baru tidak boleh sama dengan kata sandi lama.";
    if (pw.confirm !== pw.next) er.confirm = "Konfirmasi kata sandi tidak cocok.";
    setPwErrors(er);
    if (Object.keys(er).some((k) => er[k])) return;

    const res = await ubahPasswordPerusahaan(pw.old, pw.next);
    if (!res.ok) {
      if (res.reason === "wrong_old") {
        setPwErrors({ old: res.message || "Kata sandi lama tidak sesuai." });
        return showToast(res.message || "Kata sandi lama tidak sesuai.", "error");
      }
      if (res.reason === "short") {
        setPwErrors({ next: res.message || "Minimal 8 karakter." });
        return showToast(
          res.message || "Kata sandi baru minimal 8 karakter.",
          "error"
        );
      }
      if (res.reason === "same") {
        setPwErrors({
          next:
            res.message ||
            "Kata sandi baru tidak boleh sama dengan kata sandi lama.",
        });
        return showToast(
          res.message || "Kata sandi baru tidak boleh sama dengan kata sandi lama.",
          "error"
        );
      }
      return showToast(res.message || "Gagal mengubah password.", "error");
    }

    setPw({ old: "", next: "", confirm: "" });
    setShowPw({ old: false, next: false, confirm: false });
    showToast("Kata sandi berhasil diubah.");
  };

  const penempatanAktif = useMemo(
    () => listPenempatan().filter((p) => !p.terkunci),
    [listPenempatan().length]
  );
  const siswaAktif = penempatanAktif.length;
  const namaPerusahaan = akun?.nama || "Perusahaan Mitra";
  const alamatPerusahaan = akun?.alamat || "";
  const namaPic = akun?.pic_nama || akun?.nama || "Pembimbing Industri";
  const jabatanPic = akun?.pic_jabatan || "Pembimbing Industri";
  const telpTampil = String(akun?.telepon || "")
    .replace(/\D/g, "")
    .replace(/^(62|0)/, "")
    ? formatWaOtomatis(akun.telepon).trim()
    : "";
  const rataBiodata = tab === "biodata";

  return (
    <PerusahaanLayout
      title="Profil Perusahaan"
      subtitle="Pengaturan akun perusahaan mitra, pembimbing lapangan, dan keamanan akun"
      toastEl={toastEl}
      hideProfile
      hideSearch
    >
      <div className="space-y-4 sm:space-y-5 sm:space-y-6">
        {/* Banner Atas Ilustrasi Sekolah */}
        <div className="relative min-h-[120px] overflow-hidden rounded-2xl border border-gray-200/80 bg-gradient-to-r from-white via-bg-[#0D3B22]/10/50 to-border-[#0D3B22]/15/60 shadow-2xs sm:min-h-[126px] sm:rounded-3xl">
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
          <div className="pointer-events-none absolute inset-y-0 left-0 w-[64%] bg-gradient-to-r from-white via-white/95 to-transparent sm:w-3/5 sm:from-white sm:via-bg-[#0D3B22]/10/40" />

          <div className="relative px-4 py-4 sm:px-7 sm:py-6">
            <div className="min-w-0 max-w-[58%] sm:max-w-xl">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-bg-[#F5E000]/25 px-2.5 py-1 text-[10px] font-semibold text-[#0D3B22] sm:gap-2 sm:px-3 sm:text-[11px]">
                <Building2 className="h-3 w-3 shrink-0 sm:h-3.5 sm:w-3.5" />
                <span className="truncate">
                  Perusahaan Mitra &middot; {namaPerusahaan}
                </span>
              </div>
              <h1 className="mt-2 text-lg font-extrabold tracking-tight text-[#111827] sm:mt-2.5 sm:text-2xl">
                Akun &amp; Profil Perusahaan
              </h1>
              <p className="mt-1 text-[11px] font-medium leading-snug text-gray-600 sm:text-sm">
                Kelola identitas pembimbing industri, kontak perusahaan, ringkasan
                siswa PKL, dan keamanan akun.
              </p>
            </div>
          </div>
        </div>

        {/* Grid Utama */}
        <div
          style={tinggiKiri ? { "--tinggi-kiri": tinggiKiri + "px" } : undefined}
          className="grid gap-4 sm:gap-6 lg:grid-cols-[320px_minmax(0,1fr)] lg:items-stretch"
        >
          {/* Kartu Kiri */}
          <div ref={kiriRef} className="flex flex-col">
            <div className="relative flex flex-1 flex-col rounded-2xl border border-gray-200/80 bg-white shadow-2xs sm:rounded-3xl">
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
                className="absolute right-3 top-3 z-20 flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg bg-white/90 text-gray-700 transition hover:bg-white"
              >
                <Palette className="h-4 w-4" />
              </button>

              {palet && (
                <div className="absolute right-3 top-14 z-30 w-60 rounded-2xl border border-gray-200 bg-white p-3">
                  <p className="mb-2 text-[11px] font-semibold text-gray-500">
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
                            "h-8 w-8 cursor-pointer rounded-full transition " +
                            (dipakai
                              ? "ring-2 ring-[#111827] ring-offset-2"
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
                      className="relative h-8 w-8 cursor-pointer overflow-hidden rounded-full border border-dashed border-gray-300 bg-[#F6F7F5] text-center text-xs leading-8 text-gray-500"
                    >
                      +
                      <input
                        type="color"
                        value={
                          /^#[0-9a-f]{6}$/i.test(tema.a) ? tema.a : "#047857"
                        }
                        onChange={(e) =>
                          simpanTema({
                            a: e.target.value,
                            b: e.target.value,
                          })
                        }
                        className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                      />
                    </label>
                  </div>
                  <button
                    type="button"
                    onClick={() => setPalet(false)}
                    className="mt-3 w-full cursor-pointer rounded-lg bg-gray-100 py-1.5 text-xs font-semibold text-gray-600 hover:bg-gray-200"
                  >
                    Selesai
                  </button>
                </div>
              )}

              <div className="flex flex-1 flex-col justify-between px-4 pb-5 text-center sm:px-6 sm:pb-6">
                <div>
                  <div className="relative z-10 -mt-14 flex justify-center">
                    <div className="relative">
                      <div className="flex h-28 w-28 items-center justify-center overflow-hidden rounded-full bg-[#EAF3EE] text-3xl font-extrabold text-[#0D3B22] ring-4 ring-white shadow-sm">
                        {(fotoOverride || akun.foto) ? (
                          <img
                            src={fotoOverride || akun.foto}
                            alt={namaPic}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          inisial(namaPic)
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => fileRef.current && fileRef.current.click()}
                        aria-label="Ubah foto profil"
                        className="absolute bottom-1 right-1 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-[#1B5E3A] text-white ring-2 ring-white transition hover:bg-[#0D3B22]"
                      >
                        <Camera className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  <h2 className="mt-3 break-words text-base font-bold text-[#111827]">
                    {namaPic}
                  </h2>
                  <p className="mt-2 inline-block self-center rounded-full bg-[#0D3B22]/10 px-3.5 py-1 text-xs font-semibold text-[#1B5E3A]">
                    {jabatanPic}
                  </p>
                  <p className="mt-2 text-xs font-medium text-gray-500">
                    Tahun Ajaran 2026/2027
                  </p>

                  <ul className="mt-4 space-y-2 border-t border-gray-100 pt-4 text-left">
                    {[
                      [Building2, namaPerusahaan],
                      [Phone, telpTampil],
                      [Mail, akun.email],
                    ].map(([Icon, nilai], i) => (
                      <li
                        key={i}
                        className="flex items-start gap-2.5 text-xs font-medium text-gray-600"
                      >
                        <Icon className="mt-0.5 h-4 w-4 shrink-0 text-[#1B5E3A]" />
                        <span className="min-w-0 break-words">
                          {nilai || "-"}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="space-y-2 pt-4">
                  <Button
                    variant="secondary"
                    className="w-full"
                    onClick={() => fileRef.current && fileRef.current.click()}
                  >
                    <Camera className="h-4 w-4" /> Ubah Foto Profil
                  </Button>
                  <Button
                    variant="secondary"
                    className="w-full text-rose-600 hover:bg-rose-50"
                    disabled={!(fotoOverride || akun.foto)}
                    onClick={hapusFoto}
                  >
                    <Trash2 className="h-4 w-4" /> Hapus Foto
                  </Button>
                  <p className="pt-1 text-[11px] font-medium text-gray-400">
                    JPG/PNG, maksimal 5 MB (dikompres otomatis)
                  </p>
                </div>

                <input
                  ref={fileRef}
                  type="file"
                  accept="image/jpeg,image/png"
                  onChange={(e) => {
                  pilihFoto(e.target.files?.[0]);
                  e.target.value = "";
                }}
                  className="hidden"
                />
              </div>
            </div>
          </div>

          {/* Kartu Tab Kanan */}
          <div className="flex flex-col">
            <Card
              style={
                rataBiodata && tinggiKiri
                  ? { minHeight: "var(--tinggi-kiri)" }
                  : undefined
              }
              className="flex flex-1 flex-col overflow-hidden"
            >
              <div className="grid grid-cols-3 border-b border-gray-100 bg-[#F6F7F5]/70 p-1.5">
                {TABS.map(([id, label, Icon]) => {
                  const aktifTab = tab === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setTab(id)}
                      className={
                        "flex cursor-pointer items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-xs font-semibold transition " +
                        (aktifTab
                          ? "bg-white text-[#0D3B22] shadow-2xs"
                          : "text-gray-500 hover:text-[#111827]")
                      }
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      <span className="truncate">{label}</span>
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-1 flex-col justify-between space-y-5 p-4 sm:p-6">
                {tab === "biodata" && (
                  <>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <Kotak
                        icon={User}
                        label="Nama Pembimbing / PIC"
                        warna="emerald"
                      >
                        {namaPic}
                      </Kotak>
                      <Kotak icon={Briefcase} label="Jabatan" warna="sky">
                        {jabatanPic}
                      </Kotak>
                      <Kotak
                        icon={ShieldCheck}
                        label="Hak Akses Sistem"
                        warna="emerald"
                      >
                        Akun Perusahaan ({namaPerusahaan})
                      </Kotak>
                      <Kotak
                        icon={Mail}
                        label="Email (dikelola admin)"
                        warna="slate"
                        aksi={
                          <span className="flex h-8 w-8 shrink-0 items-center justify-center">
                            <Lock className="h-4 w-4 text-gray-300" />
                          </span>
                        }
                      >
                        {akun.email}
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
                            className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-[#1B5E3A] transition hover:bg-[#0D3B22]/10"
                          >
                            <SquarePen className="h-4 w-4" />
                          </button>
                        }
                      >
                        {telpTampil}
                      </Kotak>
                      <Kotak
                        icon={Users}
                        label="Total Siswa PKL"
                        warna="amber"
                      >
                        {siswaAktif} Siswa Aktif
                      </Kotak>
                    </div>

                    <p className="rounded-2xl border border-gray-100 p-4 text-xs font-medium leading-relaxed text-gray-500">
                      Hanya nomor WhatsApp yang dapat Anda ubah sendiri. Nama
                      perusahaan, PIC, dan email login utama dikelola admin
                      sekolah; hubungi admin jika ada yang perlu dikoreksi.
                    </p>

                    <div className="rounded-2xl bg-gradient-to-br from-bg-[#F6F7F5] via-slate-50 to-teal-50/70 p-4 ring-1 ring-border-[#0D3B22]/15">
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                          <p className="text-xs font-bold text-[#111827]">
                            Ringkasan Bimbingan Aktif (Tahun Ajaran 2026/2027)
                          </p>
                          <p className="mt-0.5 text-[11px] font-medium text-gray-500">
                            Membimbing {siswaAktif} siswa aktif di{" "}
                            {namaPerusahaan}.
                          </p>
                        </div>
                        <Link
                          to="/perusahaan/siswa"
                          className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 self-start rounded-xl bg-white px-3.5 py-2 text-xs font-semibold text-[#1B5E3A] shadow-2xs ring-1 ring-[#0D3B22]/20 transition hover:bg-[#0D3B22]/10 sm:self-center"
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
                          <StatusBadge status="Aktif" />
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
                            className="inline-flex items-center justify-center gap-2 rounded-2xl border border-gray-200 bg-white px-4 py-2 text-xs font-semibold text-gray-700 transition hover:bg-[#F6F7F5]"
                          >
                            <ExternalLink className="h-4 w-4" /> Buka di Google
                            Maps
                          </a>
                          <Link
                            to="/perusahaan/siswa"
                            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#0D3B22] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#0D3B22]"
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
                            className="h-56 w-full rounded-2xl border border-gray-100"
                          />
                        )}
                      </>
                    )}

                    <div className="rounded-2xl bg-[#0D3B22]/10 p-4">
                      <p className="mb-3 text-xs font-bold text-[#0D3B22]">
                        Siswa PKL aktif di perusahaan
                      </p>
                      {penempatanAktif.length === 0 ? (
                        <p className="text-xs font-medium text-gray-500">
                          Belum ada siswa PKL aktif yang ditempatkan.
                        </p>
                      ) : (
                        <div className="space-y-2">
                          {penempatanAktif.map((p, idx) => (
                            <div
                              key={p.id || idx}
                              className="flex items-center justify-between gap-3 rounded-xl bg-white p-3 transition hover:bg-[#F6F7F5]"
                            >
                              <div className="min-w-0">
                                <p className="truncate text-xs font-bold text-[#111827]">
                                  {p.siswa?.nama || `Siswa ${idx + 1}`}
                                </p>
                                <p className="mt-0.5 truncate text-[11px] font-medium text-gray-400">
                                  {p.siswa?.kelas || "Peserta PKL"}
                                  {p.guruNama ? ` • Guru: ${p.guruNama}` : ""}
                                </p>
                              </div>
                              <span className="shrink-0 rounded-full bg-[#0D3B22]/10 px-2.5 py-1 text-[11px] font-semibold text-[#1B5E3A]">
                                Aktif
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {tab === "keamanan" && (
                  <div className="grid items-start gap-5 md:grid-cols-[minmax(0,1fr)_260px]">
                    <form
                      onSubmit={submitPassword}
                      className="max-w-sm space-y-3.5"
                      noValidate
                    >
                      <Field label="Kata Sandi Lama" error={pwErrors.old}>
                        <PasswordInput
                          value={pw.old}
                          onChange={updatePw("old")}
                          show={showPw.old}
                          onToggle={() =>
                            setShowPw((v) => ({ ...v, old: !v.old }))
                          }
                          hasError={!!pwErrors.old}
                          autoComplete="current-password"
                        />
                      </Field>

                      <Field label="Kata Sandi Baru" error={pwErrors.next}>
                        <PasswordInput
                          value={pw.next}
                          onChange={updatePw("next")}
                          show={showPw.next}
                          onToggle={() =>
                            setShowPw((v) => ({ ...v, next: !v.next }))
                          }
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
                                      : "bg-gray-200")
                                  }
                                />
                              ))}
                            </div>
                            <p className="mt-1 text-[11px] font-medium text-gray-500">
                              Kekuatan: {STRENGTH[strength].label}
                            </p>
                          </div>
                        )}
                      </Field>

                      <Field
                        label="Konfirmasi Kata Sandi Baru"
                        error={pwErrors.confirm}
                      >
                        <PasswordInput
                          value={pw.confirm}
                          onChange={updatePw("confirm")}
                          show={showPw.confirm}
                          onToggle={() =>
                            setShowPw((v) => ({ ...v, confirm: !v.confirm }))
                          }
                          hasError={!!pwErrors.confirm}
                          autoComplete="new-password"
                        />
                      </Field>

                      <Button type="submit" className="w-full sm:w-auto">
                        Simpan Password
                      </Button>
                    </form>

                    <div className="space-y-3">
                      <div className="rounded-2xl bg-[#F6F7F5] p-4">
                        <p className="flex items-center gap-2 text-xs font-bold text-gray-700">
                          <ShieldCheck className="h-4 w-4 text-[#1B5E3A]" />
                          Tips kata sandi aman
                        </p>
                        <ul className="mt-2 list-disc space-y-1 pl-4 text-xs font-medium text-gray-500">
                          <li>Minimal 8 karakter</li>
                          <li>Gabungkan huruf dan angka</li>
                          <li>Jangan pakai tanggal lahir</li>
                          <li>Jangan dibagikan ke siapa pun</li>
                        </ul>
                      </div>

                      <div className="rounded-2xl bg-bg-[#F6F7F5] p-4 ring-1 ring-border-[#0D3B22]/15">
                        <p className="text-xs font-bold text-[#0D3B22]">
                          Status Akun Perusahaan
                        </p>
                        <p className="mt-1 text-[11px] font-medium leading-relaxed text-gray-600">
                          Akun aktif untuk{" "}
                          <span className="font-bold text-[#111827]">
                            {namaPerusahaan}
                          </span>
                          . Perubahan email login utama dan nama perusahaan
                          dilakukan oleh administrator sekolah.
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </Card>
          </div>
        </div>
      </div>

      {/* Modal Edit WhatsApp */}
      {edit && (
        <Modal
          title="Ubah Nomor WhatsApp"
          onClose={() => {
            setEdit(false);
            setGalat("");
          }}
        >
          <form onSubmit={simpanEdit} className="space-y-4">
            <Field label="Nomor WhatsApp" error={galat}>
              <input
                type="text"
                value={telp}
                onChange={(e) => {
                  setTelp(formatWaOtomatis(e.target.value));
                  setGalat("");
                }}
                placeholder="+62 812-3456-7890"
                className={inputCls}
              />
            </Field>
            <div className="flex gap-2.5">
              <Button
                type="button"
                variant="secondary"
                className="flex-1"
                onClick={() => {
                  setEdit(false);
                  setGalat("");
                }}
              >
                Batal
              </Button>
              <Button type="submit" className="flex-1">
                Simpan
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </PerusahaanLayout>
  );
}
