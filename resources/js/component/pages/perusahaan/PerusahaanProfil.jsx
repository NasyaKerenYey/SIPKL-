import { useMemo, useRef, useState } from "react";
import {
  ArrowRight,
  Briefcase,
  Building2,
  Camera,
  CheckCircle2,
  Eye,
  EyeOff,
  Hash,
  Info,
  KeyRound,
  Lock,
  Mail,
  MapPin,
  Palette,
  Pencil,
  Phone,
  ShieldCheck,
  Trash2,
  Users,
} from "lucide-react";
import footerSmkImg from "../../../assets/footersmk.png";
import PerusahaanLayout from "../../layout/PerusahaanLayout";
import {
  getPerusahaanSession,
  updatePerusahaanSession,
} from "../../../utils/perusahaanAuth";
import {
  formatNomorWa,
  getMentorsPerusahaan,
  getSiswaPerusahaan,
} from "../../../utils/perusahaanData";

const COVER_THEMES = [
  {
    name: "Hijau Utama",
    gradient: "linear-gradient(135deg, #0D3B22 0%, #1B5E3A 100%)",
  },
  {
    name: "Teal Zamrud",
    gradient: "linear-gradient(135deg, #0F4C3A 0%, #0F766E 100%)",
  },
  {
    name: "Biru Samudra",
    gradient: "linear-gradient(135deg, #0F3D5E 0%, #0369A1 100%)",
  },
  {
    name: "Hijau Hutan",
    gradient: "linear-gradient(135deg, #14532D 0%, #15803D 100%)",
  },
  {
    name: "Slate Gelap",
    gradient: "linear-gradient(135deg, #1E293B 0%, #334155 100%)",
  },
];

function getInitials(nama) {
  const parts = String(nama || "")
    .split(/\s+/)
    .filter((k) => k && !/^(PT|CV|UD|PD)\.?$/i.test(k));
  if (parts.length === 0) return "PR";
  return parts
    .slice(0, 2)
    .map((k) => k[0])
    .join("")
    .toUpperCase();
}

export default function PerusahaanProfil() {
  const initialAkun = getPerusahaanSession();
  const [akun, setAkun] = useState(initialAkun);
  const [activeTab, setActiveTab] = useState("biodata");
  const [toast, setToast] = useState("");
  const fileInputRef = useRef(null);

  const [coverIdx, setCoverIdx] = useState(() => {
    const saved = Number(initialAkun?.coverIndex);
    return Number.isFinite(saved) && saved >= 0 && saved < COVER_THEMES.length
      ? saved
      : 0;
  });

  const [editingField, setEditingField] = useState(null);
  const [draftValue, setDraftValue] = useState("");

  const [formSandi, setFormSandi] = useState({
    sandiLama: "",
    sandiBaru: "",
    konfirmasiSandi: "",
  });
  const [showSandi, setShowSandi] = useState({
    lama: false,
    baru: false,
    konfirmasi: false,
  });
  const [errorSandi, setErrorSandi] = useState("");

  const mentors = useMemo(() => getMentorsPerusahaan(), []);
  const siswaList = useMemo(() => getSiswaPerusahaan(), []);

  const mentorAktif = useMemo(
    () => mentors.filter((m) => m.status === "Aktif"),
    [mentors]
  );
  const siswaAktif = useMemo(
    () => siswaList.filter((s) => s.status === "Aktif"),
    [siswaList]
  );

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(""), 3200);
  };

  const handleGantiWarnaCover = () => {
    const nextIdx = (coverIdx + 1) % COVER_THEMES.length;
    setCoverIdx(nextIdx);
    const updated = updatePerusahaanSession({ coverIndex: nextIdx });
    setAkun(updated);
    showToast(`Warna sampul: ${COVER_THEMES[nextIdx].name}`);
  };

  const handleUploadLogo = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      showToast("Ukuran file maksimal 5 MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const updated = updatePerusahaanSession({ foto: reader.result });
      setAkun(updated);
      showToast("Foto profil berhasil diperbarui.");
    };
    reader.readAsDataURL(file);
  };

  const handleHapusLogo = () => {
    const updated = updatePerusahaanSession({ foto: null });
    setAkun(updated);
    if (fileInputRef.current) fileInputRef.current.value = "";
    showToast("Foto profil dihapus.");
  };

  const mulaiEditField = (field, currentVal) => {
    setEditingField(field);
    setDraftValue(
      field === "telepon" ? formatNomorWa(currentVal || "") : currentVal || ""
    );
  };

  const batalEditField = () => {
    setEditingField(null);
    setDraftValue("");
  };

  const simpanEditField = (field) => {
    const trimmed = draftValue.trim();
    if (!trimmed) {
      showToast("Kolom tidak boleh kosong.");
      return;
    }
    if (field === "telepon") {
      const digits = trimmed.replace(/\D/g, "");
      if (digits.length < 10) {
        showToast("Nomor WhatsApp belum lengkap.");
        return;
      }
    }
    const nextVal = field === "telepon" ? formatNomorWa(trimmed) : trimmed;
    const updated = updatePerusahaanSession({ [field]: nextVal });
    setAkun(updated);
    setEditingField(null);
    setDraftValue("");
    showToast(
      field === "telepon"
        ? "Nomor WhatsApp berhasil diperbarui."
        : "Alamat lokasi PKL berhasil diperbarui."
    );
  };

  const handleSimpanSandi = (e) => {
    e.preventDefault();
    setErrorSandi("");
    if (!formSandi.sandiLama.trim()) {
      setErrorSandi("Masukkan kata sandi saat ini terlebih dahulu.");
      return;
    }
    if (formSandi.sandiBaru.length < 8) {
      setErrorSandi("Kata sandi baru minimal terdiri dari 8 karakter.");
      return;
    }
    if (formSandi.sandiBaru !== formSandi.konfirmasiSandi) {
      setErrorSandi("Konfirmasi kata sandi baru tidak cocok.");
      return;
    }
    const updated = updatePerusahaanSession({ passwordSementara: false });
    setAkun(updated);
    setFormSandi({ sandiLama: "", sandiBaru: "", konfirmasiSandi: "" });
    showToast("Kata sandi berhasil diperbarui.");
  };

  const nibTampil = akun?.nib || "9120108472615";
  const activeCover = COVER_THEMES[coverIdx] || COVER_THEMES[0];

  const toastEl = toast ? (
    <div className="fixed bottom-5 left-1/2 z-50 flex -translate-x-1/2 items-center gap-2 rounded-full bg-[#0D3B22] px-4 py-2.5 text-xs font-bold text-white shadow-lg">
      <CheckCircle2 className="h-4 w-4 text-[#F5E000]" />
      <span>{toast}</span>
    </div>
  ) : null;

  return (
    <PerusahaanLayout
      title="Profil Perusahaan"
      subtitle="Pengaturan akun perusahaan mitra dan data penempatan PKL"
      toastEl={toastEl}
    >
      <div className="space-y-5">
        {/* HERO BANNER ATAS (Persis GuruProfil + footersmk.png) */}
        <section className="relative overflow-hidden rounded-2xl border border-gray-200/80 bg-white px-6 py-6 sm:px-7">
          <div className="relative z-10 max-w-xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#1B5E3A]/10 px-3 py-1 text-[11px] font-bold text-[#1B5E3A]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#F5E000]" />
              <span>Mitra Industri DUDI</span>
            </span>

            <h2 className="mt-2.5 text-xl font-extrabold tracking-tight text-[#111827] sm:text-2xl">
              Akun &amp; Profil Perusahaan
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-gray-500">
              Kelola identitas perusahaan, kontak WhatsApp, ringkasan penempatan PKL, dan keamanan akun.
            </p>
          </div>

          <div className="pointer-events-none absolute inset-y-0 right-0 hidden w-[58%] md:block">
            <img
              src={footerSmkImg}
              alt="SMKN 2 Pekanbaru"
              className="h-full w-full object-contain object-right-bottom"
            />
            <div className="absolute inset-y-0 left-0 w-32 bg-gradient-to-r from-white via-white/75 to-transparent" />
          </div>
        </section>

        {/* KONTEN 2 KOLOM (Identik ukuran, border, tinggi, polkadot cover, & tone warna GuruProfil) */}
        <div className="flex flex-col items-stretch gap-5 lg:flex-row">
          {/* KARTU KIRI */}
          <section className="flex w-full flex-col overflow-hidden rounded-2xl border border-gray-200/80 bg-white lg:w-[300px] lg:shrink-0">
            <div
              className="relative h-36 shrink-0 transition-all duration-300"
              style={{
                backgroundImage: `radial-gradient(rgba(255, 255, 255, 0.16) 1.2px, transparent 1.2px), ${activeCover.gradient}`,
                backgroundSize: "14px 14px, 100% 100%",
              }}
            >
              <button
                type="button"
                onClick={handleGantiWarnaCover}
                title="Ganti warna sampul"
                className="absolute right-3 top-3 flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl bg-white/95 text-gray-700 shadow-xs transition hover:scale-105 hover:bg-white"
              >
                <Palette className="h-4 w-4" />
              </button>
            </div>

            <div className="flex flex-1 flex-col justify-between px-6 pb-6">
              <div>
                <div className="-mt-11 flex flex-col items-center text-center">
                  <div className="relative">
                    <div className="flex h-20 w-20 items-center justify-center overflow-hidden rounded-full border-4 border-white bg-[#E6F2EC] text-lg font-extrabold text-[#1B5E3A] shadow-xs">
                      {akun?.foto ? (
                        <img
                          src={akun.foto}
                          alt={akun?.nama || "Perusahaan"}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        getInitials(akun?.nama)
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      title="Ubah foto profil"
                      className="absolute bottom-0 right-0 flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border-2 border-white bg-[#1B5E3A] text-white shadow-xs transition hover:bg-[#154A2E]"
                    >
                      <Camera className="h-3.5 w-3.5" />
                    </button>

                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={handleUploadLogo}
                      className="hidden"
                    />
                  </div>

                  <h3 className="mt-3 text-[15px] font-extrabold tracking-tight text-[#111827]">
                    {akun?.nama || "PT Netviro"}
                  </h3>

                  <span className="mt-1.5 inline-flex items-center gap-1.5 rounded-full bg-[#1B5E3A]/10 px-2.5 py-0.5 text-[11px] font-bold text-[#1B5E3A]">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#1B5E3A]" />
                    <span>Mitra Industri</span>
                  </span>

                  <p className="mt-1.5 text-[11px] text-gray-400">
                    NIB: {nibTampil}
                  </p>
                </div>

                <div className="mt-5 space-y-3 border-t border-gray-100 pt-4 text-xs">
                  <div className="flex items-center gap-3 text-gray-600">
                    <Briefcase className="h-4 w-4 shrink-0 text-gray-400" />
                    <span className="truncate font-medium text-gray-700">
                      {akun?.bidang || "Teknologi Informasi & RPL"}
                    </span>
                  </div>

                  <div className="flex items-center gap-3 text-gray-600">
                    <Phone className="h-4 w-4 shrink-0 text-gray-400" />
                    <span className="font-medium text-gray-700">
                      {formatNomorWa(akun?.telepon) || "+62 811-7688-9900"}
                    </span>
                  </div>

                  <div className="flex items-center gap-3 text-gray-600">
                    <Mail className="h-4 w-4 shrink-0 text-gray-400" />
                    <span className="truncate font-medium text-gray-700">
                      {akun?.email || "hrd@netviro.co.id"}
                    </span>
                  </div>
                </div>
              </div>

              <div className="mt-5 space-y-2 border-t border-gray-100 pt-4">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white py-2 text-xs font-bold text-gray-700 transition hover:bg-gray-50"
                >
                  <Camera className="h-3.5 w-3.5 text-gray-500" />
                  <span>Ubah Foto Profil</span>
                </button>

                <button
                  type="button"
                  onClick={handleHapusLogo}
                  disabled={!akun?.foto}
                  className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-gray-100 bg-gray-50/70 py-2 text-xs font-semibold text-gray-400 transition hover:text-rose-600 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Hapus Foto</span>
                </button>

                <p className="pt-1 text-center text-[10.5px] text-gray-400">
                  JPG/PNG, maksimal 5 MB (dikompres otomatis)
                </p>
              </div>
            </div>
          </section>

          {/* KARTU KANAN */}
          <section className="flex w-full min-w-0 flex-1 flex-col rounded-2xl border border-gray-200/80 bg-white p-5 sm:p-6">
            <div className="grid grid-cols-3 gap-1.5 rounded-xl border border-gray-200/70 bg-[#F6F7F5] p-1">
              <button
                type="button"
                onClick={() => {
                  setActiveTab("biodata");
                  batalEditField();
                }}
                className={`flex cursor-pointer items-center justify-center gap-2 rounded-lg py-2 text-xs font-bold transition ${
                  activeTab === "biodata"
                    ? "bg-white text-[#111827] shadow-2xs"
                    : "text-gray-500 hover:text-gray-800"
                }`}
              >
                <Building2 className="h-3.5 w-3.5 text-[#1B5E3A]" />
                <span>Biodata</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setActiveTab("bimbingan");
                  batalEditField();
                }}
                className={`flex cursor-pointer items-center justify-center gap-2 rounded-lg py-2 text-xs font-bold transition ${
                  activeTab === "bimbingan"
                    ? "bg-white text-[#111827] shadow-2xs"
                    : "text-gray-500 hover:text-gray-800"
                }`}
              >
                <Users className="h-3.5 w-3.5 text-[#1B5E3A]" />
                <span>Mentor &amp; Siswa</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setActiveTab("keamanan");
                  batalEditField();
                  setErrorSandi("");
                }}
                className={`flex cursor-pointer items-center justify-center gap-2 rounded-lg py-2 text-xs font-bold transition ${
                  activeTab === "keamanan"
                    ? "bg-white text-[#111827] shadow-2xs"
                    : "text-gray-500 hover:text-gray-800"
                }`}
              >
                <ShieldCheck className="h-3.5 w-3.5 text-[#1B5E3A]" />
                <span>Keamanan</span>
              </button>
            </div>

            {activeTab === "biodata" && (
              <div className="mt-5 flex flex-1 flex-col justify-between space-y-3.5">
                <div className="space-y-3.5">
                  <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                    <div className="flex items-center gap-3.5 rounded-xl border border-gray-200/80 bg-white px-4 py-3.5">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#1B5E3A]/10 text-[#1B5E3A]">
                        <Building2 className="h-4 w-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-[11px] font-medium text-gray-400">
                          Nama Perusahaan
                        </p>
                        <p className="truncate text-xs font-bold text-[#111827]">
                          {akun?.nama || "PT Netviro"}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3.5 rounded-xl border border-gray-200/80 bg-white px-4 py-3.5">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-600">
                        <Hash className="h-4 w-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-[11px] font-medium text-gray-400">
                          NIB / Kode Mitra
                        </p>
                        <p className="truncate text-xs font-bold text-[#111827]">
                          {nibTampil}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3.5 rounded-xl border border-gray-200/80 bg-white px-4 py-3.5">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#1B5E3A]/10 text-[#1B5E3A]">
                        <Briefcase className="h-4 w-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-[11px] font-medium text-gray-400">
                          Bidang Usaha / Industri
                        </p>
                        <p className="truncate text-xs font-bold text-[#111827]">
                          {akun?.bidang || "Teknologi Informasi & RPL"}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-3 rounded-xl border border-gray-200/80 bg-white px-4 py-3.5">
                      <div className="flex min-w-0 items-center gap-3.5">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                          <Mail className="h-4 w-4" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-[11px] font-medium text-gray-400">
                            Email (dikelola admin)
                          </p>
                          <p className="truncate text-xs font-bold text-[#111827]">
                            {akun?.email || "hrd@netviro.co.id"}
                          </p>
                        </div>
                      </div>
                      <Lock className="h-3.5 w-3.5 shrink-0 text-gray-300" />
                    </div>
                  </div>

                  {/* Baris No. WhatsApp */}
                  <div className="flex flex-col justify-between gap-3 rounded-xl border border-gray-200/80 bg-white px-4 py-3.5 sm:flex-row sm:items-center">
                    <div className="flex min-w-0 flex-1 items-center gap-3.5">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
                        <Phone className="h-4 w-4" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-[11px] font-medium text-gray-400">
                          No. WhatsApp
                        </p>
                        {editingField === "telepon" ? (
                          <input
                            type="tel"
                            autoFocus
                            value={draftValue}
                            onChange={(e) =>
                              setDraftValue(formatNomorWa(e.target.value))
                            }
                            placeholder="+62 811-xxxx-xxxx"
                            className="mt-1 w-full max-w-xs rounded-lg border border-[#1B5E3A] bg-[#F6F7F5] px-3 py-1.5 text-xs font-bold text-[#111827] focus:bg-white focus:outline-none"
                          />
                        ) : (
                          <p className="text-xs font-bold text-[#111827]">
                            {formatNomorWa(akun?.telepon) || "+62 811-7688-9900"}
                          </p>
                        )}
                      </div>
                    </div>

                    {editingField === "telepon" ? (
                      <div className="flex shrink-0 items-center gap-2">
                        <button
                          type="button"
                          onClick={() => simpanEditField("telepon")}
                          className="cursor-pointer rounded-lg bg-[#1B5E3A] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#154A2E]"
                        >
                          Simpan
                        </button>
                        <button
                          type="button"
                          onClick={batalEditField}
                          className="cursor-pointer rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-bold text-gray-600 hover:bg-gray-50"
                        >
                          Batal
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => mulaiEditField("telepon", akun?.telepon)}
                        className="inline-flex w-fit shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-bold text-gray-700 transition hover:bg-gray-50"
                      >
                        <Pencil className="h-3.5 w-3.5 text-gray-500" />
                        <span>Ubah</span>
                      </button>
                    )}
                  </div>

                  {/* Baris Alamat Lokasi PKL */}
                  <div className="flex flex-col justify-between gap-3 rounded-xl border border-gray-200/80 bg-white px-4 py-3.5 sm:flex-row sm:items-center">
                    <div className="flex min-w-0 flex-1 items-center gap-3.5">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#1B5E3A]/10 text-[#1B5E3A]">
                        <MapPin className="h-4 w-4" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-[11px] font-medium text-gray-400">
                          Alamat Lokasi PKL
                        </p>
                        {editingField === "alamat" ? (
                          <input
                            type="text"
                            autoFocus
                            value={draftValue}
                            onChange={(e) => setDraftValue(e.target.value)}
                            placeholder="Masukkan alamat lokasi PKL"
                            className="mt-1 w-full rounded-lg border border-[#1B5E3A] bg-[#F6F7F5] px-3 py-1.5 text-xs font-bold text-[#111827] focus:bg-white focus:outline-none"
                          />
                        ) : (
                          <p className="text-xs font-bold text-[#111827]">
                            {akun?.alamat || "Jl. HR. Soebrantas No. 88, Pekanbaru"}
                          </p>
                        )}
                      </div>
                    </div>

                    {editingField === "alamat" ? (
                      <div className="flex shrink-0 items-center gap-2">
                        <button
                          type="button"
                          onClick={() => simpanEditField("alamat")}
                          className="cursor-pointer rounded-lg bg-[#1B5E3A] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#154A2E]"
                        >
                          Simpan
                        </button>
                        <button
                          type="button"
                          onClick={batalEditField}
                          className="cursor-pointer rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-bold text-gray-600 hover:bg-gray-50"
                        >
                          Batal
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => mulaiEditField("alamat", akun?.alamat)}
                        className="inline-flex w-fit shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-bold text-gray-700 transition hover:bg-gray-50"
                      >
                        <Pencil className="h-3.5 w-3.5 text-gray-500" />
                        <span>Ubah</span>
                      </button>
                    )}
                  </div>

                  {/* Bilah Info Kuning */}
                  <div className="flex items-start gap-2.5 rounded-xl border border-amber-200/80 bg-amber-50/70 px-4 py-3 text-xs text-amber-900">
                    <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                    <p className="leading-relaxed">
                      Hanya <span className="font-bold">nomor WhatsApp, alamat lokasi PKL, dan foto profil</span> yang dapat diubah mandiri. Nama perusahaan, NIB, bidang industri, serta email dikelola oleh Admin Sekolah.
                    </p>
                  </div>
                </div>

                {/* Ringkasan Penempatan Aktif */}
                <div className="flex flex-col justify-between gap-3 rounded-xl border border-gray-200/80 bg-white px-4 py-3.5 sm:flex-row sm:items-center">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-extrabold text-[#111827]">
                        Ringkasan Penempatan Aktif
                      </span>
                      <span className="rounded-full bg-[#1B5E3A]/10 px-2.5 py-0.5 text-[11px] font-bold text-[#1B5E3A]">
                        {siswaAktif.length} Siswa Aktif
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] text-gray-500">
                      Mentor aktif:{" "}
                      {mentorAktif.length > 0
                        ? mentorAktif.map((m) => m.nama).join(", ")
                        : "Belum ada akun mentor"}
                    </p>
                  </div>

                  <a
                    href="/perusahaan/mentor"
                    className="inline-flex w-fit shrink-0 items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3.5 py-2 text-xs font-bold text-[#111827] transition hover:bg-gray-50"
                  >
                    <span>Lihat Akun Mentor</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </a>
                </div>
              </div>
            )}

            {activeTab === "bimbingan" && (
              <div className="mt-5 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-xs font-extrabold text-[#111827]">
                      Daftar Mentor &amp; Kuota Siswa ({mentorAktif.length} Aktif)
                    </h3>
                    <p className="text-[11px] text-gray-500">
                      Pembagian siswa PKL pada setiap akun mentor perusahaan
                    </p>
                  </div>
                  <a
                    href="/perusahaan/siswa"
                    className="inline-flex items-center gap-1 text-xs font-bold text-[#1B5E3A] hover:underline"
                  >
                    <span>Data Siswa PKL</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </a>
                </div>

                <div className="divide-y divide-gray-100 rounded-xl border border-gray-200/80">
                  {mentors.map((m) => {
                    const kuota = Number(m.kuotaIdeal || 5);
                    const pct = Math.min(100, Math.round((m.siswaCount / kuota) * 100));
                    return (
                      <div
                        key={m.id}
                        className="flex flex-col justify-between gap-3 px-4 py-3.5 sm:flex-row sm:items-center"
                      >
                        <div className="flex items-center gap-3">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#1B5E3A]/10 text-xs font-bold text-[#1B5E3A]">
                            {getInitials(m.nama)}
                          </div>
                          <div>
                            <p className="text-xs font-bold text-[#111827]">{m.nama}</p>
                            <p className="text-[11px] text-gray-500">
                              {m.jabatan} · {m.email}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-4">
                          <div className="w-28">
                            <div className="flex justify-between text-[11px] font-bold text-[#111827]">
                              <span>Bimbingan</span>
                              <span>
                                {m.siswaCount}/{kuota}
                              </span>
                            </div>
                            <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-gray-100">
                              <div
                                className="h-full rounded-full bg-[#1B5E3A]"
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                          </div>

                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                              m.status === "Aktif"
                                ? "bg-[#1B5E3A]/10 text-[#1B5E3A]"
                                : "bg-gray-100 text-gray-500"
                            }`}
                          >
                            {m.status}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {activeTab === "keamanan" && (
              <form onSubmit={handleSimpanSandi} className="mt-5 max-w-md space-y-4">
                <div className="flex items-start gap-3 rounded-xl border border-gray-200/80 bg-[#F9FAF9] p-3.5 text-xs text-gray-600">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#1B5E3A]" />
                  <p className="leading-relaxed">
                    Gunakan kombinasi huruf dan angka minimal 8 karakter untuk menjaga keamanan akun perusahaan.
                  </p>
                </div>

                {errorSandi && (
                  <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700">
                    {errorSandi}
                  </div>
                )}

                <div>
                  <label className="block text-xs font-bold text-gray-700">
                    Kata Sandi Saat Ini <span className="text-rose-600">*</span>
                  </label>
                  <div className="relative mt-1.5">
                    <input
                      type={showSandi.lama ? "text" : "password"}
                      required
                      value={formSandi.sandiLama}
                      onChange={(e) =>
                        setFormSandi({ ...formSandi, sandiLama: e.target.value })
                      }
                      placeholder="Masukkan kata sandi saat ini"
                      className="w-full rounded-xl border border-gray-200 bg-[#F6F7F5] py-2.5 pl-3.5 pr-10 text-xs text-gray-900 focus:border-[#1B5E3A] focus:bg-white focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setShowSandi({ ...showSandi, lama: !showSandi.lama })
                      }
                      className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer text-gray-400 hover:text-gray-700"
                    >
                      {showSandi.lama ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700">
                    Kata Sandi Baru <span className="text-rose-600">*</span>
                  </label>
                  <div className="relative mt-1.5">
                    <input
                      type={showSandi.baru ? "text" : "password"}
                      required
                      value={formSandi.sandiBaru}
                      onChange={(e) =>
                        setFormSandi({ ...formSandi, sandiBaru: e.target.value })
                      }
                      placeholder="Minimal 8 karakter"
                      className="w-full rounded-xl border border-gray-200 bg-[#F6F7F5] py-2.5 pl-3.5 pr-10 text-xs text-gray-900 focus:border-[#1B5E3A] focus:bg-white focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setShowSandi({ ...showSandi, baru: !showSandi.baru })
                      }
                      className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer text-gray-400 hover:text-gray-700"
                    >
                      {showSandi.baru ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700">
                    Konfirmasi Kata Sandi Baru <span className="text-rose-600">*</span>
                  </label>
                  <div className="relative mt-1.5">
                    <input
                      type={showSandi.konfirmasi ? "text" : "password"}
                      required
                      value={formSandi.konfirmasiSandi}
                      onChange={(e) =>
                        setFormSandi({ ...formSandi, konfirmasiSandi: e.target.value })
                      }
                      placeholder="Ulangi kata sandi baru"
                      className="w-full rounded-xl border border-gray-200 bg-[#F6F7F5] py-2.5 pl-3.5 pr-10 text-xs text-gray-900 focus:border-[#1B5E3A] focus:bg-white focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setShowSandi({ ...showSandi, konfirmasi: !showSandi.konfirmasi })
                      }
                      className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer text-gray-400 hover:text-gray-700"
                    >
                      {showSandi.konfirmasi ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <div className="pt-1">
                  <button
                    type="submit"
                    className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#1B5E3A] px-5 py-2.5 text-xs font-bold text-white transition hover:bg-[#154A2E]"
                  >
                    <KeyRound className="h-3.5 w-3.5" />
                    <span>Perbarui Kata Sandi</span>
                  </button>
                </div>
              </form>
            )}
          </section>
        </div>
      </div>
    </PerusahaanLayout>
  );
}
