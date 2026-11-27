import React, { useState, useEffect, useMemo, useRef } from "react";
import {
  ArrowRight, ChevronDown, ChevronLeft, ChevronRight, Clock, FileText, Send,
  ShieldCheck, User, Users,
} from "lucide-react";
import { Link } from "../../../utils/router";
import { getGuruSession } from "../../../utils/guruAuth";
import { fmtTanggal, getSiswaGuru, ringkasanGuru } from "../../../utils/guruData";
import { Badge, Button, Card, EmptyState } from "../../guru/ui";
import GuruLayout from "../../layout/GuruLayout";

const teksAman = (val, fallback = "") => {
  if (val == null) return fallback;
  if (typeof val === "string" || typeof val === "number") return String(val);
  if (typeof val === "object") {
    return String(val.nama ?? val.name ?? val.label ?? val.judul ?? fallback);
  }
  return fallback;
};

const sapaanWaktu = () => {
  const jam = new Date().getHours();
  if (jam < 11) return "Selamat pagi";
  if (jam < 15) return "Selamat siang";
  if (jam < 18) return "Selamat sore";
  return "Selamat malam";
};

const sapaanNama = (nama) => {
  const bersih = teksAman(nama, "").split(",")[0].trim();
  const bagian = bersih.split(/\s+/).filter(Boolean);
  if (bagian.length >= 2 && /^(Ibu|Bpk|Bapak)$/i.test(bagian[0])) {
    return bagian[0] + " " + bagian[1];
  }
  return bersih || "Guru Pembimbing";
};

const inisial = (nama) =>
  teksAman(nama, "")
    .split(" ")
    .filter((k) => k && !/\.$|^(Ibu|Bpk|Bapak)$/.test(k))
    .slice(0, 2)
    .map((k) => k[0])
    .join("")
    .toUpperCase() || "GB";

const persenPeriode = (periode) => {
  const a = new Date(periode?.mulai).getTime();
  const b = new Date(periode?.selesai).getTime();
  if (!(b > a)) return null;
  return Math.round(Math.min(1, Math.max(0, (Date.now() - a) / (b - a))) * 100);
};

const badgeTone = (status) => {
  const s = teksAman(status, "").toLowerCase();
  if (s.includes("masalah") || s.includes("alpa")) return "rose";
  if (s.includes("menunggu") || s.includes("perlu")) return "amber";
  return "emerald";
};

export default function GuruDashboard() {
  const akun = getGuruSession();
  const [dataTick, setDataTick] = useState(0);
  useEffect(() => {
    const bump = () => setDataTick((t) => t + 1);
    window.addEventListener("guru-data-changed", bump);
    return () => window.removeEventListener("guru-data-changed", bump);
  }, []);
  const semuaSiswa = useMemo(() => getSiswaGuru(akun.id), [akun.id, dataTick]);
  const aktif = useMemo(() => semuaSiswa.filter((s) => s.status === "Aktif"), [semuaSiswa]);
  const data = useMemo(() => ringkasanGuru(akun.id), [akun.id, dataTick]);

  const [scrolled, setScrolled] = useState(false);
  const [menuGuruOpen, setMenuGuruOpen] = useState(false);
  const [metrikAktif, setMetrikAktif] = useState("semua");
  const [idxTindakan, setIdxTindakan] = useState(0);
  const [filterPerusahaan, setFilterPerusahaan] = useState("semua");
  const [filterPerhatian, setFilterPerhatian] = useState("semua");
  const [siswaHover, setSiswaHover] = useState(null);

  const menuRef = useRef(null);

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY || window.pageYOffset || 0;
      setScrolled(y > 24);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!menuGuruOpen) return;
    const onDocClick = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuGuruOpen(false);
      }
    };
    const onKey = (e) => {
      if (e.key === "Escape") setMenuGuruOpen(false);
    };
    document.addEventListener("mousedown", onDocClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDocClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [menuGuruOpen]);

  const jumlahSiswaAktif = Number(data?.siswaAktif ?? aktif.length ?? 0);
  const jumlahLaporanBaru = Number(data?.laporanBaru ?? 0);
  const jumlahMenungguData = Number(data?.menungguData ?? 0);
  const jumlahMenungguAdmin = Number(data?.menungguAdmin ?? 0);

  const rasioAktif = semuaSiswa.length > 0
    ? Math.min(100, Math.round((jumlahSiswaAktif / semuaSiswa.length) * 100))
    : 0;

  const daftarPerusahaan = useMemo(
    () => [...new Set(aktif.map((s) => teksAman(s.perusahaan, "")).filter(Boolean))],
    [aktif]
  );

  const siswaProgres = useMemo(() => {
    const sumber = filterPerusahaan === "semua"
      ? aktif
      : aktif.filter((s) => teksAman(s.perusahaan, "") === filterPerusahaan);
    return sumber.map((s) => ({
      ...s,
      _nama: teksAman(s.nama, "Siswa"),
      _persen: typeof s.progres === "number" ? Math.round(s.progres) : (persenPeriode(s.periode) ?? 0),
    }));
  }, [aktif, filterPerusahaan]);

  const rataProgres = useMemo(() => {
    if (filterPerusahaan === "semua" && typeof data?.rataProgres === "number") {
      return Math.round(data.rataProgres);
    }
    if (!siswaProgres.length) return 0;
    return Math.round(
      siswaProgres.reduce((acc, s) => acc + s._persen, 0) / siswaProgres.length
    );
  }, [data, filterPerusahaan, siswaProgres]);

  const daftarTindakan = useMemo(() => {
    if (Array.isArray(data?.perluTindakan) && data.perluTindakan.length) return data.perluTindakan;
    return Array.isArray(data?.perhatian) ? data.perhatian : [];
  }, [data]);

  const amanIdx = daftarTindakan.length > 0 ? idxTindakan % daftarTindakan.length : 0;
  const itemUtama = daftarTindakan[amanIdx] || null;

  const siswaPerhatian = useMemo(() => {
    const dasar = Array.isArray(data?.siswaPerhatian) && data.siswaPerhatian.length
      ? data.siswaPerhatian.map((s) => {
          const tagTeks = teksAman(s._tag ?? s.status, "Perlu perhatian");
          const tagLower = tagTeks.toLowerCase();
          const jenis = tagLower.includes("alpa")
            ? "alpa"
            : tagLower.includes("jurnal")
              ? "jurnal"
              : "terlambat";
          return {
            ...s,
            _nama: teksAman(s.nama, "Siswa"),
            _perusahaan: teksAman(s.perusahaan, "-"),
            _jenis: jenis,
            _tag: tagTeks,
            _tone: s._tone || (jenis === "alpa" ? "rose" : "amber"),
          };
        })
      : aktif
          .map((s) => {
            const alpa = Number(s.alpaMingguIni ?? s.alpa ?? 0);
            const terlambat = Number(s.terlambatMingguIni ?? s.terlambat ?? 0);
            const jurnalBelum = Number(s.jurnalBelumDiverifikasi ?? s.jurnalPending ?? 0);
            const base = {
              ...s,
              _nama: teksAman(s.nama, "Siswa"),
              _perusahaan: teksAman(s.perusahaan, "-"),
            };
            if (alpa > 0) return { ...base, _jenis: "alpa", _tag: alpa + "x alpa", _tone: "rose" };
            if (jurnalBelum > 0) return { ...base, _jenis: "jurnal", _tag: jurnalBelum + " jurnal belum diverifikasi", _tone: "amber" };
            if (terlambat > 0) return { ...base, _jenis: "terlambat", _tag: terlambat + "x terlambat", _tone: "amber" };
            return null;
          })
          .filter(Boolean);

    if (filterPerhatian === "semua") return dasar;
    return dasar.filter((s) => s._jenis === filterPerhatian);
  }, [data, aktif, filterPerhatian]);

  const catatanMingguIni = useMemo(() => {
    const c = data?.catatanMingguIni || {};
    const terlambat = c.terlambat ?? aktif.reduce((acc, s) => acc + Number(s.terlambatMingguIni ?? s.terlambat ?? 0), 0);
    const alpa = c.alpa ?? aktif.reduce((acc, s) => acc + Number(s.alpaMingguIni ?? s.alpa ?? 0), 0);
    const jurnalBelum = c.jurnalBelumDiverifikasi ?? aktif.reduce((acc, s) => acc + Number(s.jurnalBelumDiverifikasi ?? s.jurnalPending ?? 0), 0);
    return { terlambat, alpa, jurnalBelum };
  }, [data, aktif]);

  const tanggalHariIni = useMemo(
    () =>
      new Intl.DateTimeFormat("id-ID", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
      }).format(new Date()),
    []
  );

  const ringkasMetrik = [
    {
      key: "aktif",
      label: "Siswa aktif",
      angka: jumlahSiswaAktif,
      sub: "dari " + semuaSiswa.length + " siswa bimbingan",
      icon: Users,
      iconCls: "bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-2xs",
      activeCls: "border-emerald-300/90 bg-gradient-to-b from-emerald-50/70 to-white ring-2 ring-emerald-500/20",
      bar: true,
    },
    {
      key: "laporan",
      label: "Laporan baru",
      angka: jumlahLaporanBaru,
      sub: "perlu ditinjau",
      icon: FileText,
      iconCls: "bg-gradient-to-br from-teal-500 to-cyan-600 text-white shadow-2xs",
      activeCls: "border-teal-300/90 bg-gradient-to-b from-teal-50/70 to-white ring-2 ring-teal-500/20",
      bar: false,
    },
    {
      key: "menunggu",
      label: "Menunggu data",
      angka: jumlahMenungguData,
      sub: "dari mentor",
      icon: Clock,
      iconCls: "bg-gradient-to-br from-amber-400 to-orange-500 text-white shadow-2xs",
      activeCls: "border-amber-300/90 bg-gradient-to-b from-amber-50/70 to-white ring-2 ring-amber-500/20",
      bar: false,
    },
    {
      key: "admin",
      label: "Menunggu admin",
      angka: jumlahMenungguAdmin,
      sub: "sudah diteruskan",
      icon: Send,
      iconCls: "bg-gradient-to-br from-slate-600 to-slate-800 text-white shadow-2xs",
      activeCls: "border-slate-300 bg-gradient-to-b from-slate-100/80 to-white ring-2 ring-slate-400/20",
      bar: false,
    },
  ];

  const namaTindakan = itemUtama
    ? teksAman(itemUtama.nama ?? itemUtama.siswaNama, "Siswa Bimbingan")
    : "";
  const mentorTindakan = itemUtama
    ? teksAman(itemUtama.mentorNama ?? itemUtama.mentor, "")
    : "";
  const statusTindakan = itemUtama
    ? teksAman(itemUtama.status, "Masalah")
    : "";
  const catatanTindakan = itemUtama
    ? teksAman(
        itemUtama.catatan ?? itemUtama.ringkasan ?? itemUtama.deskripsi,
        "Laporan mentor memerlukan pemeriksaan dan tindak lanjut."
      )
    : "";

  const radius = 44;
  const keliling = 2 * Math.PI * radius;
  const offset = keliling - (Math.min(100, Math.max(0, rataProgres)) / 100) * keliling;

  return (
    <GuruLayout title="" subtitle="" hideProfile>
      <div className="space-y-4 sm:space-y-5">
        {/* Header Dashboard stay di lapisan terdepan (z-30) dengan permukaan solid agar tidak menerawang saat di-scroll */}
        <div className="sticky top-0 z-30 -mx-2 bg-[#f4f7f6] px-2 pt-2 pb-1 sm:-mx-4 sm:px-4">
          <div
            className={
              "rounded-2xl border px-3.5 py-2.5 transition-shadow duration-150 sm:px-5 sm:py-3 " +
              (scrolled
                ? "border-slate-200 bg-[#f4f7f6] shadow-xs"
                : "border-emerald-200/70 bg-gradient-to-r from-[#f8fbfa] via-[#eef7f3] to-[#ecf6f5]")
            }
          >
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h1 className="truncate text-lg font-extrabold tracking-tight text-slate-900 sm:text-xl">
                    Dashboard
                  </h1>
                  {jumlahLaporanBaru > 0 && (
                    <span className="hidden items-center rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800 sm:inline-flex">
                      {jumlahLaporanBaru} laporan baru
                    </span>
                  )}
                </div>
                <p className="truncate text-[11px] font-medium text-slate-500 sm:text-xs">
                  {tanggalHariIni} · Ringkasan siswa bimbingan dan laporan dari mentor
                </p>
              </div>

              {/* Chip & menu interaktif guru di sebelah kanan */}
              <div ref={menuRef} className="relative shrink-0">
                <button
                  type="button"
                  onClick={() => setMenuGuruOpen((v) => !v)}
                  aria-expanded={menuGuruOpen}
                  aria-haspopup="menu"
                  className={
                    "group flex cursor-pointer items-center gap-2.5 rounded-2xl border bg-[#f4f7f6] py-1.5 pl-3 pr-2 text-left transition " +
                    (menuGuruOpen
                      ? "border-emerald-400 ring-2 ring-emerald-500/20"
                      : "border-slate-200 hover:border-emerald-300 hover:bg-emerald-50/60")
                  }
                >
                  <div className="hidden text-right sm:block">
                    <p className="truncate text-xs font-bold text-slate-900 group-hover:text-emerald-800">
                      {teksAman(akun.nama, "Guru Pembimbing")}
                    </p>
                    <p className="truncate text-[11px] font-medium text-slate-500">
                      Guru Pembimbing
                    </p>
                  </div>

                  <span className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-emerald-600 to-teal-700 text-xs font-extrabold text-white shadow-2xs ring-2 ring-[#f4f7f6] transition group-hover:scale-105">
                    {inisial(akun.nama)}
                    {jumlahLaporanBaru > 0 && (
                      <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-amber-500 px-1 text-[9px] font-extrabold text-white ring-2 ring-[#f4f7f6]">
                        {jumlahLaporanBaru}
                      </span>
                    )}
                  </span>

                  <ChevronDown
                    className={
                      "h-3.5 w-3.5 text-slate-400 transition-transform duration-150 " +
                      (menuGuruOpen ? "rotate-180 text-emerald-700" : "group-hover:text-slate-700")
                    }
                  />
                </button>

                {menuGuruOpen && (
                  <div
                    role="menu"
                    className="absolute right-0 mt-2 w-60 origin-top-right rounded-2xl border border-slate-200 bg-[#f8fbfa] p-1.5 shadow-lg ring-1 ring-slate-900/5"
                  >
                    <div className="border-b border-slate-200/70 px-3 py-2">
                      <p className="truncate text-xs font-bold text-slate-900">
                        {teksAman(akun.nama, "Guru Pembimbing")}
                      </p>
                      <p className="mt-0.5 text-[11px] font-medium text-emerald-700">
                        {jumlahSiswaAktif} siswa aktif · {rataProgres}% progres
                      </p>
                    </div>

                    <div className="py-1">
                      <Link
                        to="/guru/profil"
                        onClick={() => setMenuGuruOpen(false)}
                        className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-emerald-100/60 hover:text-emerald-800"
                      >
                        <User className="h-4 w-4 text-emerald-700" />
                        Profil &amp; Akun Guru
                      </Link>
                      <Link
                        to="/guru/laporan"
                        onClick={() => setMenuGuruOpen(false)}
                        className="flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-emerald-100/60 hover:text-emerald-800"
                      >
                        <span className="flex items-center gap-2.5">
                          <FileText className="h-4 w-4 text-teal-700" />
                          Laporan Mentor
                        </span>
                        {jumlahLaporanBaru > 0 && (
                          <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                            {jumlahLaporanBaru}
                          </span>
                        )}
                      </Link>
                      <Link
                        to="/guru/siswa"
                        onClick={() => setMenuGuruOpen(false)}
                        className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-emerald-100/60 hover:text-emerald-800"
                      >
                        <ShieldCheck className="h-4 w-4 text-slate-600" />
                        Daftar Siswa Bimbingan
                      </Link>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Banner sapaan */}
        <Card className="flex flex-col gap-3 border-emerald-200/70 bg-gradient-to-r from-emerald-50/70 via-white to-teal-50/60 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="flex min-w-0 items-center gap-3.5">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-600 to-teal-700 text-white shadow-2xs">
              <FileText className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <h2 className="text-sm font-bold text-slate-900 sm:text-base">
                {sapaanWaktu()}, {sapaanNama(akun.nama)}
              </h2>
              <p className="text-xs font-medium text-slate-600">
                Ada <span className="font-bold text-emerald-800">{jumlahLaporanBaru} laporan baru</span> dari mentor yang menunggu tindak lanjut Anda.
              </p>
            </div>
          </div>

          <Link to="/guru/laporan" className="shrink-0 self-start sm:self-center">
            <Button className="gap-1.5 px-4 py-2 text-xs shadow-2xs">
              Tinjau laporan <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </Link>
        </Card>

        {/* 4 Kartu metrik setara */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4 sm:gap-4">
          {ringkasMetrik.map(({ key, label, angka, sub, icon: Icon, iconCls, activeCls, bar }) => {
            const terpilih = metrikAktif === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setMetrikAktif((prev) => (prev === key ? "semua" : key))}
                className="group w-full cursor-pointer text-left focus:outline-none"
              >
                <Card
                  className={
                    "flex h-full flex-col justify-between p-4 transition duration-150 group-hover:-translate-y-0.5 group-hover:border-slate-300 group-hover:shadow-xs sm:p-5 " +
                    (terpilih ? activeCls : "")
                  }
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <span className={"flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition group-hover:scale-105 " + iconCls}>
                        <Icon className="h-4 w-4" />
                      </span>
                      <span className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
                        {angka}
                      </span>
                    </div>
                    <p className="mt-3.5 text-xs font-bold text-slate-800">{label}</p>
                    <p className="mt-0.5 text-[11px] font-medium text-slate-500">{sub}</p>
                  </div>

                  {bar ? (
                    <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-emerald-600 to-teal-500 transition-all duration-300"
                        style={{ width: rasioAktif + "%" }}
                      />
                    </div>
                  ) : (
                    <div className="mt-3 h-1.5" />
                  )}
                </Card>
              </button>
            );
          })}
        </div>

        {/* Baris tengah: Perlu tindakan & Progres PKL */}
        <div className="grid gap-4 sm:gap-5 lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)] lg:items-stretch">
          <Card className="flex h-full flex-col justify-between p-4 sm:p-6">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-bold text-slate-900">Perlu tindakan</h3>
                {daftarTindakan.length > 1 && (
                  <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-800">
                    {amanIdx + 1} / {daftarTindakan.length}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2">
                {daftarTindakan.length > 1 && (
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      aria-label="Laporan sebelumnya"
                      onClick={() =>
                        setIdxTindakan((prev) => (prev - 1 + daftarTindakan.length) % daftarTindakan.length)
                      }
                      className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:border-emerald-300 hover:bg-emerald-50/50 hover:text-emerald-800"
                    >
                      <ChevronLeft className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      aria-label="Laporan berikutnya"
                      onClick={() => setIdxTindakan((prev) => (prev + 1) % daftarTindakan.length)}
                      className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:border-emerald-300 hover:bg-emerald-50/50 hover:text-emerald-800"
                    >
                      <ChevronRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}
                <Link to="/guru/laporan" className="text-xs font-semibold text-emerald-700 hover:underline">
                  Lihat semua
                </Link>
              </div>
            </div>

            {itemUtama ? (
              <div className="mt-4 flex flex-1 flex-col justify-between rounded-2xl border border-amber-200/80 bg-gradient-to-br from-amber-50/60 via-amber-50/30 to-white p-4">
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-start gap-3">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-amber-100 text-xs font-bold text-amber-800 ring-2 ring-white">
                        {inisial(namaTindakan)}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-xs font-bold text-slate-900">
                          {namaTindakan}
                        </p>
                        <p className="mt-0.5 truncate text-[11px] font-medium text-slate-500">
                          {itemUtama.tanggal ? fmtTanggal(itemUtama.tanggal) : "Terbaru"}
                          {mentorTindakan ? " · " + mentorTindakan : ""}
                        </p>
                      </div>
                    </div>
                    <Badge tone={badgeTone(statusTindakan)}>
                      {statusTindakan}
                    </Badge>
                  </div>

                  <p className="mt-3 text-xs font-medium leading-relaxed text-slate-600">
                    {catatanTindakan}
                  </p>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 pt-1">
                  {daftarTindakan.length > 1 ? (
                    <div className="flex items-center gap-1.5">
                      {daftarTindakan.map((item, i) => (
                        <button
                          key={item.id || i}
                          type="button"
                          aria-label={"Pilih laporan " + (i + 1)}
                          onClick={() => setIdxTindakan(i)}
                          className={
                            "h-2 cursor-pointer rounded-full transition-all " +
                            (i === amanIdx ? "w-5 bg-emerald-700" : "w-2 bg-slate-300 hover:bg-slate-400")
                          }
                        />
                      ))}
                    </div>
                  ) : (
                    <span />
                  )}

                  <div className="flex flex-wrap items-center gap-2">
                    {(itemUtama.siswaId || itemUtama.id) ? (
                      <Link to={"/guru/siswa/" + (itemUtama.siswaId || itemUtama.id)}>
                        <Button variant="secondary" className="px-3.5 py-1.5 text-xs">
                          Lihat profil siswa
                        </Button>
                      </Link>
                    ) : null}
                    <Link to="/guru/laporan">
                      <Button className="px-3.5 py-1.5 text-xs">
                        Tinjau
                      </Button>
                    </Link>
                  </div>
                </div>
              </div>
            ) : (
              <div className="mt-4 flex flex-1 items-center justify-center">
                <EmptyState
                  title="Tidak ada tindakan mendesak"
                  desc="Semua laporan dan catatan siswa sudah tertangani."
                />
              </div>
            )}
          </Card>

          <Card className="flex h-full flex-col justify-between bg-gradient-to-b from-white to-emerald-50/25 p-4 sm:p-6">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-slate-900">Progres PKL</h3>
              {daftarPerusahaan.length > 1 && (
                <select
                  aria-label="Filter perusahaan progres PKL"
                  value={filterPerusahaan}
                  onChange={(e) => setFilterPerusahaan(e.target.value)}
                  className="cursor-pointer rounded-xl border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 shadow-2xs transition hover:border-emerald-300 focus:border-emerald-600 focus:outline-none"
                >
                  <option value="semua">Semua aktif</option>
                  {daftarPerusahaan.map((nama) => (
                    <option key={nama} value={nama}>
                      {nama}
                    </option>
                  ))}
                </select>
              )}
            </div>

            <div className="my-3 flex flex-col items-center justify-center text-center">
              <div className="relative flex h-28 w-28 items-center justify-center">
                <svg className="h-28 w-28 -rotate-90" viewBox="0 0 100 100" aria-hidden="true">
                  <circle
                    cx="50"
                    cy="50"
                    r={radius}
                    fill="none"
                    stroke="#e2e8f0"
                    strokeWidth="9"
                  />
                  <circle
                    cx="50"
                    cy="50"
                    r={radius}
                    fill="none"
                    stroke="#047857"
                    strokeWidth="9"
                    strokeLinecap="round"
                    strokeDasharray={keliling}
                    strokeDashoffset={offset}
                    className="transition-all duration-300"
                  />
                </svg>
                <span className="absolute text-xl font-extrabold text-slate-900">
                  {rataProgres}%
                </span>
              </div>

              <p className="mt-2.5 text-xs font-bold text-slate-800">
                {siswaHover ? siswaHover._nama + " (" + siswaHover._persen + "%)" : "Rata-rata progres"}
              </p>
              <p className="mt-0.5 text-[11px] font-medium text-slate-500">
                {filterPerusahaan === "semua"
                  ? "dari " + jumlahSiswaAktif + " siswa aktif"
                  : filterPerusahaan + " · " + siswaProgres.length + " siswa"}
              </p>
            </div>

            {siswaProgres.length > 0 ? (
              <div className="flex flex-wrap justify-center gap-1.5">
                {siswaProgres.slice(0, 5).map((s) => {
                  const aktifChip = siswaHover?.id === s.id;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onMouseEnter={() => setSiswaHover(s)}
                      onMouseLeave={() => setSiswaHover(null)}
                      onClick={() => setSiswaHover((prev) => (prev?.id === s.id ? null : s))}
                      className={
                        "cursor-pointer rounded-full px-2.5 py-1 text-[10px] font-semibold transition " +
                        (aktifChip
                          ? "bg-emerald-700 text-white shadow-2xs"
                          : "bg-white text-slate-600 ring-1 ring-slate-200/80 hover:bg-emerald-50 hover:text-emerald-800 hover:ring-emerald-200")
                      }
                    >
                      {s._nama.split(" ")[0]} · {s._persen}%
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="h-6" />
            )}
          </Card>
        </div>

        {/* Baris bawah: Siswa perlu perhatian & Catatan minggu ini */}
        <div className="grid gap-4 sm:gap-5 lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)] lg:items-stretch">
          <Card className="flex h-full flex-col p-4 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-slate-900">Siswa perlu perhatian</h3>
              <div className="flex items-center gap-1.5">
                {[
                  ["semua", "Semua"],
                  ["jurnal", "Jurnal"],
                  ["alpa", "Alpa"],
                ].map(([k, lbl]) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setFilterPerhatian(k)}
                    className={
                      "cursor-pointer rounded-full px-2.5 py-1 text-[11px] font-semibold transition " +
                      (filterPerhatian === k
                        ? "bg-emerald-700 text-white shadow-2xs"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200")
                    }
                  >
                    {lbl}
                  </button>
                ))}
                <Link to="/guru/siswa" className="ml-1 text-xs font-semibold text-emerald-700 hover:underline">
                  Semua siswa
                </Link>
              </div>
            </div>

            {siswaPerhatian.length > 0 ? (
              <div className="mt-4 divide-y divide-slate-100">
                {siswaPerhatian.map((s) => (
                  <Link
                    key={s.id}
                    to={"/guru/siswa/" + s.id}
                    className="group flex items-center justify-between gap-3 rounded-xl px-1.5 py-3 transition first:pt-0 last:pb-0 hover:bg-emerald-50/40"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-100 text-xs font-bold text-slate-700 transition group-hover:bg-emerald-100 group-hover:text-emerald-800">
                        {inisial(s._nama)}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-xs font-bold text-slate-900 group-hover:text-emerald-800">
                          {s._nama}
                        </p>
                        <p className="truncate text-[11px] font-medium text-slate-500">
                          {s._perusahaan}
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      <Badge tone={s._tone || "amber"}>{s._tag}</Badge>
                      <ChevronRight className="h-4 w-4 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-emerald-700" />
                    </div>
                  </Link>
                ))}
              </div>
            ) : (
              <div className="mt-3 flex flex-1 items-center justify-center">
                <EmptyState
                  title="Tidak ada siswa pada kategori ini"
                  desc="Coba pilih filter lain atau lihat seluruh siswa bimbingan."
                />
              </div>
            )}
          </Card>

          <Card className="flex h-full flex-col p-4 sm:p-6">
            <h3 className="text-sm font-bold text-slate-900">Catatan minggu ini</h3>

            <div className="mt-4 divide-y divide-slate-100 text-xs">
              <button
                type="button"
                onClick={() => setFilterPerhatian((prev) => (prev === "terlambat" ? "semua" : "terlambat"))}
                className="flex w-full cursor-pointer items-center justify-between rounded-xl px-2 py-2.5 text-left transition first:pt-0 hover:bg-slate-50"
              >
                <span className="font-medium text-slate-600">Terlambat</span>
                <span className="rounded-lg bg-slate-100 px-2 py-0.5 font-bold text-slate-900">
                  {catatanMingguIni.terlambat}
                </span>
              </button>
              <button
                type="button"
                onClick={() => setFilterPerhatian((prev) => (prev === "alpa" ? "semua" : "alpa"))}
                className="flex w-full cursor-pointer items-center justify-between rounded-xl px-2 py-2.5 text-left transition hover:bg-slate-50"
              >
                <span className="font-medium text-slate-600">Alpa</span>
                <span className="rounded-lg bg-rose-50 px-2 py-0.5 font-bold text-rose-700">
                  {catatanMingguIni.alpa}
                </span>
              </button>
              <button
                type="button"
                onClick={() => setFilterPerhatian((prev) => (prev === "jurnal" ? "semua" : "jurnal"))}
                className="flex w-full cursor-pointer items-center justify-between rounded-xl px-2 py-2.5 text-left transition last:pb-0 hover:bg-slate-50"
              >
                <span className="font-medium text-slate-600">Jurnal belum diverifikasi</span>
                <span className="rounded-lg bg-amber-50 px-2 py-0.5 font-bold text-amber-800">
                  {catatanMingguIni.jurnalBelum}
                </span>
              </button>
            </div>
          </Card>
        </div>
      </div>
    </GuruLayout>
  );
}
