import { useEffect, useMemo, useState } from "react";
import {
  Building2,
  Calendar,
  CalendarOff,
  Clock,
  ExternalLink,
  MapPin,
  Pencil,
  Plus,
  Power,
  Search,
  Trash2,
  Users,
  X,
} from "lucide-react";
import CompanyLocationPicker from "../../component/admin/CompanyLocationPicker";
import { getAdminSession } from "../../utils/adminAuth";
import {
  adminApi,
  DAY_NAME_TO_INDEX,
  loadAdminState,
  onAdminDataChange,
  syncAdminFromApi,
} from "../../utils/adminData";

const HARI_OPTIONS = ["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu", "Minggu"];

const MODE_BADGE = {
  WFO: "border-sky-200 bg-sky-50 text-sky-700",
  WFH: "border-emerald-200 bg-emerald-50 text-emerald-700",
  Hybrid: "border-indigo-200 bg-indigo-50 text-indigo-700",
};

const EMPTY_COMPANY_FORM = {
  nama: "",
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

const EMPTY_HOLIDAY_FORM = {
  perusahaan_id: "",
  tanggal: "",
  keterangan: "",
};

export default function AdminPerusahaan() {
  const [admin] = useState(() => getAdminSession());
  const [state, setState] = useState(() => loadAdminState());
  const [modeFilter, setModeFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [search, setSearch] = useState("");

  const [companyModalOpen, setCompanyModalOpen] = useState(false);
  const [editingCompany, setEditingCompany] = useState(null);
  const [companyForm, setCompanyForm] = useState(EMPTY_COMPANY_FORM);
  const [companyError, setCompanyError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const [holidayModalOpen, setHolidayModalOpen] = useState(false);
  const [holidayForm, setHolidayForm] = useState(EMPTY_HOLIDAY_FORM);
  const [holidayError, setHolidayError] = useState("");

  useEffect(() => {
    const refresh = () => setState(loadAdminState());
    return onAdminDataChange(refresh);
  }, []);

  const mentorsByCompany = useMemo(() => {
    const map = {};
    (state.users || []).forEach((u) => {
      if (u.role === "mentor" && u.perusahaan_id) {
        const key = Number(u.perusahaan_id);
        if (!map[key]) map[key] = [];
        map[key].push(u);
      }
    });
    return map;
  }, [state.users]);

  const activeStudentsByCompany = useMemo(() => {
    const map = {};
    (state.penempatans || []).forEach((p) => {
      if (p.status === "Aktif" && p.perusahaan_id) {
        const key = Number(p.perusahaan_id);
        map[key] = (map[key] || 0) + 1;
      }
    });
    return map;
  }, [state.penempatans]);

  const [studentListModalCompany, setStudentListModalCompany] = useState(null);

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
      if (p.status === "Aktif" && p.perusahaan_id) {
        const key = Number(p.perusahaan_id);
        if (!map[key]) map[key] = [];
        map[key].push({
          ...p,
          siswa: userMap[Number(p.siswa_id)] || null,
          mentor: p.mentor_id ? userMap[Number(p.mentor_id)] || null : null,
          guru: p.guru_id ? userMap[Number(p.guru_id)] || null : null,
        });
      }
    });
    return map;
  }, [state.penempatans, userMap]);

  const stats = useMemo(() => {
    const list = state.perusahaans || [];
    return {
      total: list.length,
      aktif: list.filter((c) => c.is_active).length,
      wfo: list.filter((c) => c.mode_kerja === "WFO").length,
      hybridWfh: list.filter((c) => c.mode_kerja === "Hybrid" || c.mode_kerja === "WFH").length,
      libur: (state.hariLiburs || []).length,
    };
  }, [state.perusahaans, state.hariLiburs]);

  const filteredCompanies = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (state.perusahaans || []).filter((c) => {
      if (modeFilter !== "all" && c.mode_kerja !== modeFilter) return false;
      if (statusFilter === "active" && !c.is_active) return false;
      if (statusFilter === "inactive" && c.is_active) return false;
      if (!q) return true;
      const haystack = [c.nama, c.bidang_usaha, c.alamat, c.email]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [state.perusahaans, modeFilter, statusFilter, search]);

  function openCreateCompany() {
    setEditingCompany(null);
    setCompanyError("");
    setCompanyForm(EMPTY_COMPANY_FORM);
    setCompanyModalOpen(true);
  }

  function openEditCompany(comp) {
    setEditingCompany(comp);
    setCompanyError("");
    setCompanyForm({
      nama: comp.nama || "",
      bidang_usaha: comp.bidang_usaha || "",
      alamat: comp.alamat || "",
      no_telp: comp.no_telp || "",
      email: comp.email || "",
      latitude: comp.latitude !== undefined && comp.latitude !== null ? String(comp.latitude) : "",
      longitude: comp.longitude !== undefined && comp.longitude !== null ? String(comp.longitude) : "",
      radius_absensi: Number(comp.radius_absensi ?? 100),
      jam_masuk: comp.jam_masuk || "08:00",
      jam_pulang: comp.jam_pulang || "17:00",
      toleransi_telat: Number(comp.toleransi_telat ?? 15),
      hari_kerja: Array.isArray(comp.hari_kerja) && comp.hari_kerja.length > 0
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
    const alamat = companyForm.alamat.trim();
    if (!nama || !alamat) {
      setCompanyError("Nama perusahaan dan alamat kantor wajib diisi.");
      return;
    }

    if (!companyForm.hari_kerja || companyForm.hari_kerja.length === 0) {
      setCompanyError("Pilih minimal satu hari kerja aktif perusahaan.");
      return;
    }

    const lat = Number(companyForm.latitude);
    const lng = Number(companyForm.longitude);
    if (Number.isNaN(lat) || lat < -90 || lat > 90 || Number.isNaN(lng) || lng < -180 || lng > 180) {
      setCompanyError("Koordinat Latitude (-90 s.d. 90) dan Longitude (-180 s.d. 180) harus valid.");
      return;
    }

    const radius = Math.max(10, Number(companyForm.radius_absensi) || 100);
    const toleransi = Math.max(0, Number(companyForm.toleransi_telat) || 0);

    const companyPayload = {
  nama,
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
    start_time: isWorkday ? (companyForm.jam_masuk || "08:00") : null,
    end_time: isWorkday ? (companyForm.jam_pulang || "17:00") : null,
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
      res?.data?.message || `Gagal menyimpan data perusahaan (HTTP ${res?.status || "Offline"}).`
    );
    return;
  }

  const companyId = res.data?.data?.id ?? editingCompany?.id;
  if (companyId) {
    const schRes = editingCompany?.schedule_id
      ? await adminApi.updateCompanySchedule(companyId, editingCompany.schedule_id, schedulePayload)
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
} finally {
  setSubmitting(false);
}
}

async function handleToggleCompanyActive(comp) {
const res = await adminApi.updatePerusahaan(comp.id, {
  is_active: !comp.is_active,
});
if (!res || !res.ok) {
  window.alert(res?.data?.message || "Gagal mengubah status aktif perusahaan.");
  return;
}
await syncAdminFromApi();
}

function openAddHoliday(defaultCompanyId = "") {
setHolidayError("");
setHolidayForm({
  perusahaan_id: defaultCompanyId ? String(defaultCompanyId) : "",
  tanggal: "",
  keterangan: "",
});
setHolidayModalOpen(true);
}

async function handleSaveHoliday(e) {
e.preventDefault();
setHolidayError("");

if (!holidayForm.tanggal || !holidayForm.keterangan.trim()) {
  setHolidayError("Tanggal dan keterangan hari libur wajib diisi.");
  return;
}

const current = loadAdminState();
const targets = holidayForm.perusahaan_id
  ? (current.perusahaans || []).filter(
      (c) => Number(c.id) === Number(holidayForm.perusahaan_id)
    )
  : current.perusahaans || [];

if (targets.length === 0) {
  setHolidayError("Tambahkan minimal satu perusahaan mitra terlebih dahulu.");
  return;
}

setSubmitting(true);
try {
  const results = await Promise.all(
    targets.map((c) =>
      adminApi.createCompanyHoliday(c.id, {
        perusahaan_schedule_id: c.schedule_id || null,
        date: holidayForm.tanggal,
        label: holidayForm.keterangan.trim(),
        is_full_day: true,
      })
    )
  );

  const failed = results.find((r) => !r || !r.ok);
  if (failed && targets.length === 1) {
    setHolidayError(failed.data?.message || "Gagal menyimpan tanggal hari libur.");
    return;
  }

  await syncAdminFromApi();
  setHolidayModalOpen(false);
} finally {
  setSubmitting(false);
}
}

async function handleDeleteHoliday(holiday) {
if (!holiday.perusahaan_id) return;
const res = await adminApi.deleteCompanyHoliday(holiday.perusahaan_id, holiday.id);
if (!res || !res.ok) {
  window.alert(res?.data?.message || "Gagal menghapus hari libur.");
  return;
}
await syncAdminFromApi();
}

const companyMap = useMemo(() => {
    const map = {};
    (state.perusahaans || []).forEach((c) => {
      map[Number(c.id)] = c;
    });
    return map;
  }, [state.perusahaans]);

  return (
    <div className="space-y-6">
      {/* Header & Ringkasan KPI */}
      <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xs">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-sky-200 bg-sky-50 px-3 py-1 text-[11px] font-semibold text-sky-700">
              <MapPin className="h-3.5 w-3.5" />
              Jadwal Dinamis • Geofencing Haversine • Multi-Mentor
            </div>
            <h1 className="mt-2.5 text-xl font-bold text-slate-900">
              Manajemen Perusahaan Mitra (DUDI)
            </h1>
            <p className="mt-1 text-xs text-slate-500">
              Atur titik koordinat GPS kantor, radius absensi, jam kerja, hari kerja aktif, mode WFO/WFH/Hybrid, serta libur lokal kantor.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => openAddHoliday("")}
              className="inline-flex items-center gap-1.5 rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              <CalendarOff className="h-4 w-4 text-amber-600" />
              Tambah Hari Libur
            </button>
            <button
              type="button"
              onClick={openCreateCompany}
              className="inline-flex items-center gap-1.5 rounded-2xl bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-slate-800"
            >
              <Plus className="h-4 w-4" />
              Tambah Perusahaan DUDI
            </button>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3 border-t border-slate-100 pt-4 sm:grid-cols-4">
          <div className="rounded-2xl border border-slate-200/70 bg-slate-50/70 p-3.5">
            <p className="text-[11px] font-medium text-slate-500">Mitra DUDI Aktif</p>
            <p className="mt-1 text-lg font-bold text-slate-900">
              {stats.aktif} <span className="text-xs font-normal text-slate-400">/ {stats.total}</span>
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200/70 bg-slate-50/70 p-3.5">
            <p className="text-[11px] font-medium text-slate-500">Mode WFO Penuh</p>
            <p className="mt-1 text-lg font-bold text-sky-700">{stats.wfo} Kantor</p>
          </div>
          <div className="rounded-2xl border border-slate-200/70 bg-slate-50/70 p-3.5">
            <p className="text-[11px] font-medium text-slate-500">Mode Hybrid / WFH</p>
            <p className="mt-1 text-lg font-bold text-indigo-700">{stats.hybridWfh} Kantor</p>
          </div>
          <div className="rounded-2xl border border-slate-200/70 bg-slate-50/70 p-3.5">
            <p className="text-[11px] font-medium text-slate-500">Hari Libur Terdaftar</p>
            <p className="mt-1 text-lg font-bold text-amber-700">{stats.libur} Tanggal</p>
          </div>
        </div>
      </div>

      {/* Filter & Daftar Perusahaan */}
      <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xs">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap gap-1.5">
            {[
              { key: "all", label: "Semua Mode" },
              { key: "WFO", label: "WFO" },
              { key: "Hybrid", label: "Hybrid" },
              { key: "WFH", label: "WFH" },
            ].map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setModeFilter(tab.key)}
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                  modeFilter === tab.key
                    ? "bg-slate-900 text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200/70"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex flex-col gap-2 sm:flex-row">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-slate-400 focus:outline-none"
            >
              <option value="all">Semua Status</option>
              <option value="active">Aktif</option>
              <option value="inactive">Nonaktif</option>
            </select>

            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari nama perusahaan, bidang, alamat..."
                className="w-full rounded-xl border border-slate-200 py-2 pr-3 pl-8 text-xs text-slate-700 placeholder:text-slate-400 focus:border-slate-400 focus:outline-none sm:w-64"
              />
            </div>
          </div>
        </div>

        {filteredCompanies.length === 0 ? (
          <div className="mt-6 rounded-2xl border border-dashed border-slate-200 py-12 text-center text-xs text-slate-400">
            Tidak ada perusahaan mitra yang sesuai dengan filter saat ini.
          </div>
        ) : (
          <div className="mt-5 grid grid-cols-1 gap-4 xl:grid-cols-2">
            {filteredCompanies.map((comp) => {
              const mentors = mentorsByCompany[Number(comp.id)] || [];
              const activeMentors = mentors.filter((m) => m.is_active);
              const activeStudents = activeStudentsByCompany[Number(comp.id)] || 0;
              const mapsUrl = `https://www.google.com/maps?q=${comp.latitude},${comp.longitude}`;

              return (
                <div
                  key={comp.id}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-slate-50/40 p-5 transition hover:border-slate-300"
                >
                  <div>
                    {/* Top Bar */}
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-slate-900 text-white">
                          <Building2 className="h-5 w-5" />
                        </div>
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <h2 className="text-sm font-bold text-slate-900">{comp.nama}</h2>
                            <span
                              className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                                MODE_BADGE[comp.mode_kerja] || MODE_BADGE.WFO
                              }`}
                            >
                              {comp.mode_kerja}
                            </span>
                            <span
                              className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                                comp.is_active
                                  ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                                  : "border-rose-200 bg-rose-50 text-rose-700"
                              }`}
                            >
                              {comp.is_active ? "Aktif" : "Nonaktif"}
                            </span>
                          </div>
                          <p className="mt-0.5 text-[11px] font-medium text-slate-500">
                            {comp.bidang_usaha}
                          </p>
                        </div>
                      </div>
                    </div>

                    <p className="mt-3 text-xs text-slate-600">{comp.alamat}</p>
                    {(comp.email || comp.no_telp) && (
                      <p className="mt-1 text-[11px] text-slate-400">
                        {[comp.email, comp.no_telp].filter(Boolean).join(" • ")}
                      </p>
                    )}

                    {/* Jadwal & Geofencing Info Grid */}
                    <div className="mt-4 grid grid-cols-1 gap-2.5 rounded-2xl border border-slate-200/80 bg-white p-3.5 text-xs sm:grid-cols-2">
                      <div className="space-y-1">
                        <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-500">
                          <Clock className="h-3.5 w-3.5 text-indigo-600" />
                          Jam Kerja & Toleransi
                        </div>
                        <p className="font-bold text-slate-900">
                          {comp.jam_masuk} – {comp.jam_pulang} WIB
                        </p>
                        <p className="text-[11px] text-slate-500">
                          Toleransi terlambat: <span className="font-semibold">{comp.toleransi_telat} menit</span>
                        </p>
                      </div>

                      <div className="space-y-1">
                        <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-500">
                          <MapPin className="h-3.5 w-3.5 text-rose-600" />
                          Geofencing GPS Kantor
                        </div>
                        <p className="font-mono text-[11px] font-semibold text-slate-800">
                          {comp.latitude}, {comp.longitude}
                        </p>
                        <div className="flex items-center gap-2 text-[11px] text-slate-500">
                          <span>
                            Radius: <strong className="text-slate-800">{comp.radius_absensi}m</strong>
                          </span>
                          <a
                            href={mapsUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-0.5 font-semibold text-sky-600 hover:underline"
                          >
                            Peta <ExternalLink className="h-3 w-3" />
                          </a>
                        </div>
                      </div>
                    </div>

                    {/* Hari Kerja Pills */}
                    <div className="mt-3 flex flex-wrap items-center gap-1.5">
                      <span className="mr-1 text-[11px] font-medium text-slate-500">Hari Kerja:</span>
                      {HARI_OPTIONS.map((hari) => {
                        const active = (comp.hari_kerja || []).includes(hari);
                        return (
                          <span
                            key={hari}
                            className={`rounded-lg px-2 py-0.5 text-[10px] font-semibold ${
                              active
                                ? "bg-slate-800 text-white"
                                : "bg-slate-100 text-slate-400 line-through"
                            }`}
                          >
                            {hari.slice(0, 3)}
                          </span>
                        );
                      })}
                    </div>

                    {/* Relasi Mentor & Siswa */}
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/70 pt-3 text-[11px]">
                      <div className="flex items-center gap-1.5 text-slate-600">
                        <Users className="h-3.5 w-3.5 text-sky-600" />
                        <span>
                          <strong className="text-slate-900">{activeMentors.length}</strong> Mentor Aktif
                          {activeMentors.length > 0 && (
                            <span className="text-slate-400">
                              {" "}
                              ({activeMentors.map((m) => m.name).join(", ")})
                            </span>
                          )}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setStudentListModalCompany(comp)}
                        title="Klik untuk melihat daftar siswa PKL aktif"
                        className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 font-semibold text-emerald-700 transition hover:bg-emerald-100 hover:underline"
                      >
                        {activeStudents} Siswa PKL Aktif
                      </button>
                    </div>
                  </div>

                  {/* Footer Actions */}
                  <div className="mt-4 flex flex-wrap items-center justify-end gap-2 border-t border-slate-200/70 pt-3">
                    <button
                      type="button"
                      onClick={() => openAddHoliday(comp.id)}
                      className="inline-flex items-center gap-1 rounded-xl border border-amber-200 bg-amber-50/70 px-3 py-1.5 text-[11px] font-semibold text-amber-800 hover:bg-amber-100"
                    >
                      <CalendarOff className="h-3 w-3" />
                      Libur Lokal
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditCompany(comp)}
                      className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      <Pencil className="h-3 w-3" />
                      Edit Jadwal & GPS
                    </button>
                    <button
                      type="button"
                      onClick={() => handleToggleCompanyActive(comp)}
                      className={`inline-flex items-center gap-1 rounded-xl border px-3 py-1.5 text-[11px] font-semibold ${
                        comp.is_active
                          ? "border-rose-200 bg-rose-50/70 text-rose-700 hover:bg-rose-100"
                          : "border-emerald-200 bg-emerald-50/70 text-emerald-700 hover:bg-emerald-100"
                      }`}
                    >
                      <Power className="h-3 w-3" />
                      {comp.is_active ? "Nonaktifkan" : "Aktifkan"}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Kalender Hari Libur Nasional & Libur Lokal Kantor */}
      <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xs">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
              <Calendar className="h-4 w-4 text-amber-600" />
              Kalender Hari Libur Nasional & Libur Lokal Kantor
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Tanggal libur mengecualikan siswa dari perhitungan Auto-Alpha pukul 23:59 pada kantor terkait.
            </p>
          </div>
          <button
            type="button"
            onClick={() => openAddHoliday("")}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
          >
            <Plus className="h-3.5 w-3.5" />
            Tambah Tanggal Libur
          </button>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-[11px] font-semibold tracking-wide text-slate-500 uppercase">
                <th className="py-2.5 pr-4">Tanggal</th>
                <th className="px-3 py-2.5">Cakupan Perusahaan</th>
                <th className="px-3 py-2.5">Keterangan Libur</th>
                <th className="py-2.5 pl-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {(state.hariLiburs || []).length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-8 text-center text-xs text-slate-400">
                    Belum ada tanggal libur yang terdaftar.
                  </td>
                </tr>
              ) : (
                (state.hariLiburs || []).map((libur) => {
                  const targetComp = libur.perusahaan_id
                    ? companyMap[Number(libur.perusahaan_id)]
                    : null;
                  return (
                    <tr key={libur.id} className="hover:bg-slate-50/70">
                      <td className="py-3 pr-4 font-mono font-semibold text-slate-900">
                        {libur.tanggal}
                      </td>
                      <td className="px-3 py-3">
                        {targetComp ? (
                          <span className="inline-flex items-center gap-1 rounded-full border border-sky-200 bg-sky-50 px-2.5 py-0.5 text-[11px] font-semibold text-sky-700">
                            <Building2 className="h-3 w-3" />
                            {targetComp.nama}
                          </span>
                        ) : (
                          <span className="inline-flex rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800">
                            Nasional / Semua Kantor
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-3 text-slate-700">{libur.keterangan}</td>
                      <td className="py-3 pl-3 text-right">
                        <button
                          type="button"
                          onClick={() => handleDeleteHoliday(libur)}
                          className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-rose-50/70 px-2.5 py-1 text-[11px] font-semibold text-rose-700 hover:bg-rose-100"
                        >
                          <Trash2 className="h-3 w-3" />
                          Hapus
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Tambah / Edit Perusahaan */}
      {companyModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between border-b border-slate-100 pb-4">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  {editingCompany ? "Edit Perusahaan & Jadwal Kerja" : "Tambah Perusahaan Mitra (DUDI)"}
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Konfigurasi titik koordinat GPS geofencing, radius absensi, mode kerja, dan jam operasional.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCompanyModalOpen(false)}
                className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveCompany} className="mt-4 space-y-4 text-xs">
              {companyError && (
                <div className="rounded-2xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 font-medium text-rose-700">
                  {companyError}
                </div>
              )}

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">Nama Perusahaan *</label>
                  <input
                    type="text"
                    value={companyForm.nama}
                    onChange={(e) => setCompanyForm({ ...companyForm, nama: e.target.value })}
                    placeholder="PT Contoh Teknologi Nusantara"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-slate-800"
                    required
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">Bidang Usaha</label>
                  <input
                    type="text"
                    value={companyForm.bidang_usaha}
                    onChange={(e) => setCompanyForm({ ...companyForm, bidang_usaha: e.target.value })}
                    placeholder="Software House & IT Consultant"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-slate-800"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block font-semibold text-slate-700">Alamat Lengkap Kantor *</label>
                <input
                  type="text"
                  value={companyForm.alamat}
                  onChange={(e) => setCompanyForm({ ...companyForm, alamat: e.target.value })}
                  placeholder="Jl. Jend. Sudirman No. 188, Pekanbaru"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-slate-800"
                  required
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">Email Perusahaan</label>
                  <input
                    type="email"
                    value={companyForm.email}
                    onChange={(e) => setCompanyForm({ ...companyForm, email: e.target.value })}
                    placeholder="hr@perusahaan.co.id"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-slate-800"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">No. Telepon Kantor</label>
                  <input
                    type="text"
                    value={companyForm.no_telp}
                    onChange={(e) => setCompanyForm({ ...companyForm, no_telp: e.target.value })}
                    placeholder="0761-889900"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-slate-800"
                  />
                </div>
              </div>

              {/* Jadwal & Mode Kerja Dinamis */}
              <div className="space-y-3 rounded-2xl border border-indigo-100 bg-indigo-50/40 p-4">
                <p className="font-bold text-slate-800">Jadwal & Mode Kerja Dinamis</p>

                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <div>
                    <label className="mb-1 block font-semibold text-slate-700">Mode Kerja</label>
                    <select
                      value={companyForm.mode_kerja}
                      onChange={(e) => setCompanyForm({ ...companyForm, mode_kerja: e.target.value })}
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-medium text-slate-800"
                    >
                      <option value="WFO">WFO</option>
                      <option value="Hybrid">Hybrid</option>
                      <option value="WFH">WFH</option>
                    </select>
                  </div>

                  <div>
                    <label className="mb-1 block font-semibold text-slate-700">Jam Masuk</label>
                    <input
                      type="time"
                      value={companyForm.jam_masuk}
                      onChange={(e) => setCompanyForm({ ...companyForm, jam_masuk: e.target.value })}
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-slate-800"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block font-semibold text-slate-700">Jam Pulang</label>
                    <input
                      type="time"
                      value={companyForm.jam_pulang}
                      onChange={(e) => setCompanyForm({ ...companyForm, jam_pulang: e.target.value })}
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-slate-800"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block font-semibold text-slate-700">Toleransi (Menit)</label>
                    <input
                      type="number"
                      min={0}
                      max={120}
                      value={companyForm.toleransi_telat}
                      onChange={(e) =>
                        setCompanyForm({ ...companyForm, toleransi_telat: e.target.value })
                      }
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-slate-800"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block font-semibold text-slate-700">Hari Kerja Aktif *</label>
                  <div className="flex flex-wrap gap-1.5">
                    {HARI_OPTIONS.map((hari) => {
                      const selected = companyForm.hari_kerja.includes(hari);
                      return (
                        <button
                          key={hari}
                          type="button"
                          onClick={() => toggleHariKerja(hari)}
                          className={`rounded-xl border px-3 py-1.5 text-[11px] font-semibold transition ${
                            selected
                              ? "border-slate-900 bg-slate-900 text-white"
                              : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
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

          <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-4">
            <button
              type="button"
              disabled={submitting}
              onClick={() => setCompanyModalOpen(false)}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 font-semibold text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Plus className="h-3.5 w-3.5" />
              {submitting
                ? "Menyimpan..."
                : editingCompany
                ? "Simpan Pengaturan"
                : "Simpan Perusahaan"}
            </button>
          </div>
        </form>
      </div>
    </div>
  )}



      {/* Modal Tambah Hari Libur */}
      {holidayModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between border-b border-slate-100 pb-3">
              <div>
                <h2 className="text-base font-bold text-slate-900">Tambah Tanggal Hari Libur</h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Mendukung hari libur nasional maupun libur lokal khusus perusahaan tertentu.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setHolidayModalOpen(false)}
                className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveHoliday} className="mt-4 space-y-4 text-xs">
              {holidayError && (
                <div className="rounded-2xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 font-medium text-rose-700">
                  {holidayError}
                </div>
              )}

              <div>
                <label className="mb-1 block font-semibold text-slate-700">Cakupan Perusahaan</label>
                <select
                  value={holidayForm.perusahaan_id}
                  onChange={(e) => setHolidayForm({ ...holidayForm, perusahaan_id: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-medium text-slate-800"
                >
                  <option value="">Nasional / Berlaku untuk Semua Perusahaan</option>
                  {(state.perusahaans || []).map((c) => (
                    <option key={c.id} value={c.id}>
                      Libur Lokal: {c.nama}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block font-semibold text-slate-700">Tanggal Libur *</label>
                <input
                  type="date"
                  value={holidayForm.tanggal}
                  onChange={(e) => setHolidayForm({ ...holidayForm, tanggal: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-slate-800"
                  required
                />
              </div>

              <div>
                <label className="mb-1 block font-semibold text-slate-700">Keterangan *</label>
                <input
                  type="text"
                  value={holidayForm.keterangan}
                  onChange={(e) => setHolidayForm({ ...holidayForm, keterangan: e.target.value })}
                  placeholder="Contoh: Cuti Bersama Kantor / HUT Perusahaan"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-slate-800"
                  required
                />
              </div>

              <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => setHolidayModalOpen(false)}
                  className="rounded-xl border border-slate-200 bg-white px-4 py-2 font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-slate-900 px-4 py-2 font-semibold text-white hover:bg-slate-800"
                >
                  Simpan Hari Libur
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {studentListModalCompany && (() => {
        const list = activePlacementsByCompany[Number(studentListModalCompany.id)] || [];
        return (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
            onClick={() => setStudentListModalCompany(null)}
          >
            <div
              className="w-full max-w-xl rounded-3xl border border-slate-200 bg-white p-6 shadow-xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-4">
                <div>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                    <Users className="h-3.5 w-3.5" />
                    {list.length} Siswa PKL Aktif
                  </span>
                  <h3 className="mt-1.5 text-base font-bold text-slate-900">
                    {studentListModalCompany.nama}
                  </h3>
                  <p className="text-xs text-slate-500">
                    Daftar siswa yang sedang aktif melaksanakan PKL di perusahaan mitra ini.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setStudentListModalCompany(null)}
                  className="rounded-xl border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-500 hover:bg-slate-50"
                >
                  Tutup
                </button>
              </div>

              <div className="mt-4 max-h-80 space-y-2.5 overflow-y-auto pr-1">
                {list.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-slate-200 py-8 text-center text-xs text-slate-400">
                    Belum ada siswa PKL aktif yang ditempatkan di perusahaan ini.
                  </div>
                ) : (
                  list.map((item, idx) => (
                    <div
                      key={item.id || idx}
                      className="rounded-2xl border border-slate-200/80 bg-slate-50/60 p-3.5 text-xs"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p className="font-bold text-slate-900">
                            {item.siswa?.name || `Siswa #${item.siswa_id}`}
                          </p>
                          <p className="text-[11px] text-slate-500">
                            NISN: {item.siswa?.nisn || "-"} • {item.siswa?.kelas || item.siswa?.jurusan || "-"}
                          </p>
                        </div>
                        <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-semibold text-slate-600 ring-1 ring-slate-200">
                          Mulai: {item.tanggal_mulai || item.start_date || "-"}
                        </span>
                      </div>
                      <div className="mt-2.5 grid grid-cols-1 gap-1.5 border-t border-slate-200/70 pt-2 text-[11px] text-slate-600 sm:grid-cols-2">
                        <div>
                          <span className="text-slate-400">Mentor Industri: </span>
                          <strong className="font-semibold text-slate-800">
                            {item.mentor?.name || "Belum ditentukan"}
                          </strong>
                        </div>
                        <div>
                          <span className="text-slate-400">Guru Pembimbing: </span>
                          <strong className="font-semibold text-slate-800">
                            {item.guru?.name || "-"}
                          </strong>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        );
      })()}

    </div>
  );
}
