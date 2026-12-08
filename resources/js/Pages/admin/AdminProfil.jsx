import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "@inertiajs/react";
import { ArrowRight, Briefcase, Building2, Camera, CheckCircle2, ExternalLink, Eye, EyeOff, GitBranch, Lock, Mail, MapPin, Palette, Phone, ShieldCheck, SquarePen, Trash2, User, Users, X } from "lucide-react";
import { getAdminSession } from "../../utils/adminAuth";
import { api } from "../../utils/api";
import { getToken, getUser, setSession } from "../../utils/auth";
import {
  getAdminSummary,
  loadAdminState,
  onAdminDataChange,
} from "../../utils/adminData";

const SAMPUL_SMK = new URL("../../assets/footersmk.png", import.meta.url).href;

const TABS = [
  ["biodata", "Biodata", User],
  ["ringkasan", "Ringkasan PKL", Building2],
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

const inisial = (nama) =>
  String(nama || "AD")
    .split(" ")
    .filter((k) => k && !/\.$|^(Ibu|Bpk|Drs|Dra|Ir)$/.test(k))
    .slice(0, 2)
    .map((k) => k[0])
    .join("")
    .toUpperCase() || "AD";

const persen = (mulai, selesai) => {
  const a = new Date(mulai).getTime();
  const b = new Date(selesai).getTime();
  if (!(b > a)) return null;
  return Math.round(Math.min(1, Math.max(0, (Date.now() - a) / (b - a))) * 100);
};

const fmtTanggal = (iso) => {
  if (!iso) return "-";
  const d = new Date(`${String(iso).slice(0, 10)}T00:00:00`);
  if (Number.isNaN(d.getTime())) return String(iso);
  return d.toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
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

const kunci = (id) => `admin_profil_ubah_${id || "default"}`;

const baca = (id) => {
  try {
    return JSON.parse(localStorage.getItem(kunci(id))) || {};
  } catch {
    return {};
  }
};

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

function TabRingkasan({ state, summary }) {
  const perusahaanList = useMemo(
    () => (state.perusahaans || []).filter((p) => p.status !== "Nonaktif"),
    [state.perusahaans]
  );
  const [pilihId, setPilihId] = useState(() => perusahaanList[0]?.id ?? null);

  useEffect(() => {
    if (!perusahaanList.some((p) => p.id === pilihId)) {
      setPilihId(perusahaanList[0]?.id ?? null);
    }
  }, [perusahaanList, pilihId]);

  if (!perusahaanList.length) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/60 p-8 text-center">
        <Building2 className="mx-auto h-8 w-8 text-slate-400" />
        <p className="mt-2 text-xs font-bold text-slate-800">
          Belum ada perusahaan DUDI aktif
        </p>
        <p className="mt-1 text-xs font-medium text-slate-500">
          Tambahkan mitra industri di menu Perusahaan (DUDI) untuk mulai memetakan penempatan PKL.
        </p>
        <Link
          href="/admin/perusahaan"
          className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-semibold text-white transition hover:bg-emerald-800"
        >
          Kelola Perusahaan DUDI <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    );
  }

  const info =
    perusahaanList.find((p) => p.id === pilihId) || perusahaanList[0];
  const penempatanAktif = (state.penempatans || []).filter(
    (item) => item.perusahaan_id === info.id && item.status === "Aktif"
  );
  const cariPeta = encodeURIComponent(
    [info.nama, info.alamat, info.kota].filter(Boolean).join(", ")
  );

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <div className="rounded-2xl bg-emerald-50/80 p-3">
          <p className="text-[11px] font-medium text-emerald-700">Siswa Aktif</p>
          <p className="mt-0.5 text-lg font-extrabold text-emerald-900">
            {summary?.aktif ?? penempatanAktif.length}
          </p>
        </div>
        <div className="rounded-2xl bg-sky-50/80 p-3">
          <p className="text-[11px] font-medium text-sky-700">Mitra DUDI</p>
          <p className="mt-0.5 text-lg font-extrabold text-sky-900">
            {perusahaanList.length}
          </p>
        </div>
        <div className="rounded-2xl bg-amber-50/80 p-3">
          <p className="text-[11px] font-medium text-amber-700">Total Akun</p>
          <p className="mt-0.5 text-lg font-extrabold text-amber-900">
            {(state.users || []).length}
          </p>
        </div>
        <div className="rounded-2xl bg-slate-100 p-3">
          <p className="text-[11px] font-medium text-slate-600">Tahun Ajaran</p>
          <p className="mt-0.5 text-sm font-extrabold text-slate-900">
            {state.tahunAjaranAktif || "2026/2027"}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {perusahaanList.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => setPilihId(p.id)}
            className={`cursor-pointer rounded-full px-4 py-1.5 text-xs font-semibold transition ${
              info.id === p.id
                ? "bg-emerald-700 text-white"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            }`}
          >
            {p.nama}
          </button>
        ))}
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <Kotak icon={Building2} label="Bidang Usaha & Kota" warna="sky">
          {[info.bidang, info.kota].filter(Boolean).join(" • ") || info.nama}
        </Kotak>
        <Kotak icon={MapPin} label="Alamat Perusahaan" warna="amber">
          {info.alamat}
        </Kotak>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
        <a
          href={`https://www.google.com/maps/search/?api=1&query=${cariPeta}`}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
        >
          <ExternalLink className="h-4 w-4" /> Buka di Google Maps
        </a>
        <Link
          href="/admin/penempatan"
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-semibold text-white transition hover:bg-emerald-800"
        >
          <GitBranch className="h-4 w-4" /> Kelola Penempatan PKL
        </Link>
      </div>

      {info.alamat && (
        <iframe
          title={`Peta ${info.nama}`}
          src={`https://maps.google.com/maps?output=embed&q=${cariPeta}`}
          loading="lazy"
          className="h-52 w-full rounded-2xl border border-slate-100"
        />
      )}

      <div className="rounded-2xl bg-emerald-50 p-4">
        <div className="mb-3 flex items-center justify-between">
          <p className="text-xs font-bold text-emerald-800">
            Siswa ditempatkan di {info.nama} ({penempatanAktif.length})
          </p>
          <Link
            href="/admin/monitoring"
            className="text-[11px] font-semibold text-emerald-700 hover:underline"
          >
            Monitoring Global &rarr;
          </Link>
        </div>

        {penempatanAktif.length === 0 ? (
          <p className="rounded-xl bg-white p-3 text-xs font-medium text-slate-500">
            Belum ada siswa aktif yang ditempatkan di perusahaan ini.
          </p>
        ) : (
          <div className="space-y-2">
            {penempatanAktif.map((item) => {
              const siswa = (state.users || []).find(
                (u) => u.id === item.siswa_id
              );
              const p = persen(item.mulai, item.selesai);
              return (
                <div key={item.id} className="rounded-xl bg-white p-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="break-words text-xs font-bold text-slate-800">
                        {siswa?.name || item.siswa_nama || `Siswa #${item.siswa_id}`}
                      </p>
                      <p className="text-[11px] font-medium text-slate-400">
                        {siswa?.kelas || "Siswa PKL"} &bull; {fmtTanggal(item.mulai)} -{" "}
                        {fmtTanggal(item.selesai)}
                      </p>
                    </div>
                    {p !== null && (
                      <span className="text-xs font-bold text-emerald-700">
                        {p}%
                      </span>
                    )}
                  </div>
                  {p !== null && (
                    <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-emerald-500"
                        style={{ width: `${p}%` }}
                      />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

function FormGantiPasswordAdmin({ onDone }) {
  const [lama, setLama] = useState("");
  const [baru, setBaru] = useState("");
  const [konfirmasi, setKonfirmasi] = useState("");
  const [show, setShow] = useState({ lama: false, baru: false, konfirmasi: false });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const inputCls =
    "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-medium text-slate-800 outline-none transition focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/15";

  const submit = async (e) => {
    e.preventDefault();
    if (baru.length < 8) {
      return setError("Kata sandi baru minimal 8 karakter.");
    }
    if (baru !== konfirmasi) {
      return setError("Konfirmasi kata sandi tidak sama.");
    }
    if (lama === baru) {
      return setError("Kata sandi baru harus berbeda dari kata sandi lama.");
    }

    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/v1/change-password", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          Authorization: `Bearer ${getToken() || ""}`,
        },
        body: JSON.stringify({
          current_password: lama,
          password: baru,
          password_confirmation: konfirmasi,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        const firstErr =
          json?.errors && typeof json.errors === "object"
            ? Object.values(json.errors).flat()[0]
            : null;
        setError(firstErr || json?.message || "Gagal memperbarui password.");
        return;
      }
      setLama("");
      setBaru("");
      setKonfirmasi("");
      setShow({ lama: false, baru: false, konfirmasi: false });
      onDone?.();
    } catch {
      setError("Terjadi gangguan koneksi ke server.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      <div>
        <label className="mb-1.5 block text-xs font-semibold text-slate-700">
          Kata sandi lama
        </label>
        <div className="relative">
          <input
            type={show.lama ? "text" : "password"}
            className={`${inputCls} pr-10`}
            value={lama}
            onChange={(e) => setLama(e.target.value)}
            autoComplete="current-password"
            required
          />
          <button
            type="button"
            onClick={() => setShow((s) => ({ ...s, lama: !s.lama }))}
            aria-label={show.lama ? "Sembunyikan password" : "Tampilkan password"}
            className="absolute inset-y-0 right-0 flex cursor-pointer items-center px-3 text-slate-400 hover:text-slate-700"
          >
            {show.lama ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>
      </div>
      <div>
        <label className="mb-1.5 block text-xs font-semibold text-slate-700">
          Kata sandi baru
        </label>
        <div className="relative">
          <input
            type={show.baru ? "text" : "password"}
            className={`${inputCls} pr-10`}
            value={baru}
            onChange={(e) => setBaru(e.target.value)}
            autoComplete="new-password"
            required
          />
          <button
            type="button"
            onClick={() => setShow((s) => ({ ...s, baru: !s.baru }))}
            aria-label={show.baru ? "Sembunyikan password" : "Tampilkan password"}
            className="absolute inset-y-0 right-0 flex cursor-pointer items-center px-3 text-slate-400 hover:text-slate-700"
          >
            {show.baru ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>
        <p className="mt-1 text-[11px] font-medium text-slate-400">
          Minimal 8 karakter dan berbeda dari kata sandi lama.
        </p>
      </div>
      <div>
        <label className="mb-1.5 block text-xs font-semibold text-slate-700">
          Ulangi kata sandi baru
        </label>
        <div className="relative">
          <input
            type={show.konfirmasi ? "text" : "password"}
            className={`${inputCls} pr-10`}
            value={konfirmasi}
            onChange={(e) => setKonfirmasi(e.target.value)}
            autoComplete="new-password"
            required
          />
          <button
            type="button"
            onClick={() => setShow((s) => ({ ...s, konfirmasi: !s.konfirmasi }))}
            aria-label={show.konfirmasi ? "Sembunyikan password" : "Tampilkan password"}
            className="absolute inset-y-0 right-0 flex cursor-pointer items-center px-3 text-slate-400 hover:text-slate-700"
          >
            {show.konfirmasi ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>
      </div>
      {error && (
        <p className="text-xs font-semibold text-rose-600" role="alert">
          {error}
        </p>
      )}
      <button
        type="submit"
        disabled={loading}
        className="w-full cursor-pointer rounded-xl bg-emerald-700 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
      >
        {loading ? "Menyimpan..." : "Simpan kata sandi baru"}
      </button>
    </form>
  );
}

export default function AdminProfil() {
  const [, setAuthTick] = useState(0);
  useEffect(() => {
    const fn = () => setAuthTick((v) => v + 1);
    window.addEventListener("sipkl-auth", fn);
    return () => window.removeEventListener("sipkl-auth", fn);
  }, []);

  const akun0 = getAdminSession() || {
    id: "admin",
    name: "Admin Pokja PKL",
    email: "admin@smkn2pekanbaru.sch.id",
    jabatan: "Koordinator Pokja PKL",
    no_telp: "-",
  };

  const [ubah, setUbah] = useState(() => baca(akun0.id));
  const [state, setState] = useState(() => loadAdminState());
  const [summary, setSummary] = useState(() => getAdminSummary());

  useEffect(() => {
    return onAdminDataChange(() => {
      setState(loadAdminState());
      setSummary(getAdminSummary());
    });
  }, []);

  const akun = {
    ...akun0,
    foto: ubah.foto !== undefined ? ubah.foto : (akun0.foto ?? ""),
    telp: formatWhatsappId(ubah.telp ?? (akun0.no_telp !== "-" ? akun0.no_telp : "")),
    jabatan: ubah.jabatan ?? akun0.jabatan,
  };
  const tema = ubah.tema || TEMA[0];

  const [tab, setTab] = useState(() => {
    if (typeof window === "undefined") return "biodata";
    const t = new URLSearchParams(window.location.search).get("tab");
    return ["biodata", "ringkasan", "keamanan"].includes(t) ? t : "biodata";
  });
  const [edit, setEdit] = useState(null);
  const [palet, setPalet] = useState(false);
  const [telp, setTelp] = useState("");
  const [jabatan, setJabatan] = useState("");
  const [galat, setGalat] = useState("");
  const [tinggiKiri, setTinggiKiri] = useState(0);
  const [toast, setToast] = useState({ show: false, text: "", type: "ok" });

  const fileRef = useRef(null);
  const kiriRef = useRef(null);

  const showToast = (text, type = "ok") => {
    setToast({ show: true, text, type });
  };

  useEffect(() => {
    if (!toast.show) return;
    const t = setTimeout(() => setToast((v) => ({ ...v, show: false })), 3200);
    return () => clearTimeout(t);
  }, [toast]);

  useEffect(() => {
    const el = kiriRef.current;
    if (!el) return;
    const ukur = () => setTinggiKiri(el.offsetHeight);
    ukur();
    const ro = new ResizeObserver(ukur);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const simpan = (patch) => {
    const n = { ...ubah, ...patch };
    try {
      localStorage.setItem(kunci(akun0.id), JSON.stringify(n));
    } catch {
      showToast("Penyimpanan browser penuh, coba foto yang lebih kecil.", "error");
      return false;
    }
    setUbah(n);
    return true;
  };

  const pilihFoto = async (file) => {
    if (!file) return;
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return showToast("Format foto harus JPG atau PNG.", "error");
    if (file.size > 5 * 1024 * 1024) return showToast("Ukuran foto maksimal 5 MB.", "error");
    const token = getToken();
    if (token && !token.endsWith(".dev")) {
      const fd = new FormData();
      fd.append("avatar", file);
      const res = await api("/api/v1/profile/avatar", { method: "POST", body: fd });
      if (!res?.ok || !res.data?.data) return showToast(res?.data?.message || "Gagal mengunggah foto profil.", "error");
      setSession(token, res.data.data);
      const nextUbah = { ...ubah };
      delete nextUbah.foto;
      try { localStorage.setItem(kunci(akun0.id), JSON.stringify(nextUbah)); } catch {}
      setUbah(nextUbah);
      await syncAdminFromApi();
      return showToast("Foto profil diperbarui.");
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
        if (simpan({ foto: c.toDataURL("image/jpeg", 0.82) })) showToast("Foto profil diperbarui.");
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  };

  const hapusFoto = async () => {
    const token = getToken();
    if (token && !token.endsWith(".dev")) {
      const res = await api("/api/v1/profile/avatar", { method: "DELETE" });
      if (!res?.ok || !res.data?.data) return showToast(res?.data?.message || "Gagal menghapus foto profil.", "error");
      setSession(token, res.data.data);
    }
    const n = { ...ubah };
    delete n.foto;
    try { localStorage.setItem(kunci(akun0.id), JSON.stringify(n)); } catch {}
    setUbah(n);
    await syncAdminFromApi();
    showToast("Foto profil dihapus.");
  };

  const bukaEditJabatan = () => {
    setJabatan(akun.jabatan || "Koordinator Pokja PKL");
    setGalat("");
    setEdit("jabatan");
  };

  const bukaEditTelp = () => {
    setTelp(formatWhatsappId(akun.telp || ""));
    setGalat("");
    setEdit("telp");
  };

  const simpanJabatan = (e) => {
    e.preventDefault();
    const bersih = jabatan.trim();
    if (!bersih) return setGalat("Jabatan tidak boleh kosong.");
    if (simpan({ jabatan: bersih })) {
      setEdit(null);
      showToast("Jabatan berhasil diperbarui.");
    }
  };

  const simpanTelp = (e) => {
    e.preventDefault();
    const formatted = formatWhatsappId(telp);
    const digit = formatted.replace(/[^0-9]/g, "");
    if (!formatted || !/^628[0-9]{8,12}$/.test(digit)) {
      return setGalat("Nomor WhatsApp tidak valid (contoh: +62 812-3456-7890).");
    }
    if (simpan({ telp: formatted })) {
      setEdit(null);
      showToast("Nomor WhatsApp berhasil diperbarui.");
    }
  };

  const rataBiodata = tab === "biodata";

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
              <ShieldCheck className="h-3 w-3 shrink-0 sm:h-3.5 sm:w-3.5" />
              <span className="truncate">Admin Pokja PKL Sekolah</span>
            </div>
            <h1 className="mt-2 text-lg font-extrabold tracking-tight text-slate-900 sm:mt-2.5 sm:text-2xl">
              Akun &amp; Profil Admin
            </h1>
            <p className="mt-1 text-[11px] font-medium leading-snug text-slate-600 sm:text-sm">
              Kelola identitas, kontak, ringkasan operasional PKL, dan keamanan akun.
            </p>
          </div>
        </div>
      </div>

      {/* Grid Utama */}
      <div
        style={tinggiKiri ? { "--tinggi-kiri": `${tinggiKiri}px` } : undefined}
        className="grid gap-4 sm:gap-6 lg:grid-cols-[320px_minmax(0,1fr)] lg:items-start"
      >
        {/* Kartu Kiri */}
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
                        onClick={() => simpan({ tema: { a: t.a, b: t.b } })}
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
                      value={
                        /^#[0-9a-f]{6}$/i.test(tema.a) ? tema.a : "#047857"
                      }
                      onChange={(e) =>
                        simpan({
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
                    {akun.foto ? (
                      <img
                        src={akun.foto}
                        alt={akun.name}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      inisial(akun.name)
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => fileRef.current && fileRef.current.click()}
                    aria-label="Ubah foto profil"
                    className="absolute bottom-1 right-1 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-emerald-700 text-white ring-2 ring-white transition hover:bg-emerald-800"
                  >
                    <Camera className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <h2 className="mt-3 break-words text-base font-bold text-slate-900">
                {akun.name}
              </h2>
              <p className="mt-2 inline-block self-center rounded-full bg-emerald-50 px-3.5 py-1 text-xs font-semibold text-emerald-700">
                {akun.jabatan}
              </p>
              <p className="mt-2 text-xs font-medium text-slate-500">
                Periode Aktif: {state.tahunAjaranAktif || "2026/2027"}
              </p>

              <ul className="mt-4 space-y-2 border-t border-slate-100 pt-4 text-left">
                {[
                  [Briefcase, akun.jabatan],
                  [Phone, akun.telp || "-"],
                  [Mail, akun.email],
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
                  onClick={() => fileRef.current && fileRef.current.click()}
                  className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                >
                  <Camera className="h-4 w-4" /> Ubah Foto Profil
                </button>
                <button
                  type="button"
                  disabled={!akun.foto}
                  onClick={hapusFoto}
                  className={`inline-flex w-full items-center justify-center gap-2 rounded-xl border px-4 py-2 text-xs font-semibold transition ${
                    akun.foto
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
                  onChange={(e) => {
                    pilihFoto(e.target.files[0]);
                    e.target.value = "";
                  }}
                />
                <p className="text-[11px] font-medium text-slate-400">
                  JPG/PNG, maksimal 5 MB (dikompres otomatis)
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Kartu Kanan */}
        <div className="flex min-w-0 flex-col">
          <div className="flex flex-1 min-w-0 flex-col rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs sm:rounded-3xl sm:p-6">
            <div
              className="grid grid-cols-3 gap-1 rounded-2xl bg-slate-100 p-1.5"
              role="tablist"
            >
              {TABS.map(([key, label, Icon]) => (
                <button
                  key={key}
                  type="button"
                  role="tab"
                  aria-selected={tab === key}
                  onClick={() => setTab(key)}
                  className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-xl px-1 py-2.5 text-xs font-semibold leading-tight transition ${
                    tab === key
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
              {tab === "biodata" && (
                <>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Kotak icon={User} label="Nama Lengkap" warna="emerald">
                      {akun.name}
                    </Kotak>
                    <Kotak
                      icon={Briefcase}
                      label="Jabatan"
                      warna="sky"
                      aksi={
                        <button
                          type="button"
                          onClick={bukaEditJabatan}
                          aria-label="Ubah jabatan"
                          className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-emerald-700 transition hover:bg-emerald-50"
                        >
                          <SquarePen className="h-4 w-4" />
                        </button>
                      }
                    >
                      {akun.jabatan}
                    </Kotak>
                    <Kotak
                      icon={ShieldCheck}
                      label="Hak Akses Sistem"
                      warna="emerald"
                    >
                      Administrator Pokja PKL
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
                      {akun.email}
                    </Kotak>
                    <Kotak
                      icon={Phone}
                      label="No. WhatsApp"
                      warna="sky"
                      aksi={
                        <button
                          type="button"
                          onClick={bukaEditTelp}
                          aria-label="Ubah nomor WhatsApp"
                          className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-emerald-700 transition hover:bg-emerald-50"
                        >
                          <SquarePen className="h-4 w-4" />
                        </button>
                      }
                    >
                      {akun.telp || "Belum diisi"}
                    </Kotak>
                    <Kotak
                      icon={Users}
                      label="Total Pengguna Terkelola"
                      warna="amber"
                    >
                      {(state.users || []).length} Akun Terdaftar
                    </Kotak>
                  </div>

                  <p className="rounded-2xl border border-slate-100 p-4 text-xs font-medium leading-relaxed text-slate-500">
                    Gunakan tombol ubah pada masing-masing kotak Jabatan atau No. WhatsApp untuk memperbarui data profil. Email login utama dikunci untuk menjaga integritas audit log sistem.
                  </p>

                  <div className="rounded-2xl bg-gradient-to-br from-emerald-50/90 via-slate-50 to-teal-50/70 p-4 ring-1 ring-emerald-100/80">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <div>
                        <p className="text-xs font-bold text-slate-800">
                          Ringkasan Operasional PKL ({state.tahunAjaranAktif || "2026/2027"})
                        </p>
                        <p className="mt-0.5 text-[11px] font-medium text-slate-500">
                          {(state.perusahaans || []).length} mitra DUDI terdaftar &bull;{" "}
                          {summary?.aktif ?? 0} penempatan siswa aktif.
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          href="/admin/akun?role=admin"
                          className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white shadow-2xs transition hover:bg-emerald-800"
                        >
                          <Users className="h-3.5 w-3.5" /> Kelola Akun Admin
                        </Link>
                        <button
                          type="button"
                          onClick={() => setTab("ringkasan")}
                          className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl bg-white px-3.5 py-2 text-xs font-semibold text-emerald-700 shadow-2xs ring-1 ring-emerald-200/70 transition hover:bg-emerald-50"
                        >
                          Ringkasan PKL <ArrowRight className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                </>
              )}

              {tab === "ringkasan" && (
                <TabRingkasan state={state} summary={summary} />
              )}

              {tab === "keamanan" && (
                <div className="space-y-4">
                  {getUser()?.must_change_password && (
                    <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-medium text-amber-900">
                      Anda sedang masuk menggunakan <strong>kata sandi sementara</strong>. Silakan buat kata sandi baru di bawah ini untuk mengamankan akun administrator Anda.
                    </div>
                  )}
                  <div className="grid items-start gap-5 md:grid-cols-[minmax(0,1fr)_260px]">
                  <div className="max-w-sm">
                    <FormGantiPasswordAdmin
                      onDone={() => {
                        const cur = getUser();
                        if (cur) setSession(getToken(), { ...cur, must_change_password: false });
                        showToast("Kata sandi berhasil diganti.");
                      }}
                    />
                  </div>
                  <div className="rounded-2xl bg-slate-50 p-4">
                    <p className="flex items-center gap-2 text-xs font-bold text-slate-700">
                      <ShieldCheck className="h-4 w-4 text-emerald-700" /> Tips
                      password aman
                    </p>
                    <ul className="mt-2 list-disc space-y-1 pl-4 text-xs font-medium text-slate-500">
                      <li>Minimal 8 karakter</li>
                      <li>Gabungkan huruf dan angka</li>
                      <li>Jangan pakai tanggal lahir</li>
                      <li>Jangan dibagikan ke siapa pun</li>
                    </ul>
                  </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Modal Edit Jabatan / No. WhatsApp */}
      {edit && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4"
          onClick={() => setEdit(null)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-white p-5 shadow-xl sm:rounded-3xl sm:p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-bold text-slate-900">
                {edit === "jabatan" ? "Ubah Jabatan" : "Ubah No. WhatsApp"}
              </h3>
              <button
                type="button"
                onClick={() => setEdit(null)}
                className="cursor-pointer rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form
              onSubmit={edit === "jabatan" ? simpanJabatan : simpanTelp}
              className="mt-4 space-y-4"
            >
              {edit === "jabatan" ? (
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    Jabatan Pokja PKL
                  </label>
                  <input
                    type="text"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs font-medium text-slate-800 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/15"
                    value={jabatan}
                    onChange={(e) => { setJabatan(e.target.value); setGalat(""); }}
                    placeholder="Contoh: Koordinator Pokja PKL"
                  />
                  {galat && <p className="mt-1 text-[11px] font-semibold text-rose-600">{galat}</p>}
                </div>
              ) : (
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    No. WhatsApp
                  </label>
                  <input
                    inputMode="tel"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs font-medium text-slate-800 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/15"
                    value={telp}
                    onChange={(e) => { setTelp(formatWhatsappId(e.target.value)); setGalat(""); }}
                    placeholder="Contoh: +62 812-3456-7890"
                  />
                  {galat ? (
                    <p className="mt-1 text-[11px] font-semibold text-rose-600">{galat}</p>
                  ) : (
                    <p className="mt-1 text-[11px] font-medium text-slate-400">Contoh: +62 812-3456-7890</p>
                  )}
                </div>
              )}
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEdit(null)}
                  className="cursor-pointer rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="cursor-pointer rounded-xl bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
                >
                  Simpan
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
          className={`fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-2xl px-4 py-3 text-xs font-semibold text-white shadow-lg ${
            toast.type === "error" ? "bg-rose-600" : "bg-slate-900"
          }`}
        >
          <CheckCircle2 className="h-4 w-4 text-emerald-400" />
          <span>{toast.text}</span>
        </div>
      )}
    </div>
  );
}