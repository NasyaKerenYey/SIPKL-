import { SelectField } from "../../component/mentor/ui";
import ConfirmDialog from "../../component/ui/ConfirmDialog";
import { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  ChevronDown,
  ExternalLink,
  KeyRound,
  Mail,
  MapPin,
  MoreVertical,
  Pencil,
  Phone,
  Plus,
  Power,
  Search,
  UserCheck,
  Users,
  X,
} from "lucide-react";
import CompanyLocationPicker from "../../component/admin/CompanyLocationPicker";
import {
  adminApi,
  DAY_NAME_TO_INDEX,
  loadAdminState,
  onAdminDataChange,
  syncAdminFromApi,
} from "../../utils/adminData";

const HARI_OPTIONS = ["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu", "Minggu"];
const DISPLAY_DAYS = ["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];

const EMPTY_COMPANY_FORM = {
  nama: "",
  pic_name: "",
  bidang_usaha: "",
  alamat: "",
  no_telp: "",
  email: "",
  latitude: "0.507068",
  longitude: "101.447779",
  radius_absensi: 100,
  jam_masuk: "08:00",
  jam_pulang: "17:00",
  toleransi_telat: 15,
  hari_kerja: ["Senin", "Selasa", "Rabu", "Kamis", "Jumat"],
  mode_kerja: "WFO",
  is_active: true,
};

function getCompanyInitial(nama = "") {
  const cleaned = String(nama)
    .replace(/^(PT|CV|UD|PD|YAYASAN|KOPERASI)\.?\s+/i, "")
    .trim();
  return (cleaned.charAt(0) || nama.charAt(0) || "P").toUpperCase();
}

function extractWilayah(comp) {
  if (comp?.kota) return String(comp.kota).trim();
  const addr = String(comp?.alamat || "").trim();
  if (!addr) return "Indonesia";
  const parts = addr
    .split(",")
    .map((p) => p.trim())
    .filter(Boolean);
  return parts.length > 1 ? parts[parts.length - 1] : parts[0];
}

function formatTimeDot(t) {
  return String(t || "08:00").replace(":", ".");
}

function modePillStyle(mode) {
  if (mode === "Hybrid") return "bg-indigo-50 text-indigo-700";
  if (mode === "WFH") return "bg-sky-50 text-sky-700";
  return "bg-[#1B5E3A]/10 text-[#1B5E3A]";
}

function formatIndonesianPhone(raw, isBlur = false) {
  const value = String(raw || "");
  let digits = value.replace(/\D/g, "");
  if (!digits) return "";
  if (digits.startsWith("62")) {
    digits = digits.slice(0, 14);
    if (/^628\d{9,12}$/.test(digits)) {
      const local = digits.slice(2);
      return `+62 ${local.slice(0, 3)}-${local.slice(3, 7)}-${local.slice(7)}`;
    }
    if (isBlur && /^628\d{8,12}$/.test(digits)) {
      const local = digits.slice(2);
      return `+62 ${local.slice(0, 3)}-${local.slice(3, 7)}-${local.slice(7)}`;
    }
    return value.trim().startsWith("+") ? `+${digits}` : digits;
  }
  digits = digits.slice(0, 13);
  if (/^08\d{9,11}$/.test(digits)) {
    const local = digits.slice(1);
    return `+62 ${local.slice(0, 3)}-${local.slice(3, 7)}-${local.slice(7)}`;
  }
  if (isBlur && /^08\d{8,11}$/.test(digits)) {
    const local = digits.slice(1);
    return `+62 ${local.slice(0, 3)}-${local.slice(3, 7)}-${local.slice(7)}`;
  }
  if (/^0[1-79]\d{2,11}$/.test(digits) && value.includes("-")) {
    const dashIdx = value.indexOf("-");
    if (dashIdx > 0 && dashIdx <= 5) {
      return `${digits.slice(0, dashIdx)}-${digits.slice(dashIdx)}`;
    }
  }
  return digits;
}

export default function AdminPerusahaan() {
  const [state, setState] = useState(() => loadAdminState());
  const [modeFilter, setModeFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [wilayahFilter, setWilayahFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [showAllMobile, setShowAllMobile] = useState(false);

  const [openMenuId, setOpenMenuId] = useState(null);
  const [toastMsg, setToastMsg] = useState("");
  const [confirmDialog, setConfirmDialog] = useState(null);
  const [confirmLoading, setConfirmLoading] = useState(false);

  // Modal Tambah/Edit Perusahaan
  const [companyModalOpen, setCompanyModalOpen] = useState(false);
  const [editingCompany, setEditingCompany] = useState(null);
  const [companyForm, setCompanyForm] = useState(EMPTY_COMPANY_FORM);
  const [companyError, setCompanyError] = useState("");
  const [companyFieldErrors, setCompanyFieldErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  // Modal Kelola / Buat Akun Login DUDI (1 Perusahaan = 1 Akun DUDI)
  const [accountModalCompany, setAccountModalCompany] = useState(null);
  const [accountForm, setAccountForm] = useState({
    name: "",
    email: "",
    no_telp: "",
    jabatan: "PIC / Pembimbing DUDI",
    password: "",
  });
  const [accountError, setAccountError] = useState("");
  const [issuedCredential, setIssuedCredential] = useState(null);

  // Modal Detail Perusahaan & Daftar Siswa PKL
  const [detailCompany, setDetailCompany] = useState(null);

  const showToast = (msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(""), 4500);
  };

  useEffect(() => {
    const refresh = () => setState(loadAdminState());
    return onAdminDataChange(refresh);
  }, []);

  useEffect(() => {
    const closeMenu = () => setOpenMenuId(null);
    document.addEventListener("click", closeMenu);
    return () => document.removeEventListener("click", closeMenu);
  }, []);

  useEffect(() => {
    setShowAllMobile(false);
  }, [modeFilter, statusFilter, wilayahFilter, search]);

  const accountsByCompany = useMemo(() => {
    const map = {};
    (state.users || []).forEach((u) => {
      if ((u.role === "mentor" || u.role === "perusahaan" || u.role === "dudi") && u.perusahaan_id) {
        const key = Number(u.perusahaan_id);
        if (!map[key]) map[key] = [];
        map[key].push(u);
      }
    });
    return map;
  }, [state.users]);

  const userMap = useMemo(() => {
    const map = {};
    (state.users || []).forEach((u) => {
      map[Number(u.id)] = u;
    });
    return map;
  }, [state.users]);

  const activePlacementsByCompany = useMemo(() => {
    const map = {};
    (state.penempatans || []).forEach((p) => {
      const rawStatus = String(p.status || "").toLowerCase();
      if ((rawStatus === "aktif" || rawStatus === "active") && p.perusahaan_id) {
        const key = Number(p.perusahaan_id);
        if (!map[key]) map[key] = [];
        map[key].push({
          ...p,
          siswa: userMap[Number(p.siswa_id)] || null,
          guru: p.guru_id ? userMap[Number(p.guru_id)] || null : null,
        });
      }
    });
    return map;
  }, [state.penempatans, userMap]);

  const enrichedCompanies = useMemo(() => {
    return (state.perusahaans || []).map((comp) => {
      const accounts = accountsByCompany[Number(comp.id)] || [];
      const activeAccount = accounts.find((a) => a.is_active) || accounts[0] || null;
      const placements = activePlacementsByCompany[Number(comp.id)] || [];
      const wilayah = extractWilayah(comp);
      const hasGeofence =
        comp.latitude !== null &&
        comp.latitude !== undefined &&
        comp.latitude !== "" &&
        Number(comp.radius_absensi || 0) > 0;

      const isUnactivated = !String(comp.alamat || "").trim();

      return {
        ...comp,
        email: activeAccount?.email || comp.email || "",
        wilayah,
        accounts,
        primaryAccount: activeAccount,
        activePlacements: placements,
        activeStudentCount: placements.length,
        hasGeofence,
        isUnactivated,
      };
    });
  }, [state.perusahaans, accountsByCompany, activePlacementsByCompany]);

  const wilayahOptions = useMemo(() => {
    const set = new Set();
    enrichedCompanies.forEach((c) => {
      if (!c.isUnactivated && c.wilayah) set.add(c.wilayah);
    });
    return Array.from(set).sort();
  }, [enrichedCompanies]);

  const stats = useMemo(() => {
    const list = enrichedCompanies;
    const activatedList = list.filter((c) => !c.isUnactivated);
    const aktif = activatedList.filter((c) => c.is_active).length;
    const wfo = activatedList.filter((c) => (c.mode_kerja || "WFO") === "WFO").length;
    const hybrid = activatedList.filter((c) => c.mode_kerja === "Hybrid").length;
    const wfh = activatedList.filter((c) => c.mode_kerja === "WFH").length;
    const akunAktif = activatedList.filter((c) => c.primaryAccount && c.primaryAccount.is_active).length;
    const tanpaAkun = list.filter((c) => c.is_active && !c.primaryAccount).length;
    const siswaDitempatkan = list.reduce((sum, c) => sum + c.activeStudentCount, 0);

    return {
      total: list.length,
      aktif,
      wfo,
      hybrid,
      wfh,
      akunAktif,
      tanpaAkun,
      siswaDitempatkan,
    };
  }, [enrichedCompanies]);

  const filteredCompanies = useMemo(() => {
    const q = search.trim().toLowerCase();
    return enrichedCompanies.filter((c) => {
      if (modeFilter !== "all" && (c.mode_kerja || "WFO") !== modeFilter) return false;
      if (statusFilter === "active" && !c.is_active) return false;
      if (statusFilter === "inactive" && c.is_active) return false;
      if (wilayahFilter !== "all" && c.wilayah !== wilayahFilter) return false;
      if (!q) return true;
      const haystack = [
        c.nama,
        c.bidang_usaha,
        c.alamat,
        c.wilayah,
        c.email,
        c.no_telp,
        c.primaryAccount?.name,
        c.primaryAccount?.email,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [enrichedCompanies, modeFilter, statusFilter, wilayahFilter, search]);

  const mobileDisplayedCompanies = showAllMobile
    ? filteredCompanies
    : filteredCompanies.slice(0, 3);

  function openCreateCompany() {
    setEditingCompany(null);
    setCompanyError("");
    setCompanyForm(EMPTY_COMPANY_FORM);
    setCompanyModalOpen(true);
  }

  function openEditCompany(comp) {
    setEditingCompany(comp);
    setCompanyError("");
    setCompanyFieldErrors({});
    setCompanyForm({
      nama: comp.nama || "",
      pic_name: comp.primaryAccount?.name || "",
      bidang_usaha: comp.bidang_usaha || "",
      alamat: comp.alamat || "",
      no_telp: formatIndonesianPhone(comp.no_telp || "", true),
      email: comp.email || "",
      latitude:
        comp.latitude !== undefined && comp.latitude !== null ? String(comp.latitude) : "",
      longitude:
        comp.longitude !== undefined && comp.longitude !== null ? String(comp.longitude) : "",
      radius_absensi: Number(comp.radius_absensi ?? 100),
      jam_masuk: comp.jam_masuk || "08:00",
      jam_pulang: comp.jam_pulang || "17:00",
      toleransi_telat: Number(comp.toleransi_telat ?? 15),
      hari_kerja:
        Array.isArray(comp.hari_kerja) && comp.hari_kerja.length > 0
          ? comp.hari_kerja
          : ["Senin", "Selasa", "Rabu", "Kamis", "Jumat"],
      mode_kerja: comp.mode_kerja || "WFO",
      is_active: Boolean(comp.is_active),
    });
    setCompanyModalOpen(true);
  }

  function toggleHariKerja(hari) {
    setCompanyForm((prev) => {
      const exists = prev.hari_kerja.includes(hari);
      const next = exists
        ? prev.hari_kerja.filter((h) => h !== hari)
        : HARI_OPTIONS.filter((h) => prev.hari_kerja.includes(h) || h === hari);
      return { ...prev, hari_kerja: next };
    });
  }

  async function handleSaveCompany(e) {
    e.preventDefault();
    if (submitting) return;
    setCompanyError("");

    const nama = companyForm.nama.trim();
    const picName = (companyForm.pic_name || "").trim();
    const email = companyForm.email.trim().toLowerCase();
    setCompanyFieldErrors({});

    if (!editingCompany) {
      const fErrs = {};
      if (!nama) fErrs.nama = "Nama perusahaan wajib diisi.";
      if (!picName) fErrs.pic_name = "Nama PIC / mentor industri wajib diisi.";
      if (!email) fErrs.email = "Email perusahaan / login DUDI wajib diisi.";
      else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        fErrs.email = "Format alamat email tidak valid (contoh: hrd@perusahaan.co.id).";
      }
      if (Object.keys(fErrs).length > 0) {
        setCompanyFieldErrors(fErrs);
        return;
      }

      setSubmitting(true);
      try {
        const res = await adminApi.createPerusahaan({
          nama,
          pic_name: picName,
          email,
          is_active: true,
        });
        if (!res || !res.ok) {
          if (res?.status === 422 && res?.data?.errors) {
            const srvErrs = {};
            for (const [k, v] of Object.entries(res.data.errors)) {
              srvErrs[k] = Array.isArray(v) ? v[0] : v;
            }
            setCompanyFieldErrors(srvErrs);
          } else {
            setCompanyError(
              res?.data?.message || `Gagal mendaftarkan mitra (HTTP ${res?.status || "Terputus"}).`,
            );
          }
          return;
        }
        await syncAdminFromApi();
        setCompanyModalOpen(false);
        showToast(`Mitra ${nama} dan akun login DUDI (${email}) berhasil ditambahkan.`);
      } finally {
        setSubmitting(false);
      }
      return;
    }

    const alamat = companyForm.alamat.trim();
    const editErrs = {};
    if (!nama) editErrs.nama = "Nama perusahaan wajib diisi.";
    if (!alamat) editErrs.alamat = "Alamat lengkap kantor wajib diisi.";
    if (!companyForm.hari_kerja || companyForm.hari_kerja.length === 0) {
      editErrs.hari_kerja = "Pilih minimal satu hari kerja aktif perusahaan.";
    }
    if (Object.keys(editErrs).length > 0) {
      setCompanyFieldErrors(editErrs);
      return;
    }

    const lat = Number(companyForm.latitude);
    const lng = Number(companyForm.longitude);
    if (
      Number.isNaN(lat) ||
      lat < -90 ||
      lat > 90 ||
      Number.isNaN(lng) ||
      lng < -180 ||
      lng > 180
    ) {
      setCompanyError("Koordinat Latitude (-90 s.d. 90) dan Longitude (-180 s.d. 180) harus valid.");
      return;
    }

    const radius = Math.max(0, Number(companyForm.radius_absensi) || 0);
    const toleransi = Math.max(0, Number(companyForm.toleransi_telat) || 0);

    const companyPayload = {
      nama,
      pic_name: picName || null,
      bidang_usaha: companyForm.bidang_usaha.trim() || "Teknologi Informasi & Digital",
      alamat,
      no_telp: companyForm.no_telp.trim() || null,
      email: companyForm.email.trim().toLowerCase() || null,
      latitude: Number(lat.toFixed(6)),
      longitude: Number(lng.toFixed(6)),
      radius_absensi: radius,
      is_active: Boolean(companyForm.is_active),
    };

    const daysPayload = HARI_OPTIONS.map((hari) => {
      const isWorkday = companyForm.hari_kerja.includes(hari);
      return {
        day_of_week: DAY_NAME_TO_INDEX[hari],
        is_workday: isWorkday,
        start_time: isWorkday ? companyForm.jam_masuk || "08:00" : null,
        end_time: isWorkday ? companyForm.jam_pulang || "17:00" : null,
      };
    });

    const schedulePayload = {
      effective_from: new Date().toISOString().slice(0, 10),
      mode: String(companyForm.mode_kerja || "WFO").toLowerCase(),
      timezone: "Asia/Jakarta",
      grace_minutes: toleransi,
      radius,
      days: daysPayload,
    };

    setSubmitting(true);
    try {
      const res = editingCompany
        ? await adminApi.updatePerusahaan(editingCompany.id, companyPayload)
        : await adminApi.createPerusahaan(companyPayload);

      if (!res || !res.ok) {
        setCompanyError(
          res?.data?.message || `Gagal menyimpan data perusahaan (HTTP ${res?.status || "Terputus"}).`
        );
        return;
      }

      const companyId = res.data?.data?.id ?? editingCompany?.id;
      if (companyId) {
        const schRes = editingCompany?.schedule_id
          ? await adminApi.updateCompanySchedule(
              companyId,
              editingCompany.schedule_id,
              schedulePayload
            )
          : await adminApi.saveCompanySchedule(companyId, schedulePayload);

        if (schRes && !schRes.ok) {
          await syncAdminFromApi();
          setCompanyError(
            schRes.data?.message || "Perusahaan tersimpan, namun gagal menyimpan jadwal kerja."
          );
          return;
        }
      }

      await syncAdminFromApi();
      setCompanyModalOpen(false);
      showToast(
        editingCompany
          ? `Pengaturan ${nama} berhasil diperbarui.`
          : `Mitra ${nama} berhasil ditambahkan.`
      );
    } finally {
      setSubmitting(false);
    }
  }

  function handleToggleCompanyActive(comp) {
    const nextActive = !comp.is_active;
    setConfirmDialog({
      title: nextActive ? `Aktifkan Mitra ${comp.nama}?` : `Nonaktifkan Mitra ${comp.nama}?`,
      description: nextActive
        ? `${comp.nama} akan kembali aktif dan dapat menerima penempatan siswa PKL baru.`
        : `${comp.nama} akan ditandai Belum Aktif / Nonaktif. Riwayat penempatan dan jurnal siswa tetap aman tersimpan.`,
      confirmLabel: nextActive ? "Ya, Aktifkan" : "Ya, Nonaktifkan",
      variant: nextActive ? "primary" : "warning",
      action: async () => {
        const res = await adminApi.updatePerusahaan(comp.id, {
          is_active: nextActive,
        });
        if (!res || !res.ok) {
          showToast(res?.data?.message || "Gagal mengubah status mitra perusahaan.");
          return;
        }
        await syncAdminFromApi();
        showToast(
          nextActive
            ? `${comp.nama} berhasil diaktifkan.`
            : `${comp.nama} berhasil dinonaktifkan.`
        );
      },
    });
  }

  const [accountFieldErrors, setAccountFieldErrors] = useState({});

  // Kelola / Buat Akun Login DUDI (1 Perusahaan = 1 Akun)
  function openAccountModal(comp) {
    setAccountError("");
    setAccountFieldErrors({});
    setIssuedCredential(null);
    const acc = comp.primaryAccount;
    setAccountForm({
      name: acc?.name || `Admin ${comp.nama}`,
      email: acc?.email || comp.email || "",
      no_telp: formatIndonesianPhone(acc?.no_telp || comp.no_telp || "", true),
      jabatan: acc?.jabatan || "PIC / Pembimbing Industri",
      password: "",
    });
    setAccountModalCompany(comp);
  }

  async function handleSaveCompanyAccount(e) {
    e.preventDefault();
    if (!accountModalCompany || submitting) return;
    setAccountError("");

    const name = accountForm.name.trim();
    const email = accountForm.email.trim().toLowerCase();
    setAccountFieldErrors({});
    const accErrs = {};
    if (!name) accErrs.name = "Nama penanggung jawab (PIC) wajib diisi.";
    if (!email) accErrs.email = "Email login DUDI wajib diisi.";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      accErrs.email = "Format alamat email tidak valid.";
    }
    if (Object.keys(accErrs).length > 0) {
      setAccountFieldErrors(accErrs);
      return;
    }

    const existing = accountModalCompany.primaryAccount;
    setSubmitting(true);
    try {
      if (existing) {
        const res = await adminApi.updateUser(existing.id, {
          name,
          email,
          no_telp: accountForm.no_telp.trim() || null,
          jabatan: accountForm.jabatan.trim() || "PIC / Pembimbing Industri",
          perusahaan_id: accountModalCompany.id,
        });
        if (!res?.ok) {
          setAccountError(res?.data?.message || "Gagal memperbarui akun login DUDI.");
          return;
        }
        await syncAdminFromApi();
        setAccountModalCompany(null);
        showToast(`Akun DUDI untuk ${accountModalCompany.nama} diperbarui.`);
      } else {
        const res = await adminApi.createUser({
          role: "mentor",
          name,
          email,
          no_telp: accountForm.no_telp.trim() || null,
          jabatan: accountForm.jabatan.trim() || "PIC / Pembimbing Industri",
          perusahaan_id: accountModalCompany.id,
          is_active: true,
        });
        if (!res?.ok) {
          setAccountError(res?.data?.message || "Gagal mengirim undangan akun DUDI.");
          return;
        }
        await syncAdminFromApi();
        setAccountModalCompany(null);
        showToast(`Akun login DUDI ${accountModalCompany.nama} berhasil dibuat untuk ${email}.`);
      }
    } finally {
      setSubmitting(false);
    }
  }

  function handleResetCompanyAccountPassword(comp) {
    const acc = comp.primaryAccount;
    if (!acc) return;
    setConfirmDialog({
      title: `Atur Ulang Kata Sandi Akun ${comp.nama}?`,
      description: `Kata sandi akun login ${acc.email} akan diatur ulang ke kata sandi bawaan (sipkl12345).`,
      confirmLabel: "Ya, Atur Ulang",
      variant: "warning",
      action: async () => {
        const res = await adminApi.resendUserActivation(acc.id);
        if (!res?.ok) {
          showToast(res?.data?.message || "Gagal mengatur ulang kata sandi.");
          return;
        }
        await syncAdminFromApi();
        setAccountModalCompany(null);
        showToast(`Kata sandi akun ${acc.email} berhasil diatur ulang ke sipkl12345.`);
      },
    });
  }

  return (
    <div className="space-y-5">
      {toastMsg && (
        <div className="flex items-center justify-between rounded-2xl border border-[#1B5E3A]/30 bg-[#1B5E3A] px-4 py-3 text-xs font-semibold text-white shadow-sm">
          <span>{toastMsg}</span>
          <button
            type="button"
            onClick={() => setToastMsg("")}
            className="cursor-pointer rounded-lg p-1 hover:bg-white/15"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* MOBILE SUBHEADER & SEARCH (< md) */}
      <div className="space-y-3 md:hidden">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h1 className="text-xl font-extrabold tracking-tight text-[#111827]">
              Perusahaan (DUDI)
            </h1>
            <p className="mt-0.5 text-xs text-gray-400">
              {stats.aktif} mitra · {stats.akunAktif} akun DUDI
            </p>
          </div>
          <button
            type="button"
            onClick={openCreateCompany}
            aria-label="Tambah Perusahaan"
            className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-xl bg-[#1B5E3A] text-white shadow-2xs transition hover:bg-[#154A2E] active:scale-95"
          >
            <Plus className="h-5 w-5" />
          </button>
        </div>

        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari perusahaan atau bidang"
            className="w-full rounded-xl border border-gray-200/90 bg-white py-2.5 pr-4 pl-10 text-xs text-gray-700 placeholder:text-gray-400 focus:border-[#1B5E3A] focus:outline-none"
          />
        </div>
      </div>

      {/* 1. KPI SUMMARY STRIP */}
      {/* Mobile: 2x2 Cards (< md) */}
      <section className="grid grid-cols-2 gap-3 md:hidden">
        <div className="rounded-2xl border border-gray-200/80 bg-white p-4">
          <p className="text-[11px] font-medium text-gray-500">Mitra Aktif</p>
          <p className="mt-1.5 text-2xl font-extrabold text-[#111827]">{stats.aktif}</p>
        </div>
        <div className="rounded-2xl border border-gray-200/80 bg-white p-4">
          <p className="text-[11px] font-medium text-gray-500">Akun DUDI</p>
          <p className="mt-1.5 text-2xl font-extrabold text-[#111827]">{stats.akunAktif}</p>
        </div>
        <div className="rounded-2xl border border-gray-200/80 bg-white p-4">
          <p className="text-[11px] font-medium text-gray-500">Siswa Ditempatkan</p>
          <p className="mt-1.5 text-2xl font-extrabold text-[#111827]">{stats.siswaDitempatkan}</p>
        </div>
        <div className="rounded-2xl border border-gray-200/80 bg-white p-4">
          <p className="text-[11px] font-medium text-gray-500">Tanpa Akun</p>
          <p
            className={`mt-1.5 text-2xl font-extrabold ${
              stats.tanpaAkun > 0 ? "text-amber-600" : "text-[#111827]"
            }`}
          >
            {stats.tanpaAkun}
          </p>
        </div>
      </section>

      {/* Tablet & Desktop: Single KPI Card dengan Tombol + Tambah Perusahaan DI DALAM Card (>= md) */}
      <section className="hidden md:flex items-center justify-between gap-4 rounded-2xl border border-gray-200/80 bg-white px-5 py-4">
        <div className="grid flex-1 grid-cols-4 divide-x divide-gray-100">
          <div className="pr-4">
            <p className="text-xs font-medium text-gray-500">Mitra Aktif</p>
            <p className="mt-1 text-2xl font-extrabold text-[#111827]">{stats.aktif}</p>
          </div>
          <div className="px-5">
            <p className="text-xs font-medium text-gray-500">
              <span className="xl:hidden">Akun DUDI</span>
              <span className="hidden xl:inline">Akun Login DUDI</span>
            </p>
            <p className="mt-1 text-2xl font-extrabold text-[#111827]">{stats.akunAktif}</p>
          </div>
          <div className="px-5">
            <p className="text-xs font-medium text-gray-500">
              <span className="xl:hidden">Siswa</span>
              <span className="hidden xl:inline">Siswa Ditempatkan</span>
            </p>
            <p className="mt-1 text-2xl font-extrabold text-[#111827]">{stats.siswaDitempatkan}</p>
          </div>
          <div className="pl-5">
            <p className="text-xs font-medium text-gray-500">
              <span className="xl:hidden">Tanpa Akun</span>
              <span className="hidden xl:inline">Belum Punya Akun</span>
            </p>
            <p
              className={`mt-1 text-2xl font-extrabold ${
                stats.tanpaAkun > 0 ? "text-amber-600" : "text-[#111827]"
              }`}
            >
              {stats.tanpaAkun}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={openCreateCompany}
          className="inline-flex shrink-0 cursor-pointer items-center gap-2 rounded-xl bg-[#1B5E3A] px-4 py-2.5 text-xs font-bold text-white shadow-2xs transition hover:bg-[#154A2E] active:scale-95"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>Tambah Perusahaan</span>
        </button>
      </section>

      {/* 2. MOBILE MODE TABS (< md) */}
      <div className="flex items-center gap-6 border-b border-gray-200/80 md:hidden overflow-x-auto">
        {[
          { key: "all", label: "Semua", count: stats.total },
          { key: "WFO", label: "WFO", count: stats.wfo },
          { key: "Hybrid", label: "Hybrid", count: stats.hybrid },
          { key: "WFH", label: "WFH", count: stats.wfh },
        ].map((tab) => {
          const active = modeFilter === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setModeFilter(tab.key)}
              className={`shrink-0 border-b-2 pb-2.5 text-xs font-bold transition ${
                active
                  ? "border-[#1B5E3A] text-[#1B5E3A]"
                  : "border-transparent text-gray-500 hover:text-gray-800"
              }`}
            >
              <span>{tab.label}</span>
              <span className="ml-1.5 text-[11px] font-medium text-gray-400">{tab.count}</span>
            </button>
          );
        })}
      </div>

      {/* MOBILE COMPANY CARDS (< md) */}
      <section className="space-y-3 md:hidden">
        {mobileDisplayedCompanies.length === 0 ? (
          <div className="rounded-2xl border border-gray-200/80 bg-white p-8 text-center text-xs text-gray-400">
            Tidak ada perusahaan mitra yang sesuai filter.
          </div>
        ) : (
          mobileDisplayedCompanies.map((comp) =>
            comp.isUnactivated ? (
              <div
                key={comp.id}
                onClick={() => setDetailCompany(comp)}
                className="cursor-pointer rounded-2xl border border-gray-200/80 bg-white p-4 shadow-2xs transition hover:border-[#1B5E3A]/40"
              >
                <div className="flex items-start justify-between gap-2.5">
                  <div className="flex items-start gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-sm font-extrabold text-amber-700">
                      {getCompanyInitial(comp.nama)}
                    </div>
                    <div>
                      <p className="text-xs font-bold text-[#111827]">{comp.nama}</p>
                      <p className="mt-0.5 flex items-center gap-1.5 text-[11px] text-gray-500">
                        <Mail className="h-3 w-3 shrink-0 text-gray-400" />
                        <span className="truncate">{comp.email || "-"}</span>
                      </p>
                    </div>
                  </div>
                  <span className="shrink-0 rounded-full bg-amber-50 px-2.5 py-0.5 text-[10px] font-bold text-amber-700">
                    Belum Aktivasi •
                  </span>
                </div>

                <div className="mt-3 flex items-start gap-2 rounded-xl border border-dashed border-amber-200/90 bg-amber-50/40 p-3 text-[11px] text-amber-800">
                  <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
                  <span>
                    Menunggu aktivasi — data alamat, bidang usaha, dan jadwal operasional perusahaan belum dilengkapi.
                  </span>
                </div>

                <div className="mt-3 flex items-center justify-between border-t border-gray-100 pt-2.5 text-[11px]">
                  <div className="flex items-center gap-2">
                    <UserCheck className="h-3.5 w-3.5 shrink-0 text-amber-600" />
                    <span className="font-bold text-[#111827]">
                      {comp.primaryAccount?.name || "-"}
                    </span>
                    <span className="text-gray-400">· Mentor</span>
                  </div>
                  <span className="font-medium text-amber-700">Belum aktivasi</span>
                </div>
              </div>
            ) : (
            <div
              key={comp.id}
              onClick={() => setDetailCompany(comp)}
              className="cursor-pointer rounded-2xl border border-gray-200/80 bg-white p-4 shadow-2xs transition hover:border-[#1B5E3A]/40"
            >
              <div className="flex items-start justify-between gap-2.5">
                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#1B5E3A]/10 text-sm font-extrabold text-[#1B5E3A]">
                    {getCompanyInitial(comp.nama)}
                  </div>
                  <div>
                    <p className="text-xs font-bold text-[#111827]">{comp.nama}</p>
                    <p className="mt-0.5 text-[11px] text-gray-400">
                      {[comp.bidang_usaha, comp.wilayah].filter(Boolean).join(" · ") || "Mitra DUDI"}
                    </p>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${modePillStyle(
                      comp.mode_kerja || "WFO"
                    )}`}
                  >
                    {comp.mode_kerja || "WFO"} •
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      comp.is_active
                        ? "bg-[#1B5E3A]/10 text-[#1B5E3A]"
                        : "bg-amber-50 text-amber-700"
                    }`}
                  >
                    {comp.is_active ? "Aktif •" : "Nonaktif •"}
                  </span>
                </div>
              </div>

              <div className="mt-3 space-y-1 text-[11px] text-gray-500">
                <p className="flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 shrink-0 text-gray-400" />
                  <span className="truncate">{comp.alamat || "Alamat kantor belum dilengkapi"}</span>
                </p>
                <p className="flex items-center gap-1.5">
                  <Mail className="h-3.5 w-3.5 shrink-0 text-gray-400" />
                  <span className="truncate">
                    {[
                      comp.email,
                      (comp.no_telp || comp.primaryAccount?.no_telp)
                        ? formatIndonesianPhone(comp.no_telp || comp.primaryAccount?.no_telp, true)
                        : null,
                    ]
                      .filter(Boolean)
                      .join(" • ") || "-"}
                  </span>
                </p>
              </div>

              {/* Inner Info Box */}
              <div className="mt-3 grid grid-cols-2 gap-3 rounded-xl bg-[#F6F7F5] p-3 text-[11px]">
                <div>
                  <p className="text-gray-400">Jam Kerja</p>
                  <p className="mt-0.5 font-bold text-[#111827]">
                    {formatTimeDot(comp.jam_masuk)} – {formatTimeDot(comp.jam_pulang)} WIB
                  </p>
                </div>
                <div className="border-l border-gray-200/80 pl-3">
                  <p className="text-gray-400">Geofencing</p>
                  <p className="mt-0.5 font-bold text-[#111827]">
                    {comp.hasGeofence ? `Radius ${comp.radius_absensi} m` : "Belum disetel"}
                  </p>
                </div>
              </div>

              {/* Footer */}
              <div
                className="mt-3 flex items-center justify-between gap-2 pt-1"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-center gap-2">
                  <UserCheck
                    className={`h-4 w-4 shrink-0 ${
                      comp.primaryAccount ? "text-[#1B5E3A]" : "text-amber-500"
                    }`}
                  />
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <p
                        className={`text-xs font-bold ${
                          comp.primaryAccount ? "text-[#111827]" : "text-amber-600"
                        }`}
                      >
                        {comp.primaryAccount ? comp.primaryAccount.name : "Belum ada PIC DUDI"}
                      </p>
                      {comp.primaryAccount && (
                        <span
                          className={`rounded-full px-1.5 py-0.5 text-[9px] font-bold ${
                            comp.primaryAccount.activated_at || !comp.primaryAccount.must_change_password
                              ? "bg-[#1B5E3A]/10 text-[#1B5E3A]"
                              : "bg-amber-50 text-amber-700"
                          }`}
                        >
                          {comp.primaryAccount.activated_at || !comp.primaryAccount.must_change_password
                            ? "Aktif"
                            : "Aktif"}
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-gray-400">
                      PIC / Mentor · {comp.activeStudentCount} siswa aktif
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => openAccountModal(comp)}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3 py-1.5 text-[11px] font-bold text-[#111827] hover:bg-gray-50"
                >
                  <KeyRound className="h-3 w-3 text-[#1B5E3A]" />
                  <span>{comp.primaryAccount ? "Kelola Akun" : "Buat Akun"}</span>
                </button>
              </div>
            </div>
            )
          )
        )}

        {filteredCompanies.length > 3 && !showAllMobile && (
          <button
            type="button"
            onClick={() => setShowAllMobile(true)}
            className="w-full rounded-2xl border border-gray-200 bg-white py-3 text-center text-xs font-bold text-[#111827] hover:bg-gray-50"
          >
            Lihat semua {filteredCompanies.length} perusahaan
          </button>
        )}
      </section>

      {/* 3. TABLET & DESKTOP MAIN SECTION (>= md) */}
      <section className="hidden md:block rounded-2xl border border-gray-200/80 bg-white p-5 sm:p-6">
        {/* Filter Toolbar */}
        <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-4 border-b border-gray-100 pb-4">
          {/* Mode Tabs */}
          <div className="flex items-center gap-6">
            {[
              { key: "all", label: "Semua Mitra", count: stats.total },
              { key: "WFO", label: "WFO", count: stats.wfo },
              { key: "Hybrid", label: "Hybrid", count: stats.hybrid },
              { key: "WFH", label: "WFH", count: stats.wfh },
            ].map((tab) => {
              const active = modeFilter === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setModeFilter(tab.key)}
                  className={`relative cursor-pointer pb-2 text-xs font-bold transition ${
                    active ? "text-[#1B5E3A]" : "text-gray-500 hover:text-gray-800"
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`ml-1.5 rounded-md px-1.5 py-0.5 text-[11px] ${
                      active ? "bg-[#1B5E3A]/10 text-[#1B5E3A]" : "bg-gray-100 text-gray-500"
                    }`}
                  >
                    {tab.count}
                  </span>
                  {active && (
                    <span className="absolute inset-x-0 -bottom-[17px] h-[2px] bg-[#1B5E3A]" />
                  )}
                </button>
              );
            })}
          </div>

          {/* Right Dropdowns & Search */}
          <div className="flex flex-wrap items-center gap-2.5">
            {/* Tablet Search Input */}
            <div className="relative flex-1 xl:hidden">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari perusahaan atau bidang"
                className="w-full rounded-xl border border-gray-200 bg-white py-2 pr-3 pl-9 text-xs text-gray-700 placeholder:text-gray-400 focus:border-[#1B5E3A] focus:outline-none"
              />
            </div>

            <div className="relative">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="appearance-none rounded-xl border border-gray-200 bg-white py-2 pr-8 pl-3.5 text-xs font-semibold text-gray-700 focus:border-[#1B5E3A] focus:outline-none"
              >
                <option value="all">Semua Status</option>
                <option value="active">Aktif</option>
                <option value="inactive">Belum Aktif / Nonaktif</option>
              </select>
              <ChevronDown className="pointer-events-none absolute top-1/2 right-2.5 h-3.5 w-3.5 -translate-y-1/2 text-gray-400" />
            </div>

            <div className="relative">
              <MapPin className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-gray-400" />
              <select
                value={wilayahFilter}
                onChange={(e) => setWilayahFilter(e.target.value)}
                className="appearance-none rounded-xl border border-gray-200 bg-white py-2 pr-8 pl-8 text-xs font-semibold text-gray-700 focus:border-[#1B5E3A] focus:outline-none"
              >
                <option value="all">Semua Wilayah</option>
                {wilayahOptions.map((w) => (
                  <option key={w} value={w}>
                    {w}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute top-1/2 right-2.5 h-3.5 w-3.5 -translate-y-1/2 text-gray-400" />
            </div>

            {/* Desktop Search Input */}
            <div className="relative hidden xl:block">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari DUDI"
                className="w-48 rounded-xl border border-gray-200 bg-[#F6F7F5] py-2 pr-3 pl-9 text-xs text-gray-700 placeholder:text-gray-400 focus:border-[#1B5E3A] focus:bg-white focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* Company Cards Grid: 2 Columns on Desktop (xl), 1 Column on Tablet (md) */}
        {filteredCompanies.length === 0 ? (
          <div className="mt-5 rounded-2xl border border-dashed border-gray-200 py-14 text-center text-xs text-gray-400">
            Tidak ada perusahaan mitra yang sesuai dengan filter saat ini.
          </div>
        ) : (
          <div className="mt-5 grid grid-cols-1 gap-4 xl:grid-cols-2">
            {filteredCompanies.map((comp) => {
              if (comp.isUnactivated) {
                return (
                  <div
                    key={comp.id}
                    className="flex flex-col justify-between rounded-2xl border border-gray-200/80 bg-white p-5 transition hover:border-[#1B5E3A]/40"
                  >
                    <div className="flex flex-1 flex-col">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-sm font-extrabold text-amber-700">
                          {getCompanyInitial(comp.nama)}
                        </div>
                        <div>
                          <h2 className="text-sm font-bold text-[#111827]">{comp.nama}</h2>
                          <p className="mt-1 inline-flex items-center gap-1.5 text-xs text-gray-500">
                            <Mail className="h-3.5 w-3.5 shrink-0 text-gray-400" />
                            <span>{comp.email || "-"}</span>
                          </p>
                        </div>
                      </div>

                      <div
                        className="relative flex shrink-0 items-center gap-1.5"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-[10px] font-bold text-amber-700">
                          Belum Aktivasi •
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setOpenMenuId((prev) => (prev === comp.id ? null : comp.id))
                          }
                          aria-label="Menu opsi perusahaan"
                          className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg text-gray-400 transition hover:bg-gray-100 hover:text-gray-700"
                        >
                          <MoreVertical className="h-4 w-4" />
                        </button>
                        {openMenuId === comp.id && (
                          <div className="absolute top-8 right-0 z-30 w-44 rounded-xl border border-gray-200 bg-white p-1 text-left text-xs shadow-lg">
                            <button
                              type="button"
                              onClick={() => {
                                setOpenMenuId(null);
                                openEditCompany(comp);
                              }}
                              className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 font-medium text-gray-700 hover:bg-gray-50"
                            >
                              <Pencil className="h-3.5 w-3.5 text-gray-400" />
                              <span>Lengkapi Data</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setOpenMenuId(null);
                                handleToggleCompanyActive(comp);
                              }}
                              className={`flex w-full cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 font-medium ${
                                comp.is_active
                                  ? "text-rose-600 hover:bg-rose-50"
                                  : "text-[#1B5E3A] hover:bg-[#1B5E3A]/8"
                              }`}
                            >
                              <Power className="h-3.5 w-3.5" />
                              <span>{comp.is_active ? "Nonaktifkan Mitra" : "Aktifkan Mitra"}</span>
                            </button>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="my-4 flex flex-1 flex-col justify-center rounded-xl border border-dashed border-amber-200/90 bg-amber-50/40 p-4">
                      <div className="flex items-start gap-2.5">
                        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                        <div className="space-y-1">
                          <p className="text-xs font-bold text-amber-900">
                            Menunggu Aktivasi &amp; Kelengkapan Data DUDI
                          </p>
                          <p className="text-[11px] leading-relaxed text-amber-800/85">
                            Detail alamat kantor, bidang usaha, kontak, serta jadwal kerja belum ditampilkan karena akun perusahaan belum melengkapi profilnya.
                          </p>
                        </div>
                      </div>
                    </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 pt-3.5">
                      <div className="flex items-center gap-2.5">
                        <UserCheck className="h-4 w-4 shrink-0 text-amber-600" />
                        <div>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <p className="text-xs font-bold text-[#111827]">
                              {comp.primaryAccount?.name || "-"}
                            </p>
                            <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-700">
                              Belum Aktivasi
                            </span>
                          </div>
                          <p className="text-[11px] text-gray-400">
                            Mentor / PIC · Data perusahaan belum dilengkapi
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openAccountModal(comp)}
                          className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3 py-1.5 text-[11px] font-bold text-[#111827] transition hover:bg-gray-50 active:scale-95"
                        >
                          <KeyRound className="h-3 w-3 text-[#1B5E3A]" />
                          <span>Kelola Akun</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setDetailCompany(comp)}
                          className="inline-flex cursor-pointer items-center rounded-xl border border-gray-200 bg-white px-3 py-1.5 text-[11px] font-bold text-gray-600 transition hover:bg-gray-50 active:scale-95"
                        >
                          Detail
                        </button>
                      </div>
                    </div>
                  </div>
                );
              }
              const mapsUrl = `https://www.google.com/maps?q=${comp.latitude},${comp.longitude}`;
              return (
                <div
                  key={comp.id}
                  className="flex flex-col justify-between rounded-2xl border border-gray-200/80 bg-white p-5 transition hover:border-[#1B5E3A]/40"
                >
                  <div>
                    {/* Card Header */}
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#1B5E3A]/10 text-sm font-extrabold text-[#1B5E3A]">
                          {getCompanyInitial(comp.nama)}
                        </div>
                        <div>
                          <h2 className="text-sm font-bold text-[#111827]">{comp.nama}</h2>
                          <p className="mt-0.5 text-[11px] text-gray-400">
                            {[comp.bidang_usaha, comp.wilayah].filter(Boolean).join(" · ") || "Mitra DUDI"}
                          </p>
                        </div>
                      </div>

                      <div
                        className="relative flex shrink-0 items-center gap-1.5"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${modePillStyle(
                            comp.mode_kerja || "WFO"
                          )}`}
                        >
                          {comp.mode_kerja || "WFO"} •
                        </span>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                            comp.is_active
                              ? "bg-[#1B5E3A]/10 text-[#1B5E3A]"
                              : "bg-amber-50 text-amber-700"
                          }`}
                        >
                          {comp.is_active ? "Aktif •" : "Belum Aktif •"}
                        </span>

                        <button
                          type="button"
                          onClick={() =>
                            setOpenMenuId((prev) => (prev === comp.id ? null : comp.id))
                          }
                          aria-label="Menu opsi perusahaan"
                          className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg text-gray-400 transition hover:bg-gray-100 hover:text-gray-700"
                        >
                          <MoreVertical className="h-4 w-4" />
                        </button>

                        {openMenuId === comp.id && (
                          <div className="absolute top-8 right-0 z-30 w-44 rounded-xl border border-gray-200 bg-white p-1 text-left text-xs shadow-lg">
                            <button
                              type="button"
                              onClick={() => {
                                setOpenMenuId(null);
                                openEditCompany(comp);
                              }}
                              className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 font-medium text-gray-700 hover:bg-gray-50"
                            >
                              <Pencil className="h-3.5 w-3.5 text-gray-400" />
                              <span>Ubah Jadwal & GPS</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setOpenMenuId(null);
                                handleToggleCompanyActive(comp);
                              }}
                              className={`flex w-full cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 font-medium ${
                                comp.is_active
                                  ? "text-rose-600 hover:bg-rose-50"
                                  : "text-[#1B5E3A] hover:bg-[#1B5E3A]/8"
                              }`}
                            >
                              <Power className="h-3.5 w-3.5" />
                              <span>{comp.is_active ? "Nonaktifkan Mitra" : "Aktifkan Mitra"}</span>
                            </button>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Address & Contact */}
                    <div className="mt-3 space-y-1.5 text-xs text-gray-500">
                      <p className="flex items-center gap-2">
                        <MapPin className="h-3.5 w-3.5 shrink-0 text-gray-400" />
                        <span>{comp.alamat || "Alamat kantor belum dilengkapi"}</span>
                      </p>
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-gray-400">
                        <span className="inline-flex items-center gap-1.5">
                          <Mail className="h-3.5 w-3.5 shrink-0" />
                          <span>{comp.email || "-"}</span>
                          {comp.email && (
                            <span className="rounded bg-gray-100 px-1.5 py-0.5 text-[10px] font-semibold text-gray-500">
                              Email DUDI
                            </span>
                          )}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <Phone className="h-3.5 w-3.5 shrink-0" />
                          {(comp.no_telp || comp.primaryAccount?.no_telp)
                            ? formatIndonesianPhone(comp.no_telp || comp.primaryAccount?.no_telp, true)
                            : "-"}
                        </span>
                      </div>
                    </div>

                    {/* Inner Box: Jam Kerja & Geofencing Kantor */}
                    <div className="mt-3.5 grid grid-cols-2 gap-4 rounded-xl bg-[#F6F7F5] p-3.5 text-xs">
                      <div>
                        <p className="text-[11px] font-medium text-gray-400">
                          Jam Kerja & Toleransi
                        </p>
                        <p className="mt-1 font-bold text-[#111827]">
                          {formatTimeDot(comp.jam_masuk)} – {formatTimeDot(comp.jam_pulang)} WIB
                        </p>
                        <p className="mt-0.5 text-[11px] text-gray-400">
                          Toleransi {comp.toleransi_telat ?? 15} menit
                        </p>
                      </div>

                      <div className="border-l border-gray-200/80 pl-4">
                        <p className="text-[11px] font-medium text-gray-400">Geofencing Kantor</p>
                        <p className="mt-1 font-bold text-[#111827]">
                          {comp.hasGeofence ? `Radius ${comp.radius_absensi} m` : "Belum disetel"}
                        </p>
                        {comp.hasGeofence ? (
                          <a
                            href={mapsUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="mt-0.5 inline-flex items-center gap-1 text-[11px] font-semibold text-gray-500 hover:text-[#1B5E3A] hover:underline"
                          >
                            <MapPin className="h-3 w-3" />
                            <span>Lihat peta</span>
                          </a>
                        ) : (
                          <button
                            type="button"
                            onClick={() => openEditCompany(comp)}
                            className="mt-0.5 inline-flex cursor-pointer items-center gap-1 text-[11px] font-semibold text-[#1B5E3A] hover:underline"
                          >
                            <MapPin className="h-3 w-3" />
                            <span>Atur radius</span>
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Hari Kerja */}
                    <div className="mt-3 flex flex-wrap items-center gap-1.5">
                      <span className="mr-1 text-[11px] text-gray-400">Hari kerja</span>
                      {DISPLAY_DAYS.map((hari) => {
                        const active = (comp.hari_kerja || []).includes(hari);
                        return (
                          <span
                            key={hari}
                            className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${
                              active
                                ? "bg-gray-100 text-gray-700"
                                : "bg-gray-50 text-gray-300"
                            }`}
                          >
                            {hari.slice(0, 3)}
                          </span>
                        );
                      })}
                    </div>
                  </div>

                  {/* Card Footer: Akun DUDI & Siswa PKL + Action Buttons */}
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 pt-3.5">
                    <button
                      type="button"
                      onClick={() => setDetailCompany(comp)}
                      className="flex cursor-pointer items-center gap-2.5 text-left"
                    >
                      <UserCheck
                        className={`h-4 w-4 shrink-0 ${
                          comp.primaryAccount ? "text-[#1B5E3A]" : "text-amber-500"
                        }`}
                      />
                      <div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <p
                            className={`text-xs font-bold ${
                              comp.primaryAccount ? "text-[#111827]" : "text-amber-600"
                            }`}
                          >
                            {comp.primaryAccount ? comp.primaryAccount.name : "Belum ada PIC / Akun DUDI"}
                          </p>
                          {comp.primaryAccount && (
                            <span
                              className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                comp.primaryAccount.activated_at || !comp.primaryAccount.must_change_password
                                  ? "bg-[#1B5E3A]/10 text-[#1B5E3A]"
                                  : "bg-amber-50 text-amber-700"
                              }`}
                            >
                              {comp.primaryAccount.activated_at || !comp.primaryAccount.must_change_password
                                ? "Akun Aktif"
                                : "Aktif"}
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-gray-400">
                          PIC / Pembimbing Industri · {comp.activeStudentCount} siswa PKL aktif
                        </p>
                      </div>
                    </button>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openAccountModal(comp)}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3 py-1.5 text-[11px] font-bold text-[#111827] transition hover:bg-gray-50 active:scale-95"
                      >
                        <KeyRound className="h-3 w-3 text-[#1B5E3A]" />
                        <span>{comp.primaryAccount ? "Kelola Akun" : "Kirim Undangan"}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setDetailCompany(comp)}
                        className="inline-flex cursor-pointer items-center rounded-xl border border-gray-200 bg-white px-3 py-1.5 text-[11px] font-bold text-gray-600 transition hover:bg-gray-50 active:scale-95"
                      >
                        Detail
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* MODAL TAMBAH / EDIT PERUSAHAAN & JADWAL */}
      {companyModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-gray-200 bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between border-b border-gray-100 pb-4">
              <div>
                <h2 className="text-base font-bold text-[#111827]">
                  {editingCompany
                    ? "Edit Perusahaan & Jadwal Kerja"
                    : "Tambah Perusahaan Mitra (DUDI)"}
                </h2>
                <p className="mt-0.5 text-xs text-gray-500">
                  {editingCompany
                    ? "Konfigurasi titik koordinat GPS geofencing, radius absensi, mode kerja, dan jam operasional."
                    : "Masukkan nama perusahaan, nama PIC, dan email DUDI. Akun login DUDI akan langsung aktif tanpa kode aktivasi."}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCompanyModalOpen(false)}
                className="cursor-pointer rounded-xl p-1.5 text-gray-400 hover:bg-gray-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveCompany} noValidate className="mt-4 space-y-4 text-xs">
              {companyError && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 font-medium text-rose-700">
                  {companyError}
                </div>
              )}

              {!editingCompany ? (
                <>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block font-semibold text-gray-700">Nama Perusahaan *</label>
                      <input
                        type="text"
                        value={companyForm.nama}
                        onChange={(e) => {
                          setCompanyForm({ ...companyForm, nama: e.target.value });
                          setCompanyFieldErrors((prev) => ({ ...prev, nama: undefined }));
                        }}
                        placeholder="PT Telkom Indonesia"
                        className={`w-full rounded-xl border px-3 py-2 text-gray-800 outline-none ${companyFieldErrors.nama ? "border-rose-400 bg-rose-50/30 focus:ring-2 focus:ring-rose-200" : "border-gray-200 focus:border-[#1B5E3A]"}`}
                      />
                      {companyFieldErrors.nama && (
                        <p className="mt-1 text-[11px] font-medium text-rose-600">{companyFieldErrors.nama}</p>
                      )}
                    </div>
                    <div>
                      <label className="mb-1 block font-semibold text-gray-700">
                        Nama PIC / Mentor Industri *
                      </label>
                      <input
                        type="text"
                        value={companyForm.pic_name || ""}
                        onChange={(e) => {
                          setCompanyForm({ ...companyForm, pic_name: e.target.value });
                          setCompanyFieldErrors((prev) => ({ ...prev, pic_name: undefined }));
                        }}
                        placeholder="Budi Santoso"
                        className={`w-full rounded-xl border px-3 py-2 text-gray-800 outline-none ${companyFieldErrors.pic_name ? "border-rose-400 bg-rose-50/30 focus:ring-2 focus:ring-rose-200" : "border-gray-200 focus:border-[#1B5E3A]"}`}
                      />
                      {companyFieldErrors.pic_name && (
                        <p className="mt-1 text-[11px] font-medium text-rose-600">{companyFieldErrors.pic_name}</p>
                      )}
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block font-semibold text-gray-700">
                      Email Perusahaan & Login DUDI *
                    </label>
                    <input
                      type="email"
                      value={companyForm.email}
                      onChange={(e) => {
                        setCompanyForm({ ...companyForm, email: e.target.value });
                        setCompanyFieldErrors((prev) => ({ ...prev, email: undefined }));
                      }}
                      placeholder="hrd@perusahaan.co.id"
                      className={`w-full rounded-xl border px-3 py-2 text-gray-800 outline-none ${companyFieldErrors.email ? "border-rose-400 bg-rose-50/30 focus:ring-2 focus:ring-rose-200" : "border-gray-200 focus:border-[#1B5E3A]"}`}
                    />
                    {companyFieldErrors.email ? (
                      <p className="mt-1 text-[11px] font-medium text-rose-600">{companyFieldErrors.email}</p>
                    ) : (
                      <p className="mt-1 text-[11px] text-gray-500">
                        Satu email ini dipakai sebagai kontak resmi perusahaan sekaligus akun login mentor industri.
                      </p>
                    )}
                  </div>
                </>
              ) : (
                <>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-semibold text-gray-700">Nama Perusahaan *</label>
                  <input
                    type="text"
                    value={companyForm.nama}
                    onChange={(e) => setCompanyForm({ ...companyForm, nama: e.target.value })}
                    placeholder="PT Telkom Indonesia"
                    className="w-full rounded-xl border border-gray-200 px-3 py-2 text-gray-800"
                    required
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-gray-700">Bidang Usaha</label>
                  <input
                    type="text"
                    value={companyForm.bidang_usaha}
                    onChange={(e) =>
                      setCompanyForm({ ...companyForm, bidang_usaha: e.target.value })
                    }
                    placeholder="Teknologi & Telekomunikasi"
                    className="w-full rounded-xl border border-gray-200 px-3 py-2 text-gray-800"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block font-semibold text-gray-700">
                  Alamat Lengkap Kantor *
                </label>
                <input
                  type="text"
                  value={companyForm.alamat}
                  onChange={(e) => setCompanyForm({ ...companyForm, alamat: e.target.value })}
                  placeholder="Jl. Letjen S. Parman No. 12, Jakarta Barat"
                  className="w-full rounded-xl border border-gray-200 px-3 py-2 text-gray-800"
                  required
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-semibold text-gray-700">
                    Email Perusahaan & Login DUDI
                  </label>
                  <input
                    type="email"
                    value={companyForm.email}
                    onChange={(e) => setCompanyForm({ ...companyForm, email: e.target.value })}
                    placeholder="hrd@perusahaan.co.id"
                    className="w-full rounded-xl border border-gray-200 px-3 py-2 text-gray-800"
                  />
                  <p className="mt-1 text-[11px] text-gray-500">
                    Perubahan email otomatis memperbarui email akun login mentor DUDI.
                  </p>
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-gray-700">No. Telepon Kantor</label>
                  <input
                    type="text"
                    value={companyForm.no_telp}
                    onChange={(e) => setCompanyForm({ ...companyForm, no_telp: formatIndonesianPhone(e.target.value, false) })}
                    onBlur={(e) => setCompanyForm({ ...companyForm, no_telp: formatIndonesianPhone(e.target.value, true) })}
                    placeholder="+62 812-xxxx-xxxx / 0761-xxxxxx"
                    className="w-full rounded-xl border border-gray-200 px-3 py-2 text-gray-800"
                  />
                </div>
              </div>

              <div className="space-y-3 rounded-2xl border border-[#1B5E3A]/15 bg-[#F6F7F5] p-4">
                <p className="font-bold text-[#111827]">Jadwal & Mode Kerja Dinamis</p>

                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <div>
                    <label className="mb-1 block font-semibold text-gray-700">Mode Kerja</label>
                    <SelectField
                      value={companyForm.mode_kerja}
                      onChange={(v) => setCompanyForm({ ...companyForm, mode_kerja: v })}
                      options={[
                        { value: "WFO", label: "WFO" },
                        { value: "Hybrid", label: "Hybrid" },
                        { value: "WFH", label: "WFH" },
                      ]}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-semibold text-gray-700">Jam Masuk</label>
                    <input
                      type="time"
                      value={companyForm.jam_masuk}
                      onChange={(e) =>
                        setCompanyForm({ ...companyForm, jam_masuk: e.target.value })
                      }
                      className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-gray-800"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-semibold text-gray-700">Jam Pulang</label>
                    <input
                      type="time"
                      value={companyForm.jam_pulang}
                      onChange={(e) =>
                        setCompanyForm({ ...companyForm, jam_pulang: e.target.value })
                      }
                      className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-gray-800"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-semibold text-gray-700">Toleransi (Menit)</label>
                    <input
                      type="number"
                      min={0}
                      max={120}
                      value={companyForm.toleransi_telat}
                      onChange={(e) =>
                        setCompanyForm({ ...companyForm, toleransi_telat: e.target.value })
                      }
                      className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-gray-800"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block font-semibold text-gray-700">Hari Kerja Aktif *</label>
                  <div className="flex flex-wrap gap-1.5">
                    {HARI_OPTIONS.map((hari) => {
                      const selected = companyForm.hari_kerja.includes(hari);
                      return (
                        <button
                          key={hari}
                          type="button"
                          onClick={() => toggleHariKerja(hari)}
                          className={`cursor-pointer rounded-xl border px-3 py-1.5 text-[11px] font-semibold transition ${
                            selected
                              ? "border-[#1B5E3A] bg-[#1B5E3A] text-white"
                              : "border-gray-200 bg-white text-gray-600 hover:bg-gray-50"
                          }`}
                        >
                          {hari}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <CompanyLocationPicker
                latitude={companyForm.latitude}
                longitude={companyForm.longitude}
                radius={companyForm.radius_absensi}
                onChangeCoords={(lat, lng) =>
                  setCompanyForm((prev) => ({ ...prev, latitude: lat, longitude: lng }))
                }
                onChangeRadius={(val) =>
                  setCompanyForm((prev) => ({ ...prev, radius_absensi: val }))
                }
              />

              </>
              )}

              <div className="flex items-center justify-end gap-2 border-t border-gray-100 pt-4">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => setCompanyModalOpen(false)}
                  className="cursor-pointer rounded-xl border border-gray-200 bg-white px-4 py-2 font-semibold text-gray-600 hover:bg-gray-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#1B5E3A] px-4 py-2 font-bold text-white hover:bg-[#154A2E] disabled:opacity-50"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>
                    {submitting
                      ? "Menyimpan..."
                      : editingCompany
                      ? "Simpan Pengaturan"
                      : "Simpan Perusahaan"}
                  </span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL KELOLA / BUAT AKUN LOGIN DUDI (1 PERUSAHAAN = 1 AKUN) */}
      {accountModalCompany && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-2xl border border-gray-200 bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between border-b border-gray-100 pb-3">
              <div>
                <h2 className="text-base font-bold text-[#111827]">
                  {accountModalCompany.primaryAccount
                    ? "Kelola Akun Login DUDI"
                    : "Buat Akun Login DUDI"}
                </h2>
                <p className="mt-0.5 text-xs text-gray-500">
                  {accountModalCompany.nama} · 1 akun untuk memantau seluruh siswa PKL di kantor ini.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAccountModalCompany(null)}
                className="cursor-pointer rounded-lg p-1 text-gray-400 hover:bg-gray-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveCompanyAccount} noValidate className="mt-4 space-y-3 text-xs">
              {accountError && (
                <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 font-medium text-rose-700">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{accountError}</span>
                </div>
              )}

              <div>
                <label className="mb-1 block font-semibold text-gray-700">
                  Nama PIC / Pembimbing Industri *
                </label>
                <input
                  type="text"
                  value={accountForm.name}
                  onChange={(e) => {
                    setAccountForm({ ...accountForm, name: e.target.value });
                    setAccountFieldErrors((prev) => ({ ...prev, name: undefined }));
                  }}
                  placeholder="Contoh: Budi Santoso (HRD / Pembimbing)"
                  className={`w-full rounded-xl border px-3 py-2 text-gray-800 outline-none ${accountFieldErrors.name ? "border-rose-400 bg-rose-50/30 focus:ring-2 focus:ring-rose-200" : "border-gray-200 focus:border-[#1B5E3A]"}`}
                />
                {accountFieldErrors.name && (
                  <p className="mt-1 text-[11px] font-medium text-rose-600">{accountFieldErrors.name}</p>
                )}
              </div>

              <div>
                <label className="mb-1 block font-semibold text-gray-700">Email Login DUDI *</label>
                <input
                  type="email"
                  value={accountForm.email}
                  onChange={(e) => {
                    setAccountForm({ ...accountForm, email: e.target.value });
                    setAccountFieldErrors((prev) => ({ ...prev, email: undefined }));
                  }}
                  placeholder="hrd@perusahaan.co.id"
                  className={`w-full rounded-xl border px-3 py-2 text-gray-800 outline-none ${accountFieldErrors.email ? "border-rose-400 bg-rose-50/30 focus:ring-2 focus:ring-rose-200" : "border-gray-200 focus:border-[#1B5E3A]"}`}
                />
                {accountFieldErrors.email && (
                  <p className="mt-1 text-[11px] font-medium text-rose-600">{accountFieldErrors.email}</p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block font-semibold text-gray-700">No. WhatsApp / Telp</label>
                  <input
                    type="text"
                    value={accountForm.no_telp}
                    onChange={(e) => setAccountForm({ ...accountForm, no_telp: formatIndonesianPhone(e.target.value, false) })}
                    onBlur={(e) => setAccountForm({ ...accountForm, no_telp: formatIndonesianPhone(e.target.value, true) })}
                    placeholder="+62 812-xxxx-xxxx"
                    className="w-full rounded-xl border border-gray-200 px-3 py-2 text-gray-800"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-gray-700">Jabatan</label>
                  <input
                    type="text"
                    value={accountForm.jabatan}
                    onChange={(e) => setAccountForm({ ...accountForm, jabatan: e.target.value })}
                    className="w-full rounded-xl border border-gray-200 px-3 py-2 text-gray-800"
                  />
                </div>
              </div>

              {!accountModalCompany.primaryAccount && (
                <p className="rounded-xl border border-[#1B5E3A]/15 bg-[#F6F7F5] px-3 py-2.5 text-[11px] text-gray-600">
                  Akun login DUDI akan langsung aktif dan dapat masuk menggunakan email di atas serta kata sandi bawaan (sipkl12345).
                </p>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-gray-100 pt-3">
                {accountModalCompany.primaryAccount ? (
                  <button
                    type="button"
                    onClick={() => handleResetCompanyAccountPassword(accountModalCompany)}
                    className="cursor-pointer rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 font-semibold text-amber-800 hover:bg-amber-100"
                  >
                    Atur Ulang Kata Sandi
                  </button>
                ) : (
                  <span />
                )}

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setAccountModalCompany(null)}
                    className="cursor-pointer rounded-xl border border-gray-200 px-4 py-2 font-semibold text-gray-600"
                  >
                    Tutup
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="cursor-pointer rounded-xl bg-[#1B5E3A] px-4 py-2 font-bold text-white hover:bg-[#154A2E] disabled:opacity-50"
                  >
                    {submitting
                      ? "Menyimpan..."
                      : accountModalCompany.primaryAccount
                      ? "Simpan Perubahan"
                      : "Buat Akun DUDI"}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL DETAIL PERUSAHAAN & DAFTAR SISWA PKL */}
      {detailCompany && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-gray-200 bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between border-b border-gray-100 pb-4">
              <div className="flex items-start gap-3">
                <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-base font-extrabold ${detailCompany.isUnactivated ? "bg-amber-50 text-amber-700" : "bg-[#1B5E3A]/10 text-[#1B5E3A]"}`}>
                  {getCompanyInitial(detailCompany.nama)}
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-base font-bold text-[#111827]">{detailCompany.nama}</h2>
                    {detailCompany.isUnactivated && (
                      <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-[10px] font-bold text-amber-700">
                        Belum Aktivasi
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-xs text-gray-500">
                    {detailCompany.isUnactivated
                      ? detailCompany.email || "-"
                      : [detailCompany.bidang_usaha, detailCompany.wilayah].filter(Boolean).join(" · ")}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDetailCompany(null)}
                className="cursor-pointer rounded-lg p-1.5 text-gray-400 hover:bg-gray-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {detailCompany.isUnactivated ? (
              <div className="mt-4 space-y-4 text-xs">
                <div className="grid grid-cols-1 gap-3 rounded-xl bg-[#F6F7F5] p-4 sm:grid-cols-3">
                  <div>
                    <p className="text-[11px] text-gray-400">Nama Perusahaan</p>
                    <p className="mt-0.5 font-bold text-[#111827]">{detailCompany.nama}</p>
                  </div>
                  <div>
                    <p className="text-[11px] text-gray-400">Email</p>
                    <p className="mt-0.5 break-all font-bold text-[#111827]">{detailCompany.email || "-"}</p>
                  </div>
                  <div>
                    <p className="text-[11px] text-gray-400">Nama Mentor</p>
                    <p className="mt-0.5 font-bold text-[#111827]">{detailCompany.primaryAccount?.name || "-"}</p>
                  </div>
                </div>
                <div className="rounded-xl border border-amber-200/80 bg-amber-50/70 px-4 py-3 text-amber-800">
                  Perusahaan ini <strong>belum aktivasi</strong> karena data profil perusahaan dan jadwal operasional belum dilengkapi.
                </div>
                <div className="flex flex-wrap justify-end gap-2 border-t border-gray-100 pt-3">
                  <button
                    type="button"
                    onClick={() => setDetailCompany(null)}
                    className="cursor-pointer rounded-xl border border-gray-200 px-3.5 py-2 font-semibold text-gray-600 hover:bg-gray-50"
                  >
                    Tutup
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const target = detailCompany;
                      setDetailCompany(null);
                      openEditCompany(target);
                    }}
                    className="cursor-pointer rounded-xl bg-[#1B5E3A] px-4 py-2 font-bold text-white hover:bg-[#154A2E]"
                  >
                    Lengkapi Data Perusahaan
                  </button>
                </div>
              </div>
            ) : (
            <div className="mt-4 space-y-4 text-xs">
              <div className="grid grid-cols-1 gap-3 rounded-xl bg-[#F6F7F5] p-4 sm:grid-cols-2">
                <div>
                  <p className="text-[11px] text-gray-400">Akun Login DUDI</p>
                  <p className="mt-0.5 font-bold text-[#111827]">
                    {detailCompany.primaryAccount?.name || "Belum dibuat"}
                  </p>
                  <p className="text-[11px] text-gray-500">
                    {detailCompany.primaryAccount?.email || detailCompany.email || "-"}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-gray-400">Geofencing & Jam Kerja</p>
                  <p className="mt-0.5 font-bold text-[#111827]">
                    {formatTimeDot(detailCompany.jam_masuk)} –{" "}
                    {formatTimeDot(detailCompany.jam_pulang)} WIB (Radius{" "}
                    {detailCompany.radius_absensi} m)
                  </p>
                  <a
                    href={`https://www.google.com/maps?q=${detailCompany.latitude},${detailCompany.longitude}`}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-0.5 inline-flex items-center gap-1 font-semibold text-[#1B5E3A] hover:underline"
                  >
                    Buka Koordinat di Google Maps <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between pb-2">
                  <h3 className="flex items-center gap-1.5 font-bold text-[#111827]">
                    <Users className="h-4 w-4 text-[#1B5E3A]" />
                    Siswa PKL Aktif ({detailCompany.activeStudentCount})
                  </h3>
                </div>

                {(detailCompany.activePlacements || []).length === 0 ? (
                  <p className="rounded-xl border border-dashed border-gray-200 py-6 text-center text-gray-400">
                    Belum ada siswa PKL aktif di perusahaan ini.
                  </p>
                ) : (
                  <div className="divide-y divide-gray-100 rounded-xl border border-gray-200/80">
                    {detailCompany.activePlacements.map((p) => (
                      <div key={p.id} className="flex items-center justify-between gap-3 px-3.5 py-2.5">
                        <div>
                          <p className="font-bold text-[#111827]">
                            {p.siswa?.name || `Siswa #${p.siswa_id}`}
                          </p>
                          <p className="text-[11px] text-gray-400">
                            {p.siswa?.kelas || "-"} · Pembimbing: {p.guru?.name || "-"}
                          </p>
                        </div>
                        <span className="rounded-full bg-[#1B5E3A]/10 px-2.5 py-0.5 text-[10px] font-bold text-[#1B5E3A]">
                          Aktif
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex flex-wrap justify-end gap-2 border-t border-gray-100 pt-3">
                <button
                  type="button"
                  onClick={() => {
                    const target = detailCompany;
                    setDetailCompany(null);
                    openAccountModal(target);
                  }}
                  className="cursor-pointer rounded-xl border border-gray-200 px-3.5 py-2 font-semibold text-gray-700 hover:bg-gray-50"
                >
                  {detailCompany.primaryAccount ? "Kelola Akun DUDI" : "Buat Akun DUDI"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const target = detailCompany;
                    setDetailCompany(null);
                    openEditCompany(target);
                  }}
                  className="cursor-pointer rounded-xl bg-[#1B5E3A] px-4 py-2 font-bold text-white hover:bg-[#154A2E]"
                >
                  Edit Jadwal & GPS
                </button>
              </div>
            </div>
            )}
          </div>
        </div>
      )}

      {/* DIALOG KONFIRMASI GLOBAL */}
      <ConfirmDialog
        open={Boolean(confirmDialog)}
        title={confirmDialog?.title}
        description={confirmDialog?.description}
        confirmLabel={confirmDialog?.confirmLabel}
        variant={confirmDialog?.variant || "warning"}
        loading={confirmLoading}
        onCancel={() => !confirmLoading && setConfirmDialog(null)}
        onConfirm={async () => {
          if (!confirmDialog?.action) return;
          setConfirmLoading(true);
          try {
            await confirmDialog.action();
            setConfirmDialog(null);
          } finally {
            setConfirmLoading(false);
          }
        }}
      />
    </div>
  );
}
