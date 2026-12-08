import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowRight, BookOpen, Building2, Camera, ExternalLink, IdCard, Lock, Mail,
  MapPin, MessageCircle, Palette, Phone, ShieldCheck, SquarePen, Trash2, User,
} from "lucide-react";
import { Link } from "../../../utils/router";
import { getGuruSession } from "../../../utils/guruAuth";
import { api } from "../../../utils/api";
import { getToken, setSession } from "../../../utils/auth";
import { fmtTanggal, getSiswaGuru } from "../../../utils/guruData";
import GantiPasswordForm from "../../guru/GantiPasswordForm";
import { btnCls, Button, Card, EmptyState, Field, inputCls, Modal, useGuruToast } from "../../guru/ui";
import GuruLayout from "../../layout/GuruLayout";

// Sesuaikan jumlah "../" jika folder assets kamu berada di lokasi lain (misal "../../assets/footersmk.png")
const SAMPUL_SMK = new URL("../../../assets/footersmk.png", import.meta.url).href;

const TABS = [
  ["biodata", "Biodata", User],
  ["siswa", "Siswa Bimbingan", Building2],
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
  String(nama || "")
    .split(" ")
    .filter((k) => k && !/\.$|^(Ibu|Bpk)$/.test(k))
    .slice(0, 2)
    .map((k) => k[0])
    .join("")
    .toUpperCase();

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

const linkWa = (telp) => "https://wa.me/" + String(telp).replace(/\D/g, "").replace(/^0/, "62");
const kunci = (id) => "guru_profil_ubah_" + id;
const baca = (id) => {
  try { return JSON.parse(localStorage.getItem(kunci(id))) || {}; } catch { return {}; }
};

function Kotak({ icon: Icon, label, warna = "emerald", aksi, children }) {
  return (
    <div className="flex min-w-0 items-center gap-3 rounded-2xl bg-slate-50 p-3.5">
      <span className={"flex h-10 w-10 shrink-0 items-center justify-center rounded-xl " + IKON[warna]}>
        <Icon className="h-5 w-5" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[11px] font-medium text-slate-400">{label}</p>
        <p className="mt-0.5 break-words text-xs font-semibold text-slate-800">{children || "-"}</p>
      </div>
      {aksi}
    </div>
  );
}

function TabSiswa({ daftar }) {
  const perusahaan = [...new Set(daftar.map((s) => s.perusahaan.nama))];
  const [pilih, setPilih] = useState(perusahaan[0]);
  if (!perusahaan.length) {
    return <EmptyState title="Belum ada siswa aktif" desc="Siswa yang ditetapkan admin akan tampil di sini." />;
  }
  const siswa = daftar.filter((s) => s.perusahaan.nama === pilih);
  const info = (siswa[0] || daftar[0]).perusahaan;
  const mentor = [...new Map(siswa.map((s) => [s.mentor.nama, s.mentor])).values()];
  const cariPeta = encodeURIComponent([info.nama, info.alamat].filter(Boolean).join(", "));

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {perusahaan.map((nama) => (
          <button
            key={nama}
            type="button"
            onClick={() => setPilih(nama)}
            className={"cursor-pointer rounded-full px-4 py-1.5 text-xs font-semibold transition " + (pilih === nama
              ? "bg-emerald-700 text-white"
              : "bg-slate-100 text-slate-600 hover:bg-slate-200")}
          >
            {nama}
          </button>
        ))}
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <Kotak icon={User} label="Pembimbing Lapangan (Mentor)" warna="sky">{mentor.map((m) => m.nama).join(", ")}</Kotak>
        <Kotak icon={MapPin} label="Alamat Perusahaan" warna="amber">{info.alamat}</Kotak>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
        <a
          href={"https://www.google.com/maps/search/?api=1&query=" + cariPeta}
          target="_blank" rel="noreferrer"
          className={btnCls("secondary")}
        >
          <ExternalLink className="h-4 w-4" /> Buka di Google Maps
        </a>
        {mentor.filter((m) => m.telp).map((m) => (
          <a key={m.nama} href={linkWa(m.telp)} target="_blank" rel="noreferrer" className={btnCls("primary")}>
            <MessageCircle className="h-4 w-4" /> Chat {m.nama}
          </a>
        ))}
      </div>

      {info.alamat && (
        <iframe
          title={"Peta " + info.nama}
          src={"https://maps.google.com/maps?output=embed&q=" + cariPeta}
          loading="lazy"
          className="h-56 w-full rounded-2xl border border-slate-100"
        />
      )}

      <div className="rounded-2xl bg-emerald-50 p-4">
        <p className="mb-3 text-xs font-bold text-emerald-800">Progres PKL siswa</p>
        <div className="space-y-2">
          {siswa.map((s) => {
            const p = persen(s.periode);
            return (
              <Link key={s.id} to={"/guru/siswa/" + s.id} className="block rounded-xl bg-white p-3 transition hover:bg-slate-50">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="break-words text-xs font-bold text-slate-800">{s.nama}</p>
                    <p className="text-[11px] font-medium text-slate-400">
                      {s.kelas} &bull; {fmtTanggal(s.periode.mulai)} - {fmtTanggal(s.periode.selesai)}
                    </p>
                  </div>
                  {p !== null && <span className="text-xs font-bold text-emerald-700">{p}%</span>}
                </div>
                {p !== null && (
                  <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-100">
                    <div className="h-full rounded-full bg-emerald-500" style={{ width: p + "%" }} />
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
  // Hanya foto, WhatsApp, dan warna sampul yang boleh diubah guru. Email dikelola admin.
  const rawTelp = ubah.telp ?? akun0.telp;
  const telpTampil = String(rawTelp || "").replace(/\D/g, "").replace(/^(62|0)/, "") ? formatWaOtomatis(rawTelp).trim() : "";
  const akun = { ...akun0, foto: ubah.foto !== undefined ? ubah.foto : akun0.foto, telp: telpTampil };
  const tema = ubah.tema || TEMA[0];
  const aktif = useMemo(() => getSiswaGuru(akun0.id).filter((s) => s.status === "Aktif"), [akun0.id]);
  const daftarPerusahaan = useMemo(() => [...new Set(aktif.map((s) => s.perusahaan.nama))], [aktif]);
  const [tab, setTab] = useState("biodata");
  const [edit, setEdit] = useState(false);
  const [palet, setPalet] = useState(false);
  const [telp, setTelp] = useState("");
  const [galat, setGalat] = useState("");
  const [savingTelp, setSavingTelp] = useState(false);
  const [tinggiKiri, setTinggiKiri] = useState(0);
  const fileRef = useRef(null);
  const kiriRef = useRef(null);
  const { show, node } = useGuruToast();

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
      show("Penyimpanan browser penuh, coba foto yang lebih kecil.", "error");
      return false;
    }
    setUbah(n);
    return true;
  };

  const pilihFoto = async (file) => {
    if (!file) return;
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return show("Format foto harus JPG atau PNG.", "error");
    if (file.size > 5 * 1024 * 1024) return show("Ukuran foto maksimal 5 MB.", "error");
    const token = getToken();
    if (token && !token.endsWith(".dev")) {
      const fd = new FormData();
      fd.append("avatar", file);
      const res = await api("/api/v1/profile/avatar", { method: "POST", body: fd });
      if (!res?.ok || !res.data?.data) return show(res?.data?.message || "Gagal mengunggah foto profil.", "error");
      setSession(token, res.data.data);
      const nextUbah = { ...ubah };
      delete nextUbah.foto;
      try { localStorage.setItem(kunci(akun0.id), JSON.stringify(nextUbah)); } catch {}
      setUbah(nextUbah);
      return show("Foto profil diperbarui.");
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
        if (simpan({ foto: c.toDataURL("image/jpeg", 0.82) })) show("Foto profil diperbarui.");
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  };

  const hapusFoto = async () => {
    const token = getToken();
    if (token && !token.endsWith(".dev")) {
      const res = await api("/api/v1/profile/avatar", { method: "DELETE" });
      if (!res?.ok || !res.data?.data) return show(res?.data?.message || "Gagal menghapus foto profil.", "error");
      setSession(token, res.data.data);
    }
    const n = { ...ubah };
    delete n.foto;
    try { localStorage.setItem(kunci(akun0.id), JSON.stringify(n)); } catch {}
    setUbah(n);
    show("Foto profil dihapus.");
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
      return setGalat("Masukkan nomor WhatsApp yang valid (8-13 digit setelah +62).");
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
          return setGalat(res.data?.message || "Gagal menyimpan nomor WhatsApp ke server.");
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
      show("Nomor WhatsApp diperbarui.");
    }
  };

  const rataBiodata = tab === "biodata";

  return (
    <GuruLayout title="Profil Guru" subtitle="Pengaturan akun guru pembimbing dan data bimbingan" hideProfile>
      <div className="space-y-4 sm:space-y-6">
        <div className="relative min-h-[120px] overflow-hidden rounded-2xl border border-slate-200/80 bg-gradient-to-r from-white via-emerald-50/50 to-emerald-100/60 shadow-2xs sm:min-h-[126px] sm:rounded-3xl">
          <img
            src={SAMPUL_SMK}
            alt="Ilustrasi SMK Negeri 2 Pekanbaru dan siswa"
            style={{
              maskImage: "linear-gradient(to left, rgba(0,0,0,1) 66%, rgba(0,0,0,0) 100%)",
              WebkitMaskImage: "linear-gradient(to left, rgba(0,0,0,1) 66%, rgba(0,0,0,0) 100%)",
            }}
            className="pointer-events-none absolute bottom-0 right-0 h-24 w-auto max-w-[44%] object-contain object-right-bottom opacity-90 sm:h-36 sm:max-w-[52%] sm:opacity-100"
          />
          <div className="pointer-events-none absolute inset-y-0 left-0 w-[64%] bg-gradient-to-r from-white via-white/95 to-transparent sm:w-3/5 sm:from-white sm:via-emerald-50/40" />

          <div className="relative px-4 py-4 sm:px-7 sm:py-6">
            <div className="min-w-0 max-w-[58%] sm:max-w-xl">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100/90 px-2.5 py-1 text-[10px] font-semibold text-emerald-800 sm:gap-2 sm:px-3 sm:text-[11px]">
                <User className="h-3 w-3 shrink-0 sm:h-3.5 sm:w-3.5" />
                <span className="truncate">Guru Pembimbing PKL Sekolah</span>
              </div>
              <h1 className="mt-2 text-lg font-extrabold tracking-tight text-slate-900 sm:mt-2.5 sm:text-2xl">
                Akun &amp; Profil Guru
              </h1>
              <p className="mt-1 text-[11px] font-medium leading-snug text-slate-600 sm:text-sm">
                Kelola identitas, kontak, ringkasan bimbingan siswa, dan keamanan akun.
              </p>
            </div>
          </div>
        </div>

        <div
          style={tinggiKiri ? { "--tinggi-kiri": tinggiKiri + "px" } : undefined}
          className="grid gap-4 sm:gap-6 lg:grid-cols-[320px_minmax(0,1fr)] lg:items-stretch"
        >
          <div ref={kiriRef} className="flex flex-col">
            <div className="relative flex flex-1 flex-col rounded-2xl border border-slate-200/80 bg-white shadow-2xs sm:rounded-3xl">
              <div
                className="relative h-28 overflow-hidden rounded-t-2xl sm:rounded-t-3xl"
                style={{ background: "linear-gradient(120deg, " + tema.a + ", " + tema.b + ")" }}
              >
                <div
                  className="absolute inset-0"
                  style={{ backgroundImage: "radial-gradient(rgba(255,255,255,.18) 1px, transparent 1px)", backgroundSize: "16px 16px" }}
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
                <div className="absolute right-3 top-14 z-30 w-60 rounded-2xl border border-slate-200 bg-white p-3">
                  <p className="mb-2 text-[11px] font-semibold text-slate-500">Warna sampul</p>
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
                          className={"h-8 w-8 cursor-pointer rounded-full transition " + (dipakai ? "ring-2 ring-slate-800 ring-offset-2" : "hover:scale-110")}
                          style={{ background: "linear-gradient(120deg, " + t.a + ", " + t.b + ")" }}
                        />
                      );
                    })}
                    <label title="Warna sendiri" className="relative h-8 w-8 cursor-pointer overflow-hidden rounded-full border border-dashed border-slate-300 bg-slate-50 text-center text-xs leading-8 text-slate-500">
                      +
                      <input
                        type="color"
                        value={/^#[0-9a-f]{6}$/i.test(tema.a) ? tema.a : "#047857"}
                        onChange={(e) => simpan({ tema: { a: e.target.value, b: e.target.value } })}
                        className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                      />
                    </label>
                  </div>
                  <button type="button" onClick={() => setPalet(false)} className="mt-3 w-full cursor-pointer rounded-lg bg-slate-100 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-200">
                    Selesai
                  </button>
                </div>
              )}

              <div className="flex flex-1 flex-col justify-between px-4 pb-5 text-center sm:px-6 sm:pb-6">
                <div>
                <div className="relative z-10 -mt-14 flex justify-center">
                  <div className="relative">
                    <div className="flex h-28 w-28 items-center justify-center overflow-hidden rounded-full bg-emerald-50 text-3xl font-bold text-emerald-700 ring-4 ring-white">
                      {akun.foto ? <img src={akun.foto} alt={akun.nama} className="h-full w-full object-cover" /> : inisial(akun.nama)}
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

                <h2 className="mt-3 break-words text-base font-bold text-slate-900">{akun.nama}</h2>
                <p className="mt-2 inline-block self-center rounded-full bg-emerald-50 px-3.5 py-1 text-xs font-semibold text-emerald-700">
                  Guru Pembimbing
                </p>
                <p className="mt-2 text-xs font-medium text-slate-500">NIP: {akun.nip || "-"}</p>

                <ul className="mt-4 space-y-2 border-t border-slate-100 pt-4 text-left">
                  {[
                    [BookOpen, akun.mapel],
                    [Phone, akun.telp],
                    [Mail, akun.email],
                  ].map(([Icon, nilai], i) => (
                    <li key={i} className="flex items-start gap-2.5 text-xs font-medium text-slate-600">
                      <Icon className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
                      <span className="min-w-0 break-words">{nilai || "-"}</span>
                    </li>
                  ))}
                </ul>
                </div>

                <div className="space-y-2 pt-4">
                  <Button variant="secondary" className="w-full" onClick={() => fileRef.current && fileRef.current.click()}>
                    <Camera className="h-4 w-4" /> Ubah Foto Profil
                  </Button>
                  <Button
                    variant="secondary"
                    disabled={!akun.foto}
                    onClick={hapusFoto}
                    className={"w-full " + (akun.foto
                      ? "!border-rose-200 !text-rose-600 hover:!bg-rose-50 hover:!border-rose-300"
                      : "cursor-not-allowed opacity-50")}
                  >
                    <Trash2 className="h-4 w-4" /> Hapus Foto
                  </Button>
                  <input
                    ref={fileRef}
                    type="file"
                    accept="image/png,image/jpeg"
                    className="hidden"
                    onChange={(e) => { pilihFoto(e.target.files[0]); e.target.value = ""; }}
                  />
                  <p className="text-[11px] font-medium text-slate-400">JPG/PNG, maksimal 5 MB (dikompres otomatis)</p>
                </div>
              </div>
            </div>
          </div>

          <div className="min-w-0">
            <Card className={"flex min-w-0 flex-col p-4 sm:p-6 " + (rataBiodata && tinggiKiri ? "lg:min-h-[var(--tinggi-kiri)]" : "")}>
              <div className="grid grid-cols-3 gap-1 rounded-2xl bg-slate-100 p-1.5" role="tablist">
                {TABS.map(([key, label, Icon]) => (
                  <button
                    key={key}
                    type="button"
                    role="tab"
                    aria-selected={tab === key}
                    onClick={() => setTab(key)}
                    className={"flex cursor-pointer items-center justify-center gap-1.5 rounded-xl px-1 py-2.5 text-xs font-semibold leading-tight transition " + (tab === key
                      ? "bg-white text-emerald-700"
                      : "text-slate-500 hover:text-slate-700")}
                  >
                    <Icon className="hidden h-4 w-4 sm:block" /> {label}
                  </button>
                ))}
              </div>

              <div className={rataBiodata ? "flex flex-1 flex-col justify-between gap-3 pt-4" : "pt-5"}>
                {tab === "biodata" && (
                  <>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <Kotak icon={User} label="Nama Lengkap" warna="emerald">{akun.nama}</Kotak>
                      <Kotak icon={IdCard} label="NIP" warna="sky">{akun.nip}</Kotak>
                      <Kotak icon={BookOpen} label="Bidang / Mapel" warna="emerald">{akun.mapel}</Kotak>
                      <Kotak
                        icon={Mail}
                        label="Email (dikelola admin)"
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
                          <button type="button" onClick={bukaEdit} aria-label="Ubah nomor WhatsApp" className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-emerald-700 transition hover:bg-emerald-50">
                            <SquarePen className="h-4 w-4" />
                          </button>
                        }
                      >
                        {akun.telp}
                      </Kotak>
                    </div>

                    <p className="rounded-2xl border border-slate-100 p-4 text-xs font-medium leading-relaxed text-slate-500">
                      Hanya nomor WhatsApp yang bisa kamu ubah sendiri. Nama, NIP, mapel, dan email dikelola admin sekolah, hubungi admin jika ada yang perlu dikoreksi.
                    </p>

                    <div className="rounded-2xl bg-gradient-to-br from-emerald-50/90 via-slate-50 to-teal-50/70 p-4 ring-1 ring-emerald-100/80">
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                          <p className="text-xs font-bold text-slate-800">Ringkasan Bimbingan Aktif</p>
                          <p className="mt-0.5 text-[11px] font-medium text-slate-500">
                            {daftarPerusahaan.length > 0
                              ? "Penempatan di: " + daftarPerusahaan.join(", ")
                              : "Belum ada penempatan perusahaan aktif."}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setTab("siswa")}
                          className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 self-start rounded-xl bg-white px-3.5 py-2 text-xs font-semibold text-emerald-700 shadow-2xs ring-1 ring-emerald-200/70 transition hover:bg-emerald-50 sm:self-center"
                        >
                          Lihat Siswa Bimbingan <ArrowRight className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </>
                )}
                {tab === "siswa" && <TabSiswa daftar={aktif} />}
                {tab === "keamanan" && (
                  <div className="grid items-start gap-5 md:grid-cols-[minmax(0,1fr)_260px]">
                    <div className="max-w-sm"><GantiPasswordForm onDone={() => show("Kata sandi berhasil diganti.")} /></div>
                    <div className="rounded-2xl bg-slate-50 p-4">
                      <p className="flex items-center gap-2 text-xs font-bold text-slate-700"><ShieldCheck className="h-4 w-4 text-emerald-700" /> Tips kata sandi aman</p>
                      <ul className="mt-2 list-disc space-y-1 pl-4 text-xs font-medium text-slate-500">
                        <li>Minimal 8 karakter</li>
                        <li>Gabungkan huruf dan angka</li>
                        <li>Jangan pakai tanggal lahir</li>
                        <li>Jangan dibagikan ke siapa pun</li>
                      </ul>
                    </div>
                  </div>
                )}
              </div>
            </Card>
          </div>
        </div>
      </div>

      <Modal
        open={edit}
        title="Ubah No. WhatsApp"
        onClose={() => setEdit(false)}
        footer={
          <>
            <Button variant="secondary" onClick={() => setEdit(false)}>Batal</Button>
            <Button type="submit" form="form-profil-guru">Simpan</Button>
          </>
        }
      >
        <form id="form-profil-guru" onSubmit={simpanEdit} className="space-y-4">
          <Field
            label="No. WhatsApp"
            error={galat}
>
            <input
              type="tel"
              inputMode="numeric"
              className={inputCls}
              value={telp}
              onChange={(e) => setTelp(formatWaOtomatis(e.target.value))}
              onKeyDown={(e) => {
                if (e.key === "Backspace" && telp.trim() === "+62") {
                  e.preventDefault();
                }
              }}
            />
          </Field>
        </form>
      </Modal>

      {node}
    </GuruLayout>
  );
}
