import { useMemo, useRef, useState } from "react";
import {
  AlertTriangle, BookOpen, Building2, Camera, ExternalLink, FileText, IdCard, Mail,
  MapPin, MessageCircle, Palette, Pencil, Phone, ShieldCheck, Trash2, User, Users, X,
} from "lucide-react";
import { Link } from "../../../utils/router";
import { getGuruSession } from "../../../utils/guruAuth";
import { fmtTanggal, getSiswaGuru, ringkasanGuru } from "../../../utils/guruData";
import GantiPasswordForm from "../../guru/GantiPasswordForm";
import { EmptyState, useGuruToast } from "../../guru/ui";
import GuruLayout from "../../layout/GuruLayout";

const TABS = [
  ["biodata", "Biodata", User],
  ["siswa", "Siswa Bimbingan", Building2],
  ["keamanan", "Keamanan", ShieldCheck],
];

const TEMA = [
  { nama: "Emerald", a: "#059669", b: "#10b981" },
  { nama: "Sage", a: "#0d9488", b: "#34d399" },
  { nama: "Mint", a: "#047857", b: "#14b8a6" },
  { nama: "Forest", a: "#15803d", b: "#22c55e" },
  { nama: "Slate", a: "#334155", b: "#64748b" },
  { nama: "Olive", a: "#3f6212", b: "#65a30d" },
];

const IKON = {
  emerald: "bg-emerald-50 text-emerald-600",
  soft: "bg-slate-100 text-slate-600",
  amber: "bg-amber-50 text-amber-600",
};

const inisial = (nama) => {
  const bersih = String(nama || "")
    .replace(/,.*$/, "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (bersih.length >= 2) return (bersih[0][0] + bersih[1][0]).toUpperCase();
  return (bersih[0] || "G").slice(0, 2).toUpperCase();
};

const persen = (periode) => {
  const a = new Date(periode?.mulai).getTime();
  const b = new Date(periode?.selesai).getTime();
  if (!(b > a)) return null;
  return Math.round(Math.min(1, Math.max(0, (Date.now() - a) / (b - a))) * 100);
};

const linkWa = (telp) => "https://wa.me/" + String(telp).replace(/\D/g, "").replace(/^0/, "62");
const kunci = (id) => "guru_profil_ubah_" + id;
const baca = (id) => {
  try { return JSON.parse(localStorage.getItem(kunci(id))) || {}; } catch { return {}; }
};

function Tile({ icon: Icon, label, warna = "emerald", children }) {
  return (
    <div className="flex min-w-0 items-center gap-3.5 rounded-2xl border border-slate-100 bg-slate-50/70 p-4 transition hover:border-emerald-200 hover:bg-white">
      <span className={"flex h-10 w-10 shrink-0 items-center justify-center rounded-xl " + IKON[warna]}>
        <Icon className="h-[18px] w-[18px]" />
      </span>
      <div className="min-w-0">
        <p className="text-[11px] font-medium text-slate-400">{label}</p>
        <p className="mt-0.5 break-words text-xs font-bold text-slate-800">{children || "-"}</p>
      </div>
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
            className={"rounded-full px-4 py-1.5 text-xs font-bold transition cursor-pointer " + (pilih === nama
              ? "bg-emerald-600 text-white shadow-xs"
              : "bg-slate-100 text-slate-600 hover:bg-slate-200")}
          >
            {nama}
          </button>
        ))}
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <Tile icon={User} label="Pembimbing Lapangan" warna="emerald">{mentor.map((m) => m.nama).join(", ")}</Tile>
        <Tile icon={MapPin} label="Alamat Perusahaan" warna="soft">{info.alamat}</Tile>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
        <a
          href={"https://www.google.com/maps/search/?api=1&query=" + cariPeta}
          target="_blank" rel="noreferrer"
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 transition hover:bg-slate-50"
        >
          <ExternalLink className="h-4 w-4 text-slate-500" /> Buka di Google Maps
        </a>
        {mentor.filter((m) => m.telp).map((m) => (
          <a
            key={m.nama}
            href={linkWa(m.telp)}
            target="_blank" rel="noreferrer"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white transition hover:bg-emerald-700"
          >
            <MessageCircle className="h-4 w-4" /> Chat {m.nama}
          </a>
        ))}
      </div>

      {info.alamat && (
        <iframe
          title={"Peta " + info.nama}
          src={"https://maps.google.com/maps?output=embed&q=" + cariPeta}
          loading="lazy"
          className="h-56 w-full rounded-2xl border border-slate-200"
        />
      )}

      <div className="rounded-2xl border border-slate-100 bg-slate-50/70 p-4">
        <p className="mb-3 text-xs font-bold text-slate-600">Progres PKL siswa</p>
        <div className="space-y-2.5">
          {siswa.map((s) => {
            const p = persen(s.periode);
            return (
              <Link key={s.id} to={"/guru/siswa/" + s.id} className="block rounded-xl border border-slate-200/80 bg-white p-3.5 transition hover:border-emerald-300">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="break-words text-sm font-bold text-slate-800">{s.nama}</p>
                    <p className="mt-0.5 text-[11px] font-medium text-slate-400">
                      {s.kelas} &bull; {fmtTanggal(s.periode.mulai)} - {fmtTanggal(s.periode.selesai)}
                    </p>
                  </div>
                  {p !== null && (
                    <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                      {p}%
                    </span>
                  )}
                </div>
                {p !== null && (
                  <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-slate-100">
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
  const akun = { ...akun0, ...ubah };
  const tema = akun.tema || TEMA[0];
  const aktif = useMemo(() => getSiswaGuru(akun0.id).filter((s) => s.status === "Aktif"), [akun0.id]);
  const data = useMemo(() => ringkasanGuru(akun0.id), [akun0.id]);
  const [tab, setTab] = useState("biodata");
  const [edit, setEdit] = useState(false);
  const [palet, setPalet] = useState(false);
  const [draft, setDraft] = useState({ email: "", telp: "" });
  const [galat, setGalat] = useState("");
  const fileRef = useRef(null);
  const { show, node } = useGuruToast();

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

  const pilihFoto = (file) => {
    if (!file) return;
    if (!/^image\/(jpeg|png)$/.test(file.type)) return show("Format foto harus JPG atau PNG.", "error");
    if (file.size > 5 * 1024 * 1024) return show("Ukuran foto maksimal 5 MB.", "error");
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

  const hapusFoto = () => {
    const n = { ...ubah };
    delete n.foto;
    try { localStorage.setItem(kunci(akun0.id), JSON.stringify(n)); } catch { /* abaikan */ }
    setUbah(n);
    show("Foto profil dihapus.");
  };

  const bukaEdit = () => {
    setDraft({ email: akun.email || "", telp: akun.telp || "" });
    setGalat("");
    setEdit(true);
  };

  const simpanEdit = () => {
    const digit = draft.telp.replace(/\D/g, "");
    if (draft.telp && (digit.length < 9 || digit.length > 15)) return setGalat("Nomor WhatsApp harus 9-15 angka.");
    if (draft.email && !/^\S+@\S+\.\S+$/.test(draft.email)) return setGalat("Format email belum benar.");
    if (simpan({ email: draft.email.trim(), telp: draft.telp.trim() })) {
      setEdit(false);
      show("Profil berhasil diperbarui.");
    }
  };

  const ringkas = [
    ["Siswa aktif", data.siswaAktif, "/guru/siswa", Users, "emerald"],
    ["Perusahaan", new Set(aktif.map((s) => s.perusahaan.nama)).size, "/guru/siswa", Building2, "emerald"],
    ["Perlu perhatian", data.perhatian.length, "/guru/dashboard", AlertTriangle, "amber"],
    ["Laporan baru", data.laporanBaru, "/guru/laporan", FileText, "emerald"],
  ];

  const tombolBanner = "inline-flex items-center gap-2 rounded-xl bg-white/95 px-3.5 py-2 text-xs font-bold text-slate-700 shadow-xs backdrop-blur-xs transition hover:bg-white cursor-pointer";

  return (
    <GuruLayout
      title="Profil Saya"
      subtitle="Kelola informasi kontak, siswa bimbingan, dan keamanan akun guru."
      hideProfile
    >
      <div className="mx-auto max-w-5xl space-y-5">
        {/* Kartu Banner + Avatar + Nama (posisinya sudah diperbaiki agar tidak kepotong) */}
        <div className="relative rounded-3xl border border-slate-100 bg-white shadow-xs">
          <div
            className="relative h-32 overflow-hidden rounded-t-3xl sm:h-40"
            style={{ background: "linear-gradient(135deg, " + tema.a + " 0%, " + tema.b + " 100%)" }}
          >
            <div
              className="absolute inset-0 opacity-40"
              style={{ backgroundImage: "radial-gradient(rgba(255,255,255,0.28) 1px, transparent 1px)", backgroundSize: "16px 16px" }}
            />
          </div>

          <div className="absolute right-4 top-4 z-10 flex gap-2">
            <button type="button" onClick={() => setPalet((v) => !v)} className={tombolBanner}>
              <Palette className="h-4 w-4 text-emerald-600" /> Warna
            </button>
            <button type="button" onClick={bukaEdit} className={tombolBanner}>
              <Pencil className="h-4 w-4 text-emerald-600" /> Ubah Profil
            </button>
          </div>

          {palet && (
            <div className="absolute right-4 top-16 z-20 w-64 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-lg">
              <p className="mb-2.5 text-[11px] font-bold text-slate-500">Pilih warna sampul</p>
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
                      className={"h-8 w-8 rounded-full transition cursor-pointer " + (dipakai ? "ring-2 ring-emerald-600 ring-offset-2" : "hover:scale-110")}
                      style={{ background: "linear-gradient(135deg, " + t.a + ", " + t.b + ")" }}
                    />
                  );
                })}
                <label title="Warna sendiri" className="relative h-8 w-8 cursor-pointer overflow-hidden rounded-full border border-dashed border-slate-300 bg-slate-50 text-center text-xs font-bold leading-8 text-slate-500">
                  +
                  <input
                    type="color"
                    value={tema.a}
                    onChange={(e) => simpan({ tema: { a: e.target.value, b: e.target.value } })}
                    className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                  />
                </label>
              </div>
              <button type="button" onClick={() => setPalet(false)} className="mt-3 w-full rounded-xl bg-slate-100 py-1.5 text-xs font-bold text-slate-600 hover:bg-slate-200 cursor-pointer">
                Selesai
              </button>
            </div>
          )}

          <div className="px-5 pb-6 sm:px-8">
            <div className="flex flex-col items-center gap-3 sm:flex-row sm:items-end sm:gap-5">
              {/* Hanya foto avatar yang ditarik naik ke atas banner */}
              <div className="relative -mt-12 shrink-0 sm:-mt-14">
                <div className="flex h-24 w-24 items-center justify-center overflow-hidden rounded-full bg-emerald-50 text-2xl font-bold text-emerald-700 ring-4 ring-white shadow-sm sm:h-28 sm:w-28">
                  {akun.foto ? <img src={akun.foto} alt={akun.nama} className="h-full w-full object-cover" /> : inisial(akun.nama)}
                </div>
                <button
                  type="button"
                  onClick={() => fileRef.current && fileRef.current.click()}
                  aria-label="Ubah foto profil"
                  className="absolute bottom-0.5 right-0.5 flex h-8 w-8 items-center justify-center rounded-full bg-emerald-600 text-white ring-2 ring-white shadow-xs transition hover:bg-emerald-700 cursor-pointer"
                >
                  <Camera className="h-4 w-4" />
                </button>
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/png,image/jpeg"
                  className="hidden"
                  onChange={(e) => { pilihFoto(e.target.files[0]); e.target.value = ""; }}
                />
              </div>

              {/* Nama dan badge berdiri rapi di area putih di bawah banner */}
              <div className="min-w-0 flex-1 pt-1 text-center sm:pt-3 sm:text-left">
                <h2 className="break-words text-lg font-bold text-slate-900 sm:text-xl">{akun.nama}</h2>
                <div className="mt-1.5 flex flex-wrap items-center justify-center gap-2.5 sm:justify-start">
                  <span className="rounded-full bg-emerald-50 px-3 py-0.5 text-[11px] font-bold text-emerald-700">
                    Guru Pembimbing
                  </span>
                  <span className="text-xs font-medium text-slate-400">
                    NIP {akun.nip || "-"}
                  </span>
                  {akun.foto && (
                    <button type="button" onClick={hapusFoto} className="inline-flex items-center gap-1 text-[11px] font-bold text-rose-500 hover:text-rose-600 cursor-pointer">
                      <Trash2 className="h-3.5 w-3.5" /> Hapus foto
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* 4 Kartu Ringkasan */}
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {ringkas.map(([label, angka, tujuan, Icon, warna]) => (
            <Link key={label} to={tujuan} className="flex items-center gap-3.5 rounded-2xl border border-slate-100 bg-white p-4 shadow-xs transition hover:border-emerald-200">
              <span className={"flex h-11 w-11 shrink-0 items-center justify-center rounded-xl " + IKON[warna]}>
                <Icon className="h-5 w-5" />
              </span>
              <span className="min-w-0">
                <span className="block text-2xl font-bold leading-none text-slate-800">{angka}</span>
                <span className="mt-1.5 block truncate text-xs font-semibold text-slate-500">{label}</span>
              </span>
            </Link>
          ))}
        </div>

        {/* Kartu Tab Konten */}
        <div className="rounded-3xl border border-slate-100 bg-white p-5 shadow-xs sm:p-6">
          <div className="grid grid-cols-3 gap-1.5 rounded-2xl bg-slate-100/80 p-1.5" role="tablist">
            {TABS.map(([key, label, Icon]) => (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={tab === key}
                onClick={() => setTab(key)}
                className={"flex items-center justify-center gap-2 rounded-xl px-2 py-2.5 text-xs font-bold leading-tight transition cursor-pointer " + (tab === key
                  ? "bg-white text-emerald-700 shadow-xs"
                  : "text-slate-500 hover:text-slate-700")}
              >
                <Icon className="hidden h-4 w-4 sm:block" /> {label}
              </button>
            ))}
          </div>

          <div className="pt-5">
            {tab === "biodata" && (
              <>
                <div className="grid gap-3.5 sm:grid-cols-2">
                  <Tile icon={User} label="Nama Lengkap" warna="emerald">{akun.nama}</Tile>
                  <Tile icon={IdCard} label="NIP" warna="soft">{akun.nip}</Tile>
                  <Tile icon={BookOpen} label="Bidang / Mapel" warna="emerald">{akun.mapel}</Tile>
                  <Tile icon={Mail} label="Email" warna="soft">{akun.email}</Tile>
                  <Tile icon={Phone} label="No. WhatsApp" warna="emerald">{akun.telp}</Tile>
                </div>
                <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-slate-50 p-4">
                  <p className="text-xs font-medium text-slate-500">Nama, NIP, dan mapel dikelola admin sekolah. Email dan WhatsApp bisa kamu ubah sendiri.</p>
                  <button type="button" onClick={bukaEdit} className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-emerald-700 cursor-pointer">
                    <Pencil className="h-4 w-4" /> Ubah Kontak
                  </button>
                </div>
              </>
            )}
            {tab === "siswa" && <TabSiswa daftar={aktif} />}
            {tab === "keamanan" && (
              <div className="grid gap-5 md:grid-cols-[minmax(0,1fr)_260px]">
                <div className="max-w-sm"><GantiPasswordForm onDone={() => show("Password berhasil diganti.")} /></div>
                <div className="rounded-2xl bg-slate-50 p-4">
                  <p className="flex items-center gap-2 text-xs font-bold text-slate-700"><ShieldCheck className="h-4 w-4 text-emerald-600" /> Tips password aman</p>
                  <ul className="mt-2.5 list-disc space-y-1.5 pl-4 text-xs font-medium text-slate-500">
                    <li>Minimal 8 karakter</li>
                    <li>Gabungkan huruf dan angka</li>
                    <li>Jangan pakai tanggal lahir</li>
                    <li>Jangan dibagikan ke siapa pun</li>
                  </ul>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {edit && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-xs" onClick={() => setEdit(false)}>
          <div className="w-full max-w-md rounded-3xl border border-slate-100 bg-white p-6 shadow-xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">Ubah Profil</h3>
              <button type="button" onClick={() => setEdit(false)} aria-label="Tutup" className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100 cursor-pointer"><X className="h-5 w-5" /></button>
            </div>
            <div className="mt-4 space-y-3.5">
              <button type="button" onClick={() => fileRef.current && fileRef.current.click()} className="flex w-full items-center justify-center gap-2 rounded-xl bg-slate-100 px-4 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-200 cursor-pointer">
                <Camera className="h-4 w-4 text-emerald-600" /> Ganti foto profil
              </button>
              <p className="-mt-1.5 text-[11px] font-medium text-slate-400">JPG/PNG, maksimal 5 MB (dikompres otomatis)</p>
              <label className="block">
                <span className="text-xs font-bold text-slate-600">Email</span>
                <input value={draft.email} onChange={(e) => setDraft({ ...draft, email: e.target.value })} type="email" className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs font-medium text-slate-800 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100" />
              </label>
              <label className="block">
                <span className="text-xs font-bold text-slate-600">No. WhatsApp</span>
                <input value={draft.telp} onChange={(e) => setDraft({ ...draft, telp: e.target.value })} inputMode="tel" className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs font-medium text-slate-800 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100" />
              </label>
              {galat && <p className="text-xs font-medium text-rose-600">{galat}</p>}
            </div>
            <div className="mt-5 flex gap-2.5">
              <button type="button" onClick={() => setEdit(false)} className="flex-1 rounded-xl bg-slate-100 px-4 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-200 cursor-pointer">Batal</button>
              <button type="button" onClick={simpanEdit} className="flex-1 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-emerald-700 cursor-pointer">Simpan</button>
            </div>
          </div>
        </div>
      )}

      {node}
    </GuruLayout>
  );
}
