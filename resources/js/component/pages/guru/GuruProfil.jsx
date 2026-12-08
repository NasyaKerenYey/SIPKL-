import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowRight,
  BookOpen,
  Building2,
  Camera,
  ExternalLink,
  IdCard,
  Info,
  Lock,
  Mail,
  MapPin,
  MessageCircle,
  Palette,
  Phone,
  ShieldCheck,
  SquarePen,
  Trash2,
  User,
  Users,
  X,
} from "lucide-react";
import { Link } from "../../../utils/router";
import { getGuruSession } from "../../../utils/guruAuth";
import { api } from "../../../utils/api";
import { getToken, setSession } from "../../../utils/auth";
import { fmtTanggal, getSiswaGuru } from "../../../utils/guruData";
import useToast from "../../../hooks/useToast";
import GantiPasswordForm from "../../guru/GantiPasswordForm";
import GuruLayout from "../../layout/GuruLayout";

const SAMPUL_SMK = new URL("../../../assets/footersmk.png", import.meta.url).href;

const TABS = [
  ["biodata", "Biodata", User],
  ["siswa", "Siswa Bimbingan", Building2],
  ["keamanan", "Keamanan", ShieldCheck],
];

const TEMA = [
  { nama: "Hijau SIPKL", a: "#1B5E3A", b: "#0D3B22" },
  { nama: "Emerald", a: "#047857", b: "#064e3b" },
  { nama: "Biru Laut", a: "#0369a1", b: "#0c4a6e" },
  { nama: "Slate", a: "#334155", b: "#0f172a" },
  { nama: "Terakota", a: "#c2410c", b: "#7c2d12" },
  { nama: "Mawar", a: "#be123c", b: "#881337" },
];

const IKON = {
  green: "bg-[#1B5E3A]/10 text-[#1B5E3A]",
  yellow: "bg-[#F5E000]/35 text-[#111827]",
  sky: "bg-sky-50 text-sky-700",
  slate: "bg-gray-200/70 text-gray-500",
};

const inisial = (nama) =>
  String(nama || "")
    .split(" ")
    .filter((k) => k && !/\.$|^(Ibu|Bpk)$/.test(k))
    .slice(0, 2)
    .map((k) => k[0])
    .join("")
    .toUpperCase() || "GR";

const persen = (periode) => {
  const a = new Date(periode?.mulai).getTime();
  const b = new Date(periode?.selesai).getTime();
  if (!(b > a)) return null;
  return Math.round(Math.min(1, Math.max(0, (Date.now() - a) / (b - a))) * 100);
};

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

const linkWa = (telp) =>
  "https://wa.me/" + String(telp).replace(/\D/g, "").replace(/^0/, "62");
const kunci = (id) => "guru_profil_ubah_" + id;
const baca = (id) => {
  try {
    return JSON.parse(localStorage.getItem(kunci(id))) || {};
  } catch {
    return {};
  }
};

function Kotak({ icon: Icon, label, warna = "green", aksi, children }) {
  return (
    <div className="flex min-w-0 items-center gap-3.5 rounded-xl border border-gray-200/70 bg-[#F6F7F5]/75 p-3.5 transition hover:border-gray-200 hover:bg-[#F6F7F5]">
      <span
        className={
          "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl " +
          IKON[warna]
        }
      >
        <Icon className="h-4 w-4" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[11px] font-medium text-gray-400">{label}</p>
        <p className="mt-0.5 break-words text-xs font-bold text-[#111827]">
          {children || "-"}
        </p>
      </div>
      {aksi}
    </div>
  );
}

function TabSiswa({ daftar }) {
  const perusahaan = [...new Set(daftar.map((s) => s.perusahaan.nama))];
  const [pilih, setPilih] = useState(perusahaan[0]);

  if (!perusahaan.length) {
    return (
      <div className="rounded-2xl border border-gray-200/80 bg-[#F6F7F5]/50 px-6 py-12 text-center">
        <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl bg-[#0D3B22]/10 text-[#0D3B22]">
          <Users className="h-5 w-5" />
        </div>
        <p className="mt-3 text-xs font-bold text-[#111827]">
          Belum ada siswa aktif
        </p>
        <p className="mt-1 text-[11px] text-gray-500">
          Siswa bimbingan yang ditetapkan admin sekolah akan tampil di sini.
        </p>
      </div>
    );
  }

  const siswa = daftar.filter((s) => s.perusahaan.nama === pilih);
  const info = (siswa[0] || daftar[0]).perusahaan;
  const mentor = [
    ...new Map(siswa.map((s) => [s.mentor.nama, s.mentor])).values(),
  ];
  const cariPeta = encodeURIComponent(
    [info.nama, info.alamat].filter(Boolean).join(", ")
  );

  return (
    <div className="space-y-4">
      {/* Filter Pill Perusahaan */}
      <div className="flex flex-wrap gap-2">
        {perusahaan.map((nama) => (
          <button
            key={nama}
            type="button"
            onClick={() => setPilih(nama)}
            className={
              "cursor-pointer rounded-xl border px-3.5 py-1.5 text-xs font-semibold transition " +
              (pilih === nama
                ? "border-[#1B5E3A]/25 bg-[#1B5E3A]/10 text-[#1B5E3A]"
                : "border-gray-200/90 bg-white text-gray-600 hover:bg-gray-50")
            }
          >
            {nama}
          </button>
        ))}
      </div>

      {/* Info Mentor & Alamat */}
      <div className="grid gap-3 sm:grid-cols-2">
        <Kotak icon={User} label="Pembimbing Lapangan (Mentor)" warna="green">
          {mentor.map((m) => m.nama).join(", ")}
        </Kotak>
        <Kotak icon={MapPin} label="Alamat Perusahaan" warna="yellow">
          {info.alamat}
        </Kotak>
      </div>

      {/* Tombol Maps & Chat Mentor */}
      <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
        <a
          href={"https://www.google.com/maps/search/?api=1&query=" + cariPeta}
          target="_blank"
          rel="noreferrer"
          className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3.5 text-xs font-semibold text-[#111827] transition hover:bg-gray-50"
        >
          <ExternalLink className="h-3.5 w-3.5 text-gray-500" />
          <span>Buka di Google Maps</span>
        </a>
        {mentor
          .filter((m) => m.telp)
          .map((m) => (
            <a
              key={m.nama}
              href={linkWa(m.telp)}
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl bg-[#1B5E3A] px-3.5 text-xs font-bold text-white shadow-2xs transition hover:bg-[#154A2E]"
            >
              <MessageCircle className="h-3.5 w-3.5" />
              <span>Chat {m.nama}</span>
            </a>
          ))}
      </div>

      {info.alamat && (
        <iframe
          title={"Peta " + info.nama}
          src={"https://maps.google.com/maps?output=embed&q=" + cariPeta}
          loading="lazy"
          className="h-52 w-full rounded-xl border border-gray-200/80"
        />
      )}

      {/* Progres PKL Siswa */}
      <div className="rounded-2xl border border-[#1B5E3A]/15 bg-[#1B5E3A]/[0.04] p-4">
        <div className="mb-3 flex items-center justify-between">
          <p className="text-xs font-bold text-[#0D3B22]">
            Progres PKL Siswa ({siswa.length})
          </p>
          <span className="rounded-full bg-[#1B5E3A]/10 px-2.5 py-0.5 text-[10px] font-bold text-[#1B5E3A]">
            Aktif
          </span>
        </div>
        <div className="space-y-2.5">
          {siswa.map((s) => {
            const p = persen(s.periode);
            return (
              <Link
                key={s.id}
                to={"/guru/siswa/" + s.id}
                className="block rounded-xl border border-gray-200/70 bg-white p-3.5 transition hover:border-[#1B5E3A]/30 hover:shadow-2xs"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="break-words text-xs font-bold text-[#111827]">
                      {s.nama}
                    </p>
                    <p className="mt-0.5 text-[11px] font-medium text-gray-500">
                      {s.kelas} &bull; {fmtTanggal(s.periode.mulai)} –{" "}
                      {fmtTanggal(s.periode.selesai)}
                    </p>
                  </div>
                  {p !== null && (
                    <span className="rounded-full bg-[#1B5E3A]/10 px-2 py-0.5 text-[11px] font-bold text-[#1B5E3A]">
                      {p}%
                    </span>
                  )}
                </div>
                {p !== null && (
                  <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-gray-100">
                    <div
                      className="h-full rounded-full bg-[#1B5E3A] transition-all"
                      style={{ width: p + "%" }}
                    />
                  </div>
                )}
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export default function GuruProfil() {
  const akun0 = getGuruSession();
  const [ubah, setUbah] = useState(() => baca(akun0.id));
  const rawTelp = ubah.telp ?? akun0.telp;
  const telpTampil = String(rawTelp || "")
    .replace(/\D/g, "")
    .replace(/^(62|0)/, "")
    ? formatWaOtomatis(rawTelp).trim()
    : "";
  const akun = {
    ...akun0,
    foto: ubah.foto !== undefined ? ubah.foto : akun0.foto,
    telp: telpTampil,
  };
  const tema = ubah.tema || TEMA[0];
  const aktif = useMemo(
    () => getSiswaGuru(akun0.id).filter((s) => s.status === "Aktif"),
    [akun0.id]
  );
  const daftarPerusahaan = useMemo(
    () => [...new Set(aktif.map((s) => s.perusahaan.nama))],
    [aktif]
  );
  const [tab, setTab] = useState("biodata");
  const [edit, setEdit] = useState(false);
  const [palet, setPalet] = useState(false);
  const [telp, setTelp] = useState("");
  const [galat, setGalat] = useState("");
  const [savingTelp, setSavingTelp] = useState(false);
  const [tinggiKiri, setTinggiKiri] = useState(0);
  const fileRef = useRef(null);
  const kiriRef = useRef(null);
  const { toastEl, showToast } = useToast();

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
      showToast(
        "Penyimpanan browser penuh, coba foto yang lebih kecil.",
        "error"
      );
      return false;
    }
    setUbah(n);
    return true;
  };

  const pilihFoto = async (file) => {
    if (!file) return;
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) {
      return showToast("Format foto harus JPG atau PNG.", "error");
    }
    if (file.size > 5 * 1024 * 1024) {
      return showToast("Ukuran foto maksimal 5 MB.", "error");
    }
    const token = getToken();
    if (token && !token.endsWith(".dev")) {
      const fd = new FormData();
      fd.append("avatar", file);
      const res = await api("/api/v1/profile/avatar", {
        method: "POST",
        body: fd,
      });
      if (!res?.ok || !res.data?.data) {
        return showToast(
          res?.data?.message || "Gagal mengunggah foto profil.",
          "error"
        );
      }
      setSession(token, res.data.data);
      const nextUbah = { ...ubah };
      delete nextUbah.foto;
      try {
        localStorage.setItem(kunci(akun0.id), JSON.stringify(nextUbah));
      } catch {}
      setUbah(nextUbah);
      return showToast("Foto profil berhasil diperbarui.");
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
        if (simpan({ foto: c.toDataURL("image/jpeg", 0.82) })) {
          showToast("Foto profil berhasil diperbarui.");
        }
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  };

  const hapusFoto = async () => {
    const token = getToken();
    if (token && !token.endsWith(".dev")) {
      const res = await api("/api/v1/profile/avatar", { method: "DELETE" });
      if (!res?.ok || !res.data?.data) {
        return showToast(
          res?.data?.message || "Gagal menghapus foto profil.",
          "error"
        );
      }
      setSession(token, res.data.data);
    }
    const n = { ...ubah };
    delete n.foto;
    try {
      localStorage.setItem(kunci(akun0.id), JSON.stringify(n));
    } catch {}
    setUbah(n);
    showToast("Foto profil dihapus.");
  };

  const bukaEdit = () => {
    setTelp(akun.telp ? formatWaOtomatis(akun.telp) : "+62 ");
    setGalat("");
    setEdit(true);
  };

  const simpanEdit = async (e) => {
    e.preventDefault();
    if (savingTelp) return;
    const formatted = formatWaOtomatis(telp).trim();
    const localDigits = formatted.replace(/\D/g, "").replace(/^62/, "");
    if (localDigits.length < 8 || localDigits.length > 13) {
      return setGalat(
        "Masukkan nomor WhatsApp yang valid (8–13 digit setelah +62)."
      );
    }

    const token = getToken();
    if (token && !token.endsWith(".dev")) {
      setSavingTelp(true);
      try {
        const res = await api("/api/v1/profile", {
          method: "PATCH",
          body: { no_telp: formatted },
        });
        if (!res.ok) {
          return setGalat(
            res.data?.message || "Gagal menyimpan nomor WhatsApp ke server."
          );
        }
        if (res.data?.data) {
          setSession(token, res.data.data);
        }
      } finally {
        setSavingTelp(false);
      }
    }

    if (simpan({ telp: formatted })) {
      setEdit(false);
      showToast("Nomor WhatsApp berhasil diperbarui.");
    }
  };

  const rataBiodata = tab === "biodata";

  return (
    <GuruLayout
      title="Profil Guru"
      subtitle="Pengaturan akun guru pembimbing dan data bimbingan PKL"
      hideProfile
      toastEl={toastEl}
    >
      <div className="space-y-5">
        {/* HERO BANNER — Clean SIPKL Aesthetic */}
        <div className="relative min-h-[124px] overflow-hidden rounded-2xl border border-gray-200/80 bg-gradient-to-r from-white via-[#F6F7F5] to-[#1B5E3A]/[0.09]">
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
          <div className="pointer-events-none absolute inset-y-0 left-0 w-[64%] bg-gradient-to-r from-white via-white/95 to-transparent sm:w-3/5 sm:from-white sm:via-[#F6F7F5]/60" />

          <div className="relative px-5 py-5 sm:px-7 sm:py-6">
            <div className="min-w-0 max-w-[62%] sm:max-w-xl">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-[#1B5E3A]/10 px-3 py-1 text-[11px] font-bold text-[#1B5E3A]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#F5E000] ring-1 ring-[#1B5E3A]/40" />
                <span className="truncate">Guru Pembimbing PKL Sekolah</span>
              </div>
              <h1 className="mt-2.5 text-lg font-extrabold tracking-tight text-[#111827] sm:text-2xl">
                Akun &amp; Profil Guru
              </h1>
              <p className="mt-1 text-xs font-medium leading-relaxed text-gray-600 sm:text-[13px]">
                Kelola identitas, kontak WhatsApp, ringkasan bimbingan siswa,
                dan keamanan akun.
              </p>
            </div>
          </div>
        </div>

        {/* GRID UTAMA: KARTU PROFIL KIRI & DETAIL KANAN */}
        <div
          style={
            tinggiKiri ? { "--tinggi-kiri": tinggiKiri + "px" } : undefined
          }
          className="grid gap-5 lg:grid-cols-[310px_minmax(0,1fr)] lg:items-stretch"
        >
          {/* KARTU IDENTITAS KIRI */}
          <div ref={kiriRef} className="flex flex-col">
            <div className="relative flex flex-1 flex-col rounded-2xl border border-gray-200/80 bg-white">
              {/* Sampul Atas */}
              <div
                className="relative h-28 overflow-hidden rounded-t-2xl"
                style={{
                  background:
                    "linear-gradient(135deg, " + tema.a + ", " + tema.b + ")",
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

              {/* Tombol Ganti Tema Sampul */}
              <button
                type="button"
                onClick={() => setPalet((v) => !v)}
                aria-label="Ganti warna sampul"
                title="Ganti warna sampul"
                className="absolute right-3 top-3 z-20 flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl bg-white/95 text-[#111827] shadow-2xs transition hover:bg-white"
              >
                <Palette className="h-4 w-4" />
              </button>

              {palet && (
                <div className="absolute right-3 top-13 z-30 w-60 rounded-2xl border border-gray-200/90 bg-white p-3.5 shadow-lg">
                  <p className="mb-2.5 text-[11px] font-bold uppercase tracking-wider text-gray-400">
                    Warna Sampul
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
                          onClick={() => simpan({ tema: { a: t.a, b: t.b } })}
                          className={
                            "h-7 w-7 cursor-pointer rounded-full transition " +
                            (dipakai
                              ? "ring-2 ring-[#1B5E3A] ring-offset-2"
                              : "hover:scale-110")
                          }
                          style={{
                            background:
                              "linear-gradient(135deg, " + t.a + ", " + t.b + ")",
                          }}
                        />
                      );
                    })}
                    <label
                      title="Warna kustom"
                      className="relative flex h-7 w-7 cursor-pointer items-center justify-center overflow-hidden rounded-full border border-dashed border-gray-300 bg-[#F6F7F5] text-xs font-bold text-gray-500 hover:border-gray-400"
                    >
                      +
                      <input
                        type="color"
                        value={
                          /^#[0-9a-f]{6}$/i.test(tema.a) ? tema.a : "#1B5E3A"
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
                    className="mt-3 w-full cursor-pointer rounded-xl bg-[#F6F7F5] py-1.5 text-xs font-bold text-[#111827] transition hover:bg-gray-200/70"
                  >
                    Selesai
                  </button>
                </div>
              )}

              {/* Isi Kartu Kiri */}
              <div className="flex flex-1 flex-col justify-between px-5 pb-5 text-center sm:px-6 sm:pb-6">
                <div>
                  <div className="relative z-10 -mt-12 flex justify-center">
                    <div className="relative">
                      <div className="flex h-24 w-24 items-center justify-center overflow-hidden rounded-full bg-[#EAF3EE] text-2xl font-extrabold text-[#1B5E3A] ring-4 ring-white shadow-sm">
                        {akun.foto ? (
                          <img
                            src={akun.foto}
                            alt={akun.nama}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          inisial(akun.nama)
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => fileRef.current && fileRef.current.click()}
                        aria-label="Ubah foto profil"
                        className="absolute bottom-0 right-0 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-[#1B5E3A] text-white ring-2 ring-white transition hover:bg-[#154A2E]"
                      >
                        <Camera className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  <h2 className="mt-3.5 break-words text-base font-extrabold tracking-tight text-[#111827]">
                    {akun.nama}
                  </h2>

                  <div className="mt-2 flex justify-center">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#1B5E3A]/10 px-3 py-1 text-[11px] font-bold text-[#1B5E3A]">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#1B5E3A]" />
                      Guru Pembimbing
                    </span>
                  </div>

                  <p className="mt-2 text-[11px] font-medium tabular-nums text-gray-500">
                    NIP: {akun.nip || "-"}
                  </p>

                  <ul className="mt-4 space-y-2.5 border-t border-gray-100 pt-4 text-left">
                    {[
                      [BookOpen, akun.mapel],
                      [Phone, akun.telp],
                      [Mail, akun.email],
                    ].map(([Icon, nilai], i) => (
                      <li
                        key={i}
                        className="flex items-center gap-2.5 text-xs font-medium text-gray-700"
                      >
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#F6F7F5] text-[#1B5E3A]">
                          <Icon className="h-3.5 w-3.5" />
                        </span>
                        <span className="min-w-0 break-words">
                          {nilai || "-"}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Tombol Aksi Foto */}
                <div className="space-y-2 pt-5">
                  <button
                    type="button"
                    onClick={() => fileRef.current && fileRef.current.click()}
                    className="inline-flex h-9 w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3.5 text-xs font-bold text-[#111827] transition hover:bg-gray-50"
                  >
                    <Camera className="h-3.5 w-3.5 text-[#1B5E3A]" />
                    <span>Ubah Foto Profil</span>
                  </button>
                  <button
                    type="button"
                    disabled={!akun.foto}
                    onClick={hapusFoto}
                    className={
                      "inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-xl border px-3.5 text-xs font-bold transition " +
                      (akun.foto
                        ? "cursor-pointer border-rose-200 bg-white text-rose-600 hover:bg-rose-50"
                        : "cursor-not-allowed border-gray-200/80 bg-[#F6F7F5]/60 text-gray-400")
                    }
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Hapus Foto</span>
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
                  <p className="pt-0.5 text-[11px] text-gray-400">
                    JPG/PNG, maksimal 5 MB (dikompres otomatis)
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* PANEL KONTEN KANAN */}
          <div className="min-w-0">
            <div
              className={
                "flex min-w-0 flex-col rounded-2xl border border-gray-200/80 bg-white p-5 sm:p-6 " +
                (rataBiodata && tinggiKiri ? "lg:min-h-[var(--tinggi-kiri)]" : "")
              }
            >
              {/* Segmented Tab Bar */}
              <div
                className="grid grid-cols-3 gap-1.5 rounded-xl bg-[#F6F7F5] p-1.5"
                role="tablist"
              >
                {TABS.map(([key, label, Icon]) => {
                  const aktifTab = tab === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      role="tab"
                      aria-selected={aktifTab}
                      onClick={() => setTab(key)}
                      className={
                        "flex cursor-pointer items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-xs leading-tight transition " +
                        (aktifTab
                          ? "bg-white font-bold text-[#1B5E3A] shadow-2xs ring-1 ring-gray-200/70"
                          : "font-semibold text-gray-500 hover:text-[#111827]")
                      }
                    >
                      <Icon className="hidden h-3.5 w-3.5 sm:block" />
                      <span>{label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Isi Tab */}
              <div
                className={
                  rataBiodata
                    ? "flex flex-1 flex-col justify-between gap-4 pt-5"
                    : "pt-5"
                }
              >
                {tab === "biodata" && (
                  <>
                    <div className="grid gap-3.5 sm:grid-cols-2">
                      <Kotak icon={User} label="Nama Lengkap" warna="green">
                        {akun.nama}
                      </Kotak>
                      <Kotak icon={IdCard} label="NIP" warna="sky">
                        <span className="tabular-nums">{akun.nip}</span>
                      </Kotak>
                      <Kotak
                        icon={BookOpen}
                        label="Bidang / Mapel"
                        warna="green"
                      >
                        {akun.mapel}
                      </Kotak>
                      <Kotak
                        icon={Mail}
                        label="Email (dikelola admin)"
                        warna="slate"
                        aksi={
                          <span
                            title="Dikelola oleh Admin Sekolah"
                            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-gray-300"
                          >
                            <Lock className="h-3.5 w-3.5" />
                          </span>
                        }
                      >
                        {akun.email}
                      </Kotak>
                      <div className="sm:col-span-2">
                        <Kotak
                          icon={Phone}
                          label="No. WhatsApp"
                          warna="yellow"
                          aksi={
                            <button
                              type="button"
                              onClick={bukaEdit}
                              aria-label="Ubah nomor WhatsApp"
                              className="inline-flex h-8 shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-gray-200/90 bg-white px-2.5 text-[11px] font-bold text-[#1B5E3A] shadow-2xs transition hover:bg-[#1B5E3A]/5"
                            >
                              <SquarePen className="h-3.5 w-3.5" />
                              <span>Ubah</span>
                            </button>
                          }
                        >
                          {akun.telp}
                        </Kotak>
                      </div>
                    </div>

                    {/* Banner Info Kuning Seragam */}
                    <div
                      role="status"
                      className="flex items-start gap-2.5 rounded-xl border border-[#F5E000]/70 bg-[#F5E000]/15 px-4 py-3 text-xs leading-relaxed text-gray-700"
                    >
                      <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
                      <p className="font-medium">
                        Hanya <strong className="font-bold text-[#111827]">nomor WhatsApp</strong> dan foto profil yang dapat diubah mandiri. Nama, NIP, bidang/mapel, serta email dikelola oleh Admin Sekolah.
                      </p>
                    </div>

                    {/* Ringkasan Bimbingan Aktif */}
                    <div className="rounded-2xl border border-[#1B5E3A]/15 bg-[#1B5E3A]/[0.04] p-4">
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="text-xs font-bold text-[#111827]">
                              Ringkasan Bimbingan Aktif
                            </p>
                            <span className="rounded-full bg-[#1B5E3A]/12 px-2.5 py-0.5 text-[10px] font-bold text-[#1B5E3A]">
                              {aktif.length} Siswa Aktif
                            </span>
                          </div>
                          <p className="mt-1 text-[11px] font-medium text-gray-600">
                            {daftarPerusahaan.length > 0
                              ? "Penempatan di: " + daftarPerusahaan.join(", ")
                              : "Belum ada penempatan perusahaan aktif."}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setTab("siswa")}
                          className="inline-flex h-9 shrink-0 cursor-pointer items-center justify-center gap-1.5 self-start rounded-xl border border-[#1B5E3A]/20 bg-white px-3.5 text-xs font-bold text-[#1B5E3A] shadow-2xs transition hover:bg-[#1B5E3A] hover:text-white sm:self-center"
                        >
                          <span>Lihat Siswa Bimbingan</span>
                          <ArrowRight className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </>
                )}

                {tab === "siswa" && <TabSiswa daftar={aktif} />}

                {tab === "keamanan" && (
                  <div className="grid items-start gap-5 md:grid-cols-[minmax(0,1fr)_250px]">
                    <div className="max-w-sm">
                      <GantiPasswordForm
                        onDone={() => showToast("Password berhasil diganti.")}
                      />
                    </div>
                    <div className="rounded-2xl border border-gray-200/70 bg-[#F6F7F5]/75 p-4">
                      <p className="flex items-center gap-2 text-xs font-bold text-[#111827]">
                        <ShieldCheck className="h-4 w-4 text-[#1B5E3A]" />
                        <span>Tips Password Aman</span>
                      </p>
                      <ul className="mt-2.5 list-disc space-y-1.5 pl-4 text-[11px] font-medium text-gray-600">
                        <li>Minimal 8 karakter</li>
                        <li>Gabungkan huruf besar, kecil, dan angka</li>
                        <li>Hindari menggunakan tanggal lahir</li>
                        <li>Jangan bagikan akun ke siapa pun</li>
                      </ul>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* MODAL UBAH NOMOR WHATSAPP */}
      {edit && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => setEdit(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-gray-200 bg-white p-6 shadow-xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-2 border-b border-gray-100 pb-3">
              <div>
                <h3 className="text-base font-bold text-[#111827]">
                  Ubah No. WhatsApp
                </h3>
                <p className="mt-0.5 text-xs text-gray-500">
                  Nomor aktif digunakan untuk koordinasi PKL dengan siswa &amp;
                  mentor.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEdit(false)}
                className="cursor-pointer rounded-lg p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form
              id="form-profil-guru"
              onSubmit={simpanEdit}
              className="space-y-4"
            >
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-[#111827]">
                  Nomor WhatsApp
                </label>
                <input
                  type="tel"
                  inputMode="numeric"
                  className="h-10 w-full rounded-xl border border-gray-200 bg-[#F6F7F5]/60 px-3.5 text-xs font-bold text-[#111827] transition focus:border-[#1B5E3A] focus:bg-white focus:outline-none"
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
                />
                {galat && (
                  <p className="text-[11px] font-semibold text-rose-600">
                    {galat}
                  </p>
                )}
              </div>

              <div className="flex items-center justify-end gap-2 border-t border-gray-100 pt-3">
                <button
                  type="button"
                  onClick={() => setEdit(false)}
                  className="h-10 xl:h-9 cursor-pointer rounded-xl border border-gray-200 bg-white px-4 text-xs font-semibold text-gray-700 hover:bg-gray-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={savingTelp}
                  className="inline-flex h-10 xl:h-9 cursor-pointer items-center justify-center rounded-xl bg-[#1B5E3A] px-4 text-xs font-bold text-white shadow-2xs transition hover:bg-[#154A2E] disabled:opacity-50"
                >
                  {savingTelp ? "Menyimpan..." : "Simpan Nomor"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </GuruLayout>
  );
}
