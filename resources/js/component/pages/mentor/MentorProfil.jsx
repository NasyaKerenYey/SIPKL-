import { useReducer, useRef, useState } from "react";
import {
  Briefcase,
  Building2,
  Camera,
  Check,
  Eye,
  EyeOff,
  Mail,
  MapPin,
  Pencil,
  Phone,
  ShieldCheck,
  User,
  Users,
} from "lucide-react";
import MentorLayout from "../../layout/MentorLayout";
import { Badge } from "../../mentor/ui";
import useToast from "../../../hooks/useToast";
import { fileToCompressedDataUrl } from "../../../utils/attendance";
import { getCurrentMentor } from "../../../utils/mentorAuth";
import {
  listPenempatan,
  ubahPasswordMentor,
  updateMentorFoto,
  updateMentorKontak,
} from "../../../utils/mentorData";

const MAX_AVATAR_MB = 5;

const TABS = [
  { id: "biodata", label: "Biodata" },
  { id: "perusahaan", label: "Perusahaan" },
  { id: "keamanan", label: "Keamanan Akun" },
];

const STRENGTH = [
  { label: "Terlalu lemah", bar: "bg-slate-300" },
  { label: "Lemah", bar: "bg-rose-500" },
  { label: "Cukup", bar: "bg-amber-500" },
  { label: "Kuat", bar: "bg-emerald-500" },
  { label: "Sangat kuat", bar: "bg-emerald-600" },
];

const isValidWhatsapp = (v) =>
  /^(\+62|62|0)8\d{7,11}$/.test(String(v).replace(/[\s-]/g, ""));

const getStrength = (p) => {
  let s = 0;
  if (p.length >= 6) s++;
  if (/[a-z]/.test(p) && /[A-Z]/.test(p)) s++;
  if (/\d/.test(p)) s++;
  if (/[^A-Za-z0-9]/.test(p)) s++;
  return s;
};

const inisial = (nama) =>
  String(nama || "")
    .split(" ")
    .filter((k) => k && !/\.$|^(Ibu|Bpk)$/.test(k))
    .slice(0, 2)
    .map((k) => k[0])
    .join("")
    .toUpperCase();

const inputClass = (hasError) =>
  `w-full p-2.5 bg-slate-50 border rounded-xl text-xs outline-none transition focus:ring-2 ${
    hasError
      ? "border-rose-400 focus:ring-rose-200"
      : "border-slate-200 focus:border-emerald-500 focus:ring-emerald-200"
  }`;

function Field({ label, error, children }) {
  return (
    <label className="block">
      <span className="text-xs font-semibold text-slate-600">{label}</span>
      <div className="mt-1">{children}</div>
      {error && (
        <p className="mt-1 text-[11px] font-medium text-rose-600">{error}</p>
      )}
    </label>
  );
}

function InfoCard({ label, value, icon: Icon }) {
  return (
    <div className="p-3 bg-slate-50 rounded-xl space-y-1 min-w-0">
      <span className="text-slate-400 font-medium flex items-center gap-1.5">
        {Icon && <Icon className="w-3.5 h-3.5 shrink-0" />}
        {label}
      </span>
      <p className="font-bold text-slate-800 break-words">{value || "-"}</p>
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
        aria-label={show ? "Sembunyikan password" : "Tampilkan password"}
        className="absolute inset-y-0 right-0 px-3 text-slate-400 hover:text-slate-700 cursor-pointer"
      >
        {show ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
      </button>
    </div>
  );
}

export default function MentorProfil() {
  const [, refresh] = useReducer((x) => x + 1, 0);
  const mentor = getCurrentMentor();
  const { toastEl, showToast } = useToast();
  const [activeTab, setActiveTab] = useState("biodata");

  const fileRef = useRef(null);
  const handleAvatarChange = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!["image/jpeg", "image/png"].includes(file.type)) {
      return showToast("File harus berupa gambar JPG atau PNG.", "error");
    }
    if (file.size > MAX_AVATAR_MB * 1024 * 1024) {
      return showToast(`Ukuran foto maksimal ${MAX_AVATAR_MB} MB.`, "error");
    }

    try {
      const dataUrl = await fileToCompressedDataUrl(file);
      const res = updateMentorFoto(mentor.id, dataUrl);
      if (!res.ok) {
        return showToast("Gagal menyimpan foto profil.", "error");
      }
      refresh();
      showToast("Foto profil diperbarui.");
    } catch {
      showToast("Gagal memproses foto.", "error");
    }
  };

  const [isEditing, setIsEditing] = useState(false);
  const [whatsapp, setWhatsapp] = useState("");
  const [kontakError, setKontakError] = useState("");

  const startEdit = () => {
    setWhatsapp(mentor?.telepon || "");
    setKontakError("");
    setIsEditing(true);
  };

  const cancelEdit = () => {
    setIsEditing(false);
    setKontakError("");
  };

  const saveEdit = (e) => {
    e.preventDefault();
    const trimmed = whatsapp.trim();
    if (!isValidWhatsapp(trimmed)) {
      setKontakError(
        "Nomor WhatsApp tidak valid (contoh: +62 812-3456-7890).",
      );
      return;
    }
    const res = updateMentorKontak(mentor.id, trimmed);
    if (!res.ok) {
      return showToast("Gagal memperbarui nomor WhatsApp.", "error");
    }
    setIsEditing(false);
    setKontakError("");
    refresh();
    showToast("Nomor WhatsApp berhasil diperbarui.");
  };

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
    if (pw.next.length < 6) er.next = "Minimal 6 karakter.";
    else if (pw.next === pw.old)
      er.next = "Password baru tidak boleh sama dengan password lama.";
    if (pw.confirm !== pw.next) er.confirm = "Konfirmasi password tidak cocok.";
    setPwErrors(er);
    if (Object.keys(er).some((k) => er[k])) return;

    const res = ubahPasswordMentor(mentor.id, pw.old, pw.next);
    if (!res.ok) {
      if (res.reason === "wrong_old") {
        setPwErrors({ old: "Password lama tidak sesuai." });
        return showToast("Password lama tidak sesuai.", "error");
      }
      if (res.reason === "short") {
        setPwErrors({ next: "Minimal 6 karakter." });
        return showToast("Password baru minimal 6 karakter.", "error");
      }
      if (res.reason === "same") {
        setPwErrors({
          next: "Password baru tidak boleh sama dengan password lama.",
        });
        return showToast(
          "Password baru tidak boleh sama dengan password lama.",
          "error",
        );
      }
      return showToast("Gagal mengubah password.", "error");
    }

    setPw({ old: "", next: "", confirm: "" });
    setShowPw(false);
    showToast("Password berhasil diubah.");
  };

  const siswaAktif = listPenempatan(mentor.id).filter((p) => !p.terkunci).length;
  const statusPerusahaan = mentor.perusahaan?.status ?? "aktif";

  return (
    <MentorLayout
      title="Profil Saya"
      subtitle="Kelola informasi kontak, data perusahaan, dan keamanan akun mentor."
      toastEl={toastEl}
      hideProfile
    >
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 sm:gap-6 lg:items-start">
        <div className="bg-white p-4 sm:p-6 rounded-2xl sm:rounded-3xl shadow-sm border border-slate-100 flex flex-col items-center text-center">
          <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-full overflow-hidden border-4 border-emerald-500 mb-4 shadow-md bg-emerald-50 flex items-center justify-center">
            {mentor.foto ? (
              <img
                src={mentor.foto}
                alt="Foto profil"
                className="w-full h-full object-cover"
              />
            ) : (
              <span className="text-2xl font-bold text-emerald-700">
                {inisial(mentor.nama)}
              </span>
            )}
          </div>
          <h2 className="text-lg font-bold text-slate-900 break-words">
            {mentor.nama}
          </h2>
          <p className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full mt-1">
            {mentor.jabatan || "Pembimbing Lapangan"}
          </p>
          <p className="text-[11px] text-slate-400 mt-1 break-words">
            {mentor.perusahaan?.nama}
          </p>

          <input
            ref={fileRef}
            type="file"
            accept="image/jpeg,image/png"
            onChange={handleAvatarChange}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="mt-5 w-full sm:w-auto sm:px-6 lg:w-full py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <Camera className="w-4 h-4" /> Ubah Foto Profil
          </button>
          <p className="mt-2 text-[10px] text-slate-400">
            JPG/PNG, maksimal {MAX_AVATAR_MB} MB (dikompres otomatis)
          </p>
        </div>

        <div className="lg:col-span-2 bg-white p-4 sm:p-6 rounded-2xl sm:rounded-3xl shadow-sm border border-slate-100 space-y-6 min-w-0">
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

          {activeTab === "biodata" && (
            <form onSubmit={saveEdit} className="space-y-4" noValidate>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 text-xs">
                <InfoCard
                  label="Nama Lengkap"
                  value={mentor.nama}
                  icon={User}
                />
                <InfoCard label="Email" value={mentor.email} icon={Mail} />
                <InfoCard
                  label="Jabatan"
                  value={mentor.jabatan}
                  icon={Briefcase}
                />

                {isEditing ? (
                  <Field label="No. WhatsApp" error={kontakError}>
                    <input
                      type="tel"
                      value={whatsapp}
                      onChange={(e) => {
                        setWhatsapp(e.target.value);
                        setKontakError("");
                      }}
                      placeholder="Contoh: +62 812-3456-7890"
                      className={inputClass(!!kontakError)}
                      autoComplete="tel"
                    />
                  </Field>
                ) : (
                  <InfoCard
                    label="No. WhatsApp"
                    value={mentor.telepon}
                    icon={Phone}
                  />
                )}
              </div>

              {isEditing ? (
                <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
                  <button
                    type="button"
                    onClick={cancelEdit}
                    className="w-full sm:w-auto py-2.5 px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition-colors cursor-pointer"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    className="w-full sm:w-auto py-2.5 px-4 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl transition-colors flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Check className="w-4 h-4" /> Simpan Perubahan
                  </button>
                </div>
              ) : (
                <div className="flex sm:justify-end">
                  <button
                    type="button"
                    onClick={startEdit}
                    className="w-full sm:w-auto py-2.5 px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition-colors flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Pencil className="w-4 h-4" /> Ubah Kontak
                  </button>
                </div>
              )}

              <p className="text-[11px] text-slate-400">
                Nama dan email dikelola oleh admin sekolah.
              </p>
            </form>
          )}

          {activeTab === "perusahaan" && (
            <div className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                <InfoCard
                  label="Nama Perusahaan"
                  value={mentor.perusahaan?.nama}
                  icon={Building2}
                />
                <div className="p-3 bg-slate-50 rounded-xl space-y-1.5 min-w-0">
                  <span className="text-slate-400 font-medium block">
                    Status Perusahaan
                  </span>
                  <div>
                    <Badge
                      tone={statusPerusahaan === "aktif" ? "emerald" : "slate"}
                    >
                      {statusPerusahaan}
                    </Badge>
                  </div>
                </div>
              </div>

              <InfoCard
                label="Alamat Perusahaan"
                value={mentor.perusahaan?.alamat}
                icon={MapPin}
              />

              <InfoCard
                label="Jumlah Siswa Aktif"
                value={`${siswaAktif} siswa`}
                icon={Users}
              />
            </div>
          )}

          {activeTab === "keamanan" && (
            <form
              onSubmit={submitPassword}
              className="space-y-4 max-w-sm"
              noValidate
            >
              <div className="flex items-start gap-2 p-3 bg-slate-50 rounded-xl text-[11px] text-slate-500">
                <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>
                  Gunakan minimal 6 karakter dan pastikan berbeda dari password
                  sebelumnya.
                </span>
              </div>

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
                  <div className="grid grid-cols-4 gap-1">
                    {[0, 1, 2, 3].map((i) => (
                      <div
                        key={i}
                        className={`h-1.5 rounded-full transition-colors ${
                          i < strength
                            ? STRENGTH[strength].bar
                            : "bg-slate-200"
                        }`}
                      />
                    ))}
                  </div>
                  <p className="text-[11px] text-slate-500">
                    Kekuatan: {STRENGTH[strength].label}
                  </p>
                </div>
              )}

              <Field label="Ulangi Password Baru" error={pwErrors.confirm}>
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
                className="w-full sm:w-auto py-2.5 px-5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl transition-colors cursor-pointer"
              >
                Simpan Password
              </button>
            </form>
          )}
        </div>
      </div>
    </MentorLayout>
  );
}
