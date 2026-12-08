import { SelectField } from "../../component/mentor/ui";
import ConfirmDialog from "../../component/ui/ConfirmDialog";
import { useEffect, useMemo, useRef, useState } from "react";
import { usePage } from "@inertiajs/react";
import {
  ArrowUpRight,
  Building2,
  Mail,
  Users,
  CalendarRange,
  Camera,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  Download,
  Eye,
  FileCheck2,
  FileSpreadsheet,
  GraduationCap,
  KeyRound,
  MapPin,
  CheckSquare,
  MoreVertical,
  Pencil,
  Phone,
  Plus,
  Power,
  Search,
  ShieldCheck,
  Upload,
  User,
  UserCheck,
  X,
} from "lucide-react";
import { getAdminSession } from "../../utils/adminAuth";
import {
  adminApi,
  loadAdminState,
  onAdminDataChange,
  syncAdminFromApi,
} from "../../utils/adminData";

const ROLE_META = {
  siswa: { label: "Siswa", badge: "bg-[#1B5E3A]/10 text-[#1B5E3A]" },
  guru: { label: "Guru", badge: "bg-indigo-50 text-indigo-700" },
  mentor: { label: "Mentor", badge: "bg-sky-50 text-sky-700" },
  admin: { label: "Admin", badge: "bg-gray-100 text-gray-700" },
};

const EMPTY_FORM = {
  name: "",
  email: "",
  role: "siswa",
  no_telp: "",
  alamat: "",
  nisn: "",
  kelas: "XI PPLG 1",
  jurusan: "PPLG",
  nip: "",
  nuptk: "",
  bidang_keahlian: "",
  perusahaan_id: "",
  jabatan: "",
  nomor_surat_balasan: "",
  is_active: true,
};

function getAvatarInitial(name) {
  const clean = String(name || "S").trim();
  return clean ? clean[0].toUpperCase() : "S";
}

function UserAvatar({ user, size = "md" }) {
  const [imgError, setImgError] = useState(false);
  const src = user?.avatar || user?.avatar_url || "";
  useEffect(() => {
    setImgError(false);
  }, [src]);

  const sizeClass =
    size === "lg"
      ? "h-14 w-14 rounded-2xl text-base"
      : "h-8 w-8 rounded-lg text-xs";

  return (
    <div
      className={`flex shrink-0 items-center justify-center overflow-hidden bg-[#1B5E3A]/10 font-bold text-[#1B5E3A] ${sizeClass}`}
    >
      {src && !imgError ? (
        <img
          src={src}
          alt={user?.name || "Foto"}
          onError={() => setImgError(true)}
          className="h-full w-full object-cover"
        />
      ) : (
        <span>{getAvatarInitial(user?.name)}</span>
      )}
    </div>
  );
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

export default function AdminAkun() {
  const { url } = usePage();
  const [admin] = useState(() => getAdminSession());
  const isSelfUser = (u) => {
    if (!u || !admin) return false;
    return (
      (admin.id && Number(u.id) === Number(admin.id)) ||
      (admin.email && String(u.email).toLowerCase() === String(admin.email).toLowerCase())
    );
  };
  const [state, setState] = useState(() => loadAdminState());

  const [roleFilter, setRoleFilter] = useState(() => {
    if (typeof window === "undefined") return "siswa";
    const r = new URLSearchParams(window.location.search).get("role");
    return r || "siswa";
  });

  const [statusTab, setStatusTab] = useState("all"); // all | active | unplaced | completed
  const [kelasFilter, setKelasFilter] = useState("all");
  const [dudiFilter, setDudiFilter] = useState("all");
  const [search, setSearch] = useState(() => {
    if (typeof window === "undefined") return "";
    return new URLSearchParams(window.location.search).get("q") || "";
  });

  const [page, setPage] = useState(1);
  const [showAllMobile, setShowAllMobile] = useState(false);
  const perPage = 6;
  const [selectMode, setSelectMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState([]);
  const [openMenuId, setOpenMenuId] = useState(null);
  const [bulkProcessing, setBulkProcessing] = useState(false);

  useEffect(() => {
    const idx = url.indexOf("?");
    const params = idx !== -1 ? new URLSearchParams(url.slice(idx)) : new URLSearchParams();
    const q = params.get("q");
    const r = params.get("role");
    if (r) setRoleFilter(r);
    else setRoleFilter("siswa");
    if (q !== null) setSearch(q);
    setPage(1);
    setSelectedIds([]);
    setSelectMode(false);
  }, [url]);

  useEffect(() => {
    setPage(1);
  }, [statusTab, kelasFilter, dudiFilter, search, roleFilter]);

  // Modal states
  const [modalOpen, setModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const [issuedCredential, setIssuedCredential] = useState(null);
  const [copied, setCopied] = useState(false);

  const [csvModalOpen, setCsvModalOpen] = useState(false);
  const [csvFile, setCsvFile] = useState(null);
  const [csvUploading, setCsvUploading] = useState(false);
  const [csvError, setCsvError] = useState("");
  const [csvResult, setCsvResult] = useState(null);

  const [detailUser, setDetailUser] = useState(null);
  const [uploadingAvatarId, setUploadingAvatarId] = useState(null);
  const detailAvatarInputRef = useRef(null);
  const [confirmDialog, setConfirmDialog] = useState(null);
  const [confirmLoading, setConfirmLoading] = useState(false);
  useEffect(() => {
    const closeMenu = () => setOpenMenuId(null);
    document.addEventListener("click", closeMenu);
    return () => document.removeEventListener("click", closeMenu);
  }, []);
  const [toastMsg, setToastMsg] = useState("");

  useEffect(() => {
    const refresh = () => setState(loadAdminState());
    return onAdminDataChange(refresh);
  }, []);

  const companyMap = useMemo(() => {
    const map = {};
    (state.perusahaans || []).forEach((p) => {
      map[Number(p.id)] = p;
    });
    return map;
  }, [state.perusahaans]);

  const userMap = useMemo(() => {
    const map = {};
    (state.users || []).forEach((u) => {
      map[Number(u.id)] = u;
    });
    return map;
  }, [state.users]);

  const mentorCountByCompany = useMemo(() => {
    const counts = {};
    (state.users || []).forEach((u) => {
      if (u.role === "mentor" && u.is_active && u.perusahaan_id) {
        const key = Number(u.perusahaan_id);
        counts[key] = (counts[key] || 0) + 1;
      }
    });
    return counts;
  }, [state.users]);

  // Enrich users with placement & journal progress
  const enrichedUsers = useMemo(() => {
    const placements = state.penempatans || [];
    const fallbackRates = [82, 74, 0, 100, 61, 88, 79, 91];

    return (state.users || []).map((u, idx) => {
      const userPlacements = placements
        .filter((p) => Number(p.siswa_id) === Number(u.id))
        .sort((a, b) => Number(b.id) - Number(a.id));

      const activeP =
        userPlacements.find((p) => p.status === "Aktif") || userPlacements[0] || null;
      const company = activeP ? companyMap[Number(activeP.perusahaan_id)] || null : null;
      const guru = activeP ? userMap[Number(activeP.guru_id)] || null : null;

      let placementStatus = "Belum";
      if (!u.is_active) {
        placementStatus = "Nonaktif";
      } else if (activeP) {
        if (activeP.status === "Selesai") placementStatus = "Selesai";
        else if (activeP.status === "Aktif") placementStatus = "Aktif";
        else placementStatus = "Belum";
      }

      const journalProgress =
        placementStatus === "Belum"
          ? 0
          : placementStatus === "Selesai"
          ? 100
          : typeof activeP?.progres_jurnal === "number"
          ? activeP.progres_jurnal
          : fallbackRates[idx % fallbackRates.length] || 78;

      const isUnactivated =
        u.role === "siswa"
          ? !String(u.nisn || "").trim() || !String(u.kelas || "").trim() || !String(u.no_telp || "").trim()
          : u.role === "guru"
          ? !String(u.bidang_keahlian || "").trim() || !String(u.no_telp || "").trim()
          : !String(u.no_telp || "").trim();

      return {
        ...u,
        activePlacement: activeP,
        company,
        guru,
        placementStatus,
        journalProgress,
        isUnactivated,
      };
    });
  }, [state.users, state.penempatans, companyMap, userMap]);

  const roleUsers = useMemo(() => {
    if (roleFilter === "all") return enrichedUsers;
    return enrichedUsers.filter((u) => u.role === roleFilter);
  }, [enrichedUsers, roleFilter]);

  const kelasOptions = useMemo(() => {
    const set = new Set();
    (state.users || []).forEach((u) => {
      if (u.role === "siswa" && u.kelas) set.add(u.kelas);
    });
    return Array.from(set).sort();
  }, [state.users]);

  const adminStats = useMemo(() => {
    const admins = enrichedUsers.filter((u) => u.role === "admin");
    const aktif = admins.filter((u) => u.is_active).length;
    return {
      total: admins.length,
      aktif,
      nonaktif: admins.length - aktif,
    };
  }, [enrichedUsers]);

  const stats = useMemo(() => {
    const siswaList = enrichedUsers.filter((u) => u.role === "siswa");
    const total = siswaList.length;
    const selesai = siswaList.filter((u) => u.placementStatus === "Selesai").length;
    const belum = siswaList.filter((u) => u.placementStatus === "Belum").length;
    const aktif = siswaList.filter((u) => u.placementStatus === "Aktif").length;
    const nonaktif = siswaList.filter((u) => !u.is_active).length;
    const ditempatkan = total - belum;
    const menungguVerif = siswaList.filter(
      (u) => u.is_activated === false || u.must_change_password
    ).length;

    return { total, ditempatkan, aktif, belum, selesai, nonaktif, menungguVerif };
  }, [enrichedUsers]);

  const guruMetricsById = useMemo(() => {
    const map = {};
    const placements = state.penempatans || [];
    (state.users || []).forEach((u) => {
      if (u.role !== "guru") return;
      const activePlacements = placements.filter((p) => {
        const st = String(p.status || "").toLowerCase();
        return Number(p.guru_id) === Number(u.id) && (st === "aktif" || st === "active");
      });
      const supervisedStudents = activePlacements
        .map((p) => userMap[Number(p.siswa_id)])
        .filter(Boolean);
      const companyIds = Array.from(
        new Set(activePlacements.map((p) => Number(p.perusahaan_id)).filter(Boolean))
      );
      const supervisedCompanies = companyIds
        .map((cid) => companyMap[cid])
        .filter(Boolean);
      const guruStatus = !u.is_active
        ? "Nonaktif"
        : supervisedStudents.length > 0
        ? "Membimbing"
        : "Standby";

      map[Number(u.id)] = {
        activePlacements,
        supervisedStudents,
        supervisedCompanies,
        guruStatus,
      };
    });
    return map;
  }, [state.users, state.penempatans, companyMap, userMap]);

  const computedGuruStats = useMemo(() => {
    const gurus = (state.users || []).filter((u) => u.role === "guru");
    let membimbing = 0;
    let belumBimbingan = 0;
    let nonaktif = 0;
    let totalSiswaDibimbing = 0;

    gurus.forEach((g) => {
      const m = guruMetricsById[Number(g.id)];
      if (!m) return;
      if (m.guruStatus === "Membimbing") membimbing += 1;
      else if (m.guruStatus === "Nonaktif") nonaktif += 1;
      else belumBimbingan += 1;
      totalSiswaDibimbing += m.supervisedStudents.length;
    });

    return {
      total: gurus.length,
      membimbing,
      belumBimbingan,
      nonaktif,
      totalSiswaDibimbing,
    };
  }, [state.users, guruMetricsById]);

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return roleUsers.filter((u) => {
      if (roleFilter === "siswa") {
        if (statusTab === "active" && u.placementStatus !== "Aktif") return false;
        if (statusTab === "unplaced" && u.placementStatus !== "Belum") return false;
        if (statusTab === "completed" && u.placementStatus !== "Selesai") return false;
        if (statusTab === "inactive" && u.placementStatus !== "Nonaktif") return false;
        if (kelasFilter !== "all" && u.kelas !== kelasFilter) return false;
        if (dudiFilter !== "all" && String(u.company?.id || "") !== String(dudiFilter)) {
          return false;
        }
      } else if (roleFilter === "guru") {
        const gm = guruMetricsById[Number(u.id)] || {
          guruStatus: u.is_active ? "Standby" : "Nonaktif",
          supervisedCompanies: [],
        };
        if (statusTab === "active" && gm.guruStatus !== "Membimbing") return false;
        if (statusTab === "unplaced" && gm.guruStatus !== "Standby") return false;
        if (statusTab === "completed" && gm.guruStatus !== "Nonaktif") return false;
        if (
          dudiFilter !== "all" &&
          !gm.supervisedCompanies.some((c) => String(c.id) === String(dudiFilter))
        ) {
          return false;
        }
      } else {
        if (statusTab === "active" && !u.is_active) return false;
        if (statusTab === "unplaced" && u.is_active) return false;
      }

      if (!q) return true;
      const haystack = [
        u.name,
        u.email,
        u.nisn,
        u.kelas,
        u.nip,
        u.no_telp,
        u.company?.nama,
        u.guru?.name,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [roleUsers, roleFilter, statusTab, kelasFilter, dudiFilter, search, guruMetricsById]);

  const totalPages = Math.max(1, Math.ceil(filteredUsers.length / perPage));
  const safePage = Math.min(page, totalPages);
  const paginatedUsers = useMemo(() => {
    const start = (safePage - 1) * perPage;
    return filteredUsers.slice(start, start + perPage);
  }, [filteredUsers, safePage]);

  const mobileDisplayedUsers = showAllMobile ? filteredUsers : filteredUsers.slice(0, 4);

  // Detail modal relations
  const detailRelations = useMemo(() => {
    if (!detailUser) return null;
    const target = userMap[Number(detailUser.id)] || detailUser;
    const placements = state.penempatans || [];
    const assessments = state.penilaianAkhirs || [];
    const allUsers = state.users || [];

    const enrichPlacement = (p) => {
      const siswa = userMap[Number(p.siswa_id)] || null;
      const guru = userMap[Number(p.guru_id)] || null;
      const company = companyMap[Number(p.perusahaan_id)] || null;
      const companyMentors = allUsers.filter(
        (u) =>
          u.role === "mentor" &&
          u.is_active &&
          Number(u.perusahaan_id) === Number(p.perusahaan_id)
      );
      const specificMentor = p.mentor_id ? userMap[Number(p.mentor_id)] || null : null;
      const assessment =
        assessments.find((a) => Number(a.penempatan_id) === Number(p.id)) || null;
      return { ...p, siswa, guru, company, specificMentor, companyMentors, assessment };
    };

    if (target.role === "siswa") {
      const studentPlacements = placements
        .filter((p) => Number(p.siswa_id) === Number(target.id))
        .map(enrichPlacement)
        .sort((a, b) => Number(b.id) - Number(a.id));
      const activePlacement =
        studentPlacements.find((p) => p.status === "Aktif") || studentPlacements[0] || null;
      return { user: target, activePlacement };
    }

    if (target.role === "guru") {
      const guided = placements
        .filter((p) => Number(p.guru_id) === Number(target.id))
        .map(enrichPlacement);
      return { user: target, activeGuided: guided.filter((p) => p.status === "Aktif") };
    }

    return { user: target };
  }, [detailUser, userMap, companyMap, state.penempatans, state.penilaianAkhirs, state.users]);

  function openCreateModal(defaultRole = "siswa") {
    const firstActiveCompany = (state.perusahaans || []).find((p) => p.is_active);
    const safeRole = defaultRole === "all" ? "siswa" : defaultRole;
    setEditingUser(null);
    setFormError("");
    setForm({
      ...EMPTY_FORM,
      role: safeRole,
      perusahaan_id: firstActiveCompany ? String(firstActiveCompany.id) : "",
    });
    setModalOpen(true);
  }

  function openEditModal(user) {
    setEditingUser(user);
    setFormError("");
    setFieldErrors({});
    setForm({
      name: user.name || "",
      email: user.email || "",
      role: user.role || "siswa",
      no_telp: formatIndonesianPhone(user.no_telp || "", true),
      alamat: user.alamat || "",
      nisn: user.nisn || "",
      kelas: user.kelas || "XI PPLG 1",
      jurusan: user.jurusan || "PPLG",
      nip: user.nip || "",
      nuptk: user.nuptk || "",
      bidang_keahlian: user.bidang_keahlian || "",
      perusahaan_id: user.perusahaan_id ? String(user.perusahaan_id) : "",
      jabatan: user.jabatan || "",
      nomor_surat_balasan: user.nomor_surat_balasan || "",
      is_active: Boolean(user.is_active),
    });
    setModalOpen(true);
  }

  async function handleSaveUser(e) {
    e.preventDefault();
    setFormError("");
    setFieldErrors({});
    const name = form.name.trim();
    const email = form.email.trim().toLowerCase();
    const errs = {};

    if (!name) errs.name = "Nama lengkap wajib diisi.";
    if (!email) errs.email = "Email aktif wajib diisi.";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      errs.email = "Format alamat email tidak valid (contoh: nama@sekolah.sch.id).";
    }

    if (editingUser && form.role === "siswa" && form.nisn.trim() && !/^\d{10}$/.test(form.nisn.trim())) {
      errs.nisn = "NISN wajib terdiri dari tepat 10 digit angka.";
    }
    if (editingUser && form.role === "guru" && form.nip.trim() && !/^\d{18}$/.test(form.nip.trim())) {
      errs.nip = "NIP wajib terdiri dari tepat 18 digit angka.";
    }

    if (Object.keys(errs).length > 0) {
      setFieldErrors(errs);
      return;
    }

    const basePayload = editingUser
      ? {
          name,
          email,
          no_telp: form.no_telp.trim() || null,
          alamat: form.alamat.trim() || null,
          is_active: Boolean(form.is_active),
          ...(form.role === "siswa" && {
            nisn: form.nisn.trim(),
            kelas: form.kelas.trim(),
            jurusan: form.jurusan.trim() || "Umum",
          }),
          ...(form.role === "guru" && {
            nip: form.nip.trim() || null,
            nuptk: form.nuptk.trim() || null,
            bidang_keahlian: form.bidang_keahlian.trim(),
          }),
          ...(form.role === "admin" && {
            jabatan: form.jabatan.trim() || "Admin Pokja PKL",
          }),
          ...(form.role === "mentor" && {
            perusahaan_id: Number(form.perusahaan_id),
            jabatan: form.jabatan.trim() || "Mentor Industri",
            nomor_surat_balasan: form.nomor_surat_balasan.trim(),
          }),
        }
      : {
          name,
          email,
          role: form.role,
          is_active: true,
          ...(form.role === "siswa" && form.nisn.trim() ? { nisn: form.nisn.trim() } : {}),
          ...(form.role === "siswa" && form.kelas.trim() ? { kelas: form.kelas.trim() } : {}),
          ...(form.role === "guru" && form.nip.trim() ? { nip: form.nip.trim() } : {}),
        };

    setSubmitting(true);
    try {
      if (editingUser) {
        const res = await adminApi.updateUser(editingUser.id, basePayload);
        if (!res || !res.ok) {
          if (res?.status === 422 && res?.data?.errors) {
            const srv = {};
            for (const [k, v] of Object.entries(res.data.errors)) srv[k] = Array.isArray(v) ? v[0] : v;
            setFieldErrors(srv);
          } else {
            setFormError(res?.data?.message || "Gagal menyimpan perubahan akun.");
          }
          return;
        }
        await syncAdminFromApi();
        setModalOpen(false);
      } else {
        const res = await adminApi.createUser(basePayload);
        if (!res || !res.ok) {
          if (res?.status === 422 && res?.data?.errors) {
            const srv = {};
            for (const [k, v] of Object.entries(res.data.errors)) srv[k] = Array.isArray(v) ? v[0] : v;
            setFieldErrors(srv);
          } else {
            setFormError(res?.data?.message || "Gagal membuat akun pengguna.");
          }
          return;
        }
        await syncAdminFromApi();
        setModalOpen(false);
        setToastMsg(`Akun ${ROLE_META[form.role]?.label || "pengguna"} ${name} (${email}) berhasil dibuat dan langsung aktif.`);
        setTimeout(() => setToastMsg(""), 4000);
      }
    } finally {
      setSubmitting(false);
    }
  }

  const toggleSelect = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const toggleSelectAllPage = () => {
    const pageIds = paginatedUsers.map((u) => u.id);
    const allSelected = pageIds.length > 0 && pageIds.every((id) => selectedIds.includes(id));
    if (allSelected) {
      setSelectedIds((prev) => prev.filter((id) => !pageIds.includes(id)));
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...pageIds])));
    }
  };

  function handleBulkStatus(targetActive) {
    if (bulkProcessing || selectedIds.length === 0) return;
    const targets = (state.users || []).filter(
      (u) =>
        selectedIds.includes(u.id) &&
        !isSelfUser(u) &&
        Boolean(u.is_active) !== targetActive
    );
    if (targets.length === 0) {
      setSelectedIds([]);
      return;
    }
    setConfirmDialog({
      title: targetActive
        ? `Aktifkan ${targets.length} Akun Terpilih?`
        : `Nonaktifkan ${targets.length} Akun Terpilih?`,
      description: targetActive
        ? `Sebanyak ${targets.length} akun akan diaktifkan kembali sehingga dapat masuk ke sistem SIPKL.`
        : `Sebanyak ${targets.length} akun akan dinonaktifkan dan tidak dapat masuk ke sistem sampai diaktifkan kembali.`,
      confirmLabel: targetActive ? "Ya, Aktifkan Semua" : "Ya, Nonaktifkan Semua",
      variant: targetActive ? "primary" : "danger",
      action: async () => {
        setBulkProcessing(true);
        try {
          for (const u of targets) {
            await adminApi.toggleUserStatus(u.id);
          }
          await syncAdminFromApi();
          setSelectedIds([]);
          setSelectMode(false);
          setToastMsg(
            targetActive
              ? `${targets.length} akun berhasil diaktifkan.`
              : `${targets.length} akun berhasil dinonaktifkan.`
          );
          setTimeout(() => setToastMsg(""), 4000);
        } finally {
          setBulkProcessing(false);
        }
      },
    });
  }

  function handleResetPassword(user) {
    if (isSelfUser(user)) return;
    setConfirmDialog({
      title: "Atur Ulang Kata Sandi?",
      description: `Kata sandi akun ${user.name} (${user.email}) akan diatur ulang ke kata sandi bawaan (sipkl12345).`,
      confirmLabel: "Ya, Atur Ulang",
      variant: "warning",
      action: async () => {
        const res = await adminApi.resendUserActivation(user.id);
        if (!res || !res.ok) {
          window.alert(res?.data?.message || "Gagal mengatur ulang kata sandi.");
          return;
        }
        await syncAdminFromApi();
        setDetailUser(null);
        setToastMsg(`Kata sandi ${user.name} berhasil diatur ulang ke sipkl12345.`);
        setTimeout(() => setToastMsg(""), 4000);
      },
    });
  }

  function handleToggleActive(user) {
    if (isSelfUser(user)) return;
    const willActivate = !user.is_active;
    setConfirmDialog({
      title: willActivate ? "Aktifkan Kembali Akun?" : "Nonaktifkan Akun Pengguna?",
      description: willActivate
        ? `Akun ${user.name} akan diaktifkan kembali dan dapat masuk ke sistem SIPKL.`
        : `Akun ${user.name} akan dinonaktifkan sehingga pengguna tidak dapat masuk ke sistem sampai diaktifkan kembali.`,
      confirmLabel: willActivate ? "Ya, Aktifkan" : "Ya, Nonaktifkan",
      variant: willActivate ? "primary" : "danger",
      action: async () => {
        const res = await adminApi.toggleUserStatus(user.id);
        if (!res || !res.ok) {
          window.alert(res?.data?.message || "Gagal mengubah status akun.");
          return;
        }
        await syncAdminFromApi();
        setDetailUser(null);
        setToastMsg(
          willActivate
            ? `Akun ${user.name} berhasil diaktifkan.`
            : `Akun ${user.name} berhasil dinonaktifkan.`
        );
        setTimeout(() => setToastMsg(""), 4000);
      },
    });
  }

  async function handleAdminUploadUserAvatar(e) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !detailRelations?.user) return;
    const targetUser = detailRelations.user;
    setUploadingAvatarId(targetUser.id);
    try {
      const res = await adminApi.uploadUserAvatar(targetUser.id, file);
      if (!res?.ok) {
        window.alert(res?.data?.message || "Gagal mengunggah foto profil.");
        return;
      }
      const nextState = await syncAdminFromApi();
      const updated = (nextState?.users || []).find((u) => Number(u.id) === Number(targetUser.id));
      if (updated) setDetailUser(updated);
    } finally {
      setUploadingAvatarId(null);
    }
  }

  function downloadCsvTemplate() {
    const csvContent = [
      "nama,nisn,email,kelas,jurusan,no_telp",
      "Ahmad Fauzan,0081234567,ahmad.fauzan12@gmail.com,XI PPLG 1,PPLG,081234567890",
      "Siti Rahmawati,0081234568,siti.rahmawati34@gmail.com,XI TJKT 2,TJKT,082198765432",
    ].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const blobUrl = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = blobUrl;
    a.download = "template_impor_siswa_sipkl.csv";
    a.click();
    URL.revokeObjectURL(blobUrl);
  }

  async function handleImportCsv(e) {
    e.preventDefault();
    if (!csvFile) {
      setCsvError("Pilih file CSV data siswa terlebih dahulu.");
      return;
    }
    setCsvError("");
    setCsvUploading(true);
    try {
      const res = await adminApi.importSiswaCsv(csvFile);
      if (!res || !res.ok) {
        setCsvError(res?.data?.message || "Gagal mengimpor file CSV siswa.");
        return;
      }
      setCsvResult(res.data?.data || null);
      await syncAdminFromApi();
    } finally {
      setCsvUploading(false);
    }
  }

  const statusPillStyle = (status) => {
    if (status === "Aktif" || status === "Membimbing") return "bg-[#1B5E3A]/10 text-[#1B5E3A]";
    if (status === "Belum" || status === "Standby") return "bg-[#F5E000]/35 text-[#92400E]";
    if (status === "Nonaktif") return "bg-rose-50 text-rose-700";
    return "bg-gray-100 text-gray-600";
  };

  const isSiswaView = roleFilter === "siswa";
  const isAdminView = roleFilter === "admin";
  const pageTitle = isSiswaView ? "Siswa" : roleFilter === "guru" ? "Guru" : isAdminView ? "Admin" : "Akun Pengguna";
  const allPageSelected =
    paginatedUsers.length > 0 && paginatedUsers.every((u) => selectedIds.includes(u.id));
  const dudiTotalCount = (state.perusahaans || []).length || 42;

  return (
    <div className="space-y-5">
      {/* MOBILE & TABLET SUB-HEADER (< xl) */}
      <div className="xl:hidden">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-extrabold tracking-tight text-[#111827] sm:text-2xl">
              {pageTitle}
            </h1>
            <p className="text-xs text-gray-500">
              {roleFilter === "guru"
                ? `${computedGuruStats.total} guru · ${computedGuruStats.membimbing} membimbing`
                : `${stats.total} siswa · ${dudiTotalCount} DUDI`}
              <span className="hidden md:inline"> · TA 2026/2027</span>
            </p>
          </div>

          {/* Tablet Action Buttons (md .. xl) */}
          <div className="hidden md:flex items-center gap-2.5">
            {isSiswaView && (
              <button
                type="button"
                onClick={() => {
                  setCsvFile(null);
                  setCsvError("");
                  setCsvResult(null);
                  setCsvModalOpen(true);
                }}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3.5 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50"
              >
                <Upload className="h-3.5 w-3.5" />
                <span>Impor</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => openCreateModal(roleFilter)}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#1B5E3A] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#154A2E]"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Tambah</span>
            </button>
          </div>

          {/* Mobile + Button (< md) */}
          <button
            type="button"
            onClick={() => openCreateModal(roleFilter)}
            aria-label="Tambah Siswa"
            className="flex md:hidden h-10 w-10 items-center justify-center rounded-xl bg-[#1B5E3A] text-white shadow-xs hover:bg-[#154A2E]"
          >
            <Plus className="h-5 w-5" />
          </button>
        </div>

        {/* Mobile Search Bar (< md) */}
        <div className="relative mt-4 md:hidden">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={roleFilter === "guru" ? "Cari nama, NIP, atau DUDI" : "Cari nama, NISN, atau kelas"}
            className="w-full rounded-xl border border-gray-200/90 bg-white py-2.5 pl-10 pr-4 text-xs text-gray-700 placeholder:text-gray-400 focus:border-[#1B5E3A] focus:outline-none"
          />
        </div>
      </div>

      {/* 1. KPI SUMMARY STRIP */}
      {/* Mobile: 2x2 Cards (< md) */}
      <section className="grid grid-cols-2 gap-3 md:hidden">
        {isAdminView ? (
          <div className="grid flex-1 grid-cols-3 divide-x divide-gray-100">
            <div className="pr-4">
              <p className="text-xs font-medium text-gray-500">Total Admin</p>
              <p className="mt-1 text-2xl font-extrabold text-[#111827]">{adminStats.total}</p>
            </div>
            <div className="px-5">
              <p className="text-xs font-medium text-gray-500">Admin Aktif</p>
              <p className="mt-1 text-2xl font-extrabold text-[#1B5E3A]">{adminStats.aktif}</p>
            </div>
            <div className="pl-5">
              <p className="text-xs font-medium text-gray-500">Nonaktif</p>
              <p className="mt-1 text-2xl font-extrabold text-gray-500">{adminStats.nonaktif}</p>
            </div>
          </div>
        ) : roleFilter === "guru" ? (
          <>
            <div className="rounded-2xl border border-gray-200/80 bg-white p-4">
              <p className="text-[11px] font-medium text-gray-500">Total Guru</p>
              <p className="mt-1.5 text-2xl font-extrabold text-[#111827]">{computedGuruStats.total}</p>
            </div>
            <div className="rounded-2xl border border-gray-200/80 bg-white p-4">
              <p className="text-[11px] font-medium text-gray-500">Membimbing</p>
              <p className="mt-1.5 text-2xl font-extrabold text-[#1B5E3A]">{computedGuruStats.membimbing}</p>
            </div>
            <div className="rounded-2xl border border-gray-200/80 bg-white p-4">
              <p className="text-[11px] font-medium text-gray-500">Standby</p>
              <p className="mt-1.5 text-2xl font-extrabold text-amber-600">{computedGuruStats.belumBimbingan}</p>
            </div>
            <div className="rounded-2xl border border-gray-200/80 bg-white p-4">
              <p className="text-[11px] font-medium text-gray-500">Siswa Bimbingan</p>
              <p className="mt-1.5 text-2xl font-extrabold text-[#111827]">{computedGuruStats.totalSiswaDibimbing}</p>
            </div>
          </>
        ) : (
          <>
            <div className="rounded-2xl border border-gray-200/80 bg-white p-4">
              <p className="text-[11px] font-medium text-gray-500">Total Siswa</p>
              <p className="mt-1.5 text-2xl font-extrabold text-[#111827]">{stats.total}</p>
            </div>
            <div className="rounded-2xl border border-gray-200/80 bg-white p-4">
              <p className="text-[11px] font-medium text-gray-500">Ditempatkan</p>
              <p className="mt-1.5 text-2xl font-extrabold text-[#111827]">{stats.ditempatkan}</p>
            </div>
            <div className="rounded-2xl border border-gray-200/80 bg-white p-4">
              <p className="text-[11px] font-medium text-gray-500">Belum Ditempatkan</p>
              <p className="mt-1.5 text-2xl font-extrabold text-amber-600">{stats.belum}</p>
            </div>
            <div className="rounded-2xl border border-gray-200/80 bg-white p-4">
              <p className="text-[11px] font-medium text-gray-500">Menunggu Verifikasi</p>
              <p className="mt-1.5 text-2xl font-extrabold text-amber-600">{stats.menungguVerif}</p>
            </div>
          </>
        )}
      </section>

      {/* Tablet & Desktop: Single KPI Card + Desktop Action Buttons (>= md) */}
      <section className="hidden md:flex items-center justify-between gap-4 rounded-2xl border border-gray-200/80 bg-white px-5 py-4">
        {roleFilter === "guru" ? (
          <div className="grid flex-1 grid-cols-4 divide-x divide-gray-100">
            <div className="pr-4">
              <p className="text-xs font-medium text-gray-500">Total Guru</p>
              <p className="mt-1 text-2xl font-extrabold text-[#111827]">{computedGuruStats.total}</p>
            </div>
            <div className="px-5">
              <p className="text-xs font-medium text-gray-500">
                <span className="xl:hidden">Membimbing</span>
                <span className="hidden xl:inline">Aktif Membimbing</span>
              </p>
              <p className="mt-1 text-2xl font-extrabold text-[#1B5E3A]">{computedGuruStats.membimbing}</p>
            </div>
            <div className="px-5">
              <p className="text-xs font-medium text-gray-500">
                <span className="xl:hidden">Standby</span>
                <span className="hidden xl:inline">Belum Ada Bimbingan</span>
              </p>
              <p className="mt-1 text-2xl font-extrabold text-amber-600">{computedGuruStats.belumBimbingan}</p>
            </div>
            <div className="pl-5">
              <p className="text-xs font-medium text-gray-500">
                <span className="xl:hidden">Siswa</span>
                <span className="hidden xl:inline">Total Siswa Dibimbing</span>
              </p>
              <p className="mt-1 text-2xl font-extrabold text-[#111827]">{computedGuruStats.totalSiswaDibimbing}</p>
            </div>
          </div>
        ) : (
          <div className="grid flex-1 grid-cols-4 divide-x divide-gray-100">
            <div className="pr-4">
              <p className="text-xs font-medium text-gray-500">Total Siswa</p>
              <p className="mt-1 text-2xl font-extrabold text-[#111827]">{stats.total}</p>
            </div>
            <div className="px-5">
              <p className="text-xs font-medium text-gray-500">
                <span className="xl:hidden">Ditempatkan</span>
                <span className="hidden xl:inline">Sudah Ditempatkan</span>
              </p>
              <p className="mt-1 text-2xl font-extrabold text-[#111827]">{stats.ditempatkan}</p>
            </div>
            <div className="px-5">
              <p className="text-xs font-medium text-gray-500">
                <span className="xl:hidden">Belum</span>
                <span className="hidden xl:inline">Belum Ditempatkan</span>
              </p>
              <p className="mt-1 text-2xl font-extrabold text-amber-600">{stats.belum}</p>
            </div>
            <div className="pl-5">
              <p className="text-xs font-medium text-gray-500">
                <span className="xl:hidden">Verifikasi</span>
                <span className="hidden xl:inline">Menunggu Verifikasi</span>
              </p>
              <p className="mt-1 text-2xl font-extrabold text-amber-600">{stats.menungguVerif}</p>
            </div>
          </div>
        )}

        <div className="flex shrink-0 items-center gap-2.5">
          {roleFilter === "siswa" && (
            <button
              type="button"
              onClick={() => {
                setCsvFile(null);
                setCsvError("");
                setCsvResult(null);
                setCsvModalOpen(true);
              }}
              className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-xs font-semibold text-gray-700 transition hover:bg-gray-50 active:scale-95"
            >
              <Upload className="h-3.5 w-3.5 text-gray-500" />
              <span>Impor CSV</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => openCreateModal(roleFilter)}
            className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#1B5E3A] px-4 py-2.5 text-xs font-bold text-white shadow-2xs transition hover:bg-[#154A2E] active:scale-95"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>{roleFilter === "guru" ? "Tambah Guru" : isAdminView ? "Tambah Admin" : "Tambah Siswa"}</span>
          </button>
        </div>
      </section>

      {/* BULK ACTION BAR (MUNCUL SAAT MODE PILIH BEBERAPA AKTIF) */}
      {selectMode && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#1B5E3A]/30 bg-[#1B5E3A]/8 px-4 py-3 text-xs">
          <div className="flex items-center gap-3">
            <span className="font-bold text-[#0D3B22]">
              {selectedIds.length} {pageTitle.toLowerCase()} dipilih
            </span>
            <button
              type="button"
              onClick={toggleSelectAllPage}
              className="cursor-pointer font-semibold text-[#1B5E3A] hover:underline"
            >
              {allPageSelected ? "Batal Pilih Halaman Ini" : "Pilih Semua di Halaman Ini"}
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={bulkProcessing || selectedIds.length === 0}
              onClick={() => handleBulkStatus(true)}
              className="cursor-pointer rounded-xl bg-[#1B5E3A] px-3 py-1.5 font-semibold text-white transition hover:bg-[#154A2E] active:scale-95 disabled:opacity-40"
            >
              Aktifkan Terpilih
            </button>
            <button
              type="button"
              disabled={bulkProcessing || selectedIds.length === 0}
              onClick={() => handleBulkStatus(false)}
              className="cursor-pointer rounded-xl bg-rose-600 px-3 py-1.5 font-semibold text-white transition hover:bg-rose-700 active:scale-95 disabled:opacity-40"
            >
              Nonaktifkan Terpilih
            </button>
            <button
              type="button"
              onClick={() => {
                setSelectMode(false);
                setSelectedIds([]);
              }}
              className="cursor-pointer rounded-xl border border-gray-200 bg-white px-3 py-1.5 font-semibold text-gray-600 hover:bg-gray-50"
            >
              Selesai
            </button>
          </div>
        </div>
      )}

      {/* 2. MOBILE STATUS TABS (< md) */}
      <div className="flex items-center gap-6 border-b border-gray-200/80 md:hidden overflow-x-auto">
        {(isAdminView
          ? [
              { key: "all", label: "Semua", count: adminStats.total },
              { key: "active", label: "Aktif", count: adminStats.aktif },
              { key: "unplaced", label: "Nonaktif", count: adminStats.nonaktif },
            ]
          : roleFilter === "guru"
          ? [
              { key: "all", label: "Semua", count: computedGuruStats.total },
              { key: "active", label: "Membimbing", count: computedGuruStats.membimbing },
              { key: "unplaced", label: "Standby", count: computedGuruStats.belumBimbingan },
              { key: "completed", label: "Nonaktif", count: computedGuruStats.nonaktif },
            ]
          : [
              { key: "all", label: "Semua", count: stats.total },
              { key: "active", label: "Aktif", count: stats.aktif },
              { key: "unplaced", label: "Belum", count: stats.belum },
              { key: "completed", label: "Selesai", count: stats.selesai },
              { key: "inactive", label: "Nonaktif", count: stats.nonaktif },
            ]
        ).map((tab) => {
          const active = statusTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setStatusTab(tab.key)}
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

      {/* MOBILE CARDS (< md) */}
      <section className="space-y-3 md:hidden">
        {mobileDisplayedUsers.length === 0 ? (
          <div className="rounded-2xl border border-gray-200/80 bg-white p-8 text-center text-xs text-gray-400">
            Tidak ada data {roleFilter === "guru" ? "guru" : "siswa"} yang cocok dengan filter.
          </div>
        ) : (
          mobileDisplayedUsers.map((student) => {
            const isGuruCard = roleFilter === "guru" || student.role === "guru";
            const isAdminCard = isAdminView || student.role === "admin";
            const gMetric = isGuruCard
              ? guruMetricsById[Number(student.id)] || {
                  guruStatus: student.is_active ? "Standby" : "Nonaktif",
                  supervisedCompanies: [],
                  supervisedStudents: [],
                }
              : null;
            const badgeLabel = student.isUnactivated
              ? "Belum Aktivasi"
              : isAdminCard
              ? student.is_active
                ? "Aktif"
                : "Nonaktif"
              : isGuruCard
              ? gMetric.guruStatus
              : student.placementStatus;
            const primarySub = student.isUnactivated
              ? ""
              : isAdminCard
              ? student.jabatan || "Admin Pokja PKL"
              : isGuruCard
              ? [student.nip ? `NIP ${student.nip}` : null, student.bidang_keahlian].filter(Boolean).join(" · ")
              : [student.nisn, student.kelas].filter(Boolean).join(" · ");

            return (
              <div
                key={student.id}
                onClick={() => selectMode && toggleSelect(student.id)}
                className={`rounded-2xl border bg-white p-4 shadow-2xs transition ${
                  selectMode
                    ? selectedIds.includes(student.id)
                      ? "cursor-pointer border-[#1B5E3A] ring-1 ring-[#1B5E3A]/30"
                      : "cursor-pointer border-gray-200/80 hover:border-[#1B5E3A]/40"
                    : "border-gray-200/80"
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    {selectMode && (
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(student.id)}
                        onClick={(e) => e.stopPropagation()}
                        onChange={() => toggleSelect(student.id)}
                        className="mt-1 h-4 w-4 rounded border-gray-300 accent-[#1B5E3A]"
                      />
                    )}
                    <UserAvatar user={student} size="md" />
                    <div>
                      <p className="text-xs font-bold text-[#111827]">{student.name}</p>
                      {primarySub && (
                        <p className="text-[11px] text-gray-500">{primarySub}</p>
                      )}
                      <p className="mt-0.5 truncate text-[11px] text-gray-400">
                        {student.email}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`pointer-events-none select-none inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-bold ${statusPillStyle(
                      badgeLabel
                    )}`}
                  >
                    {badgeLabel} •
                  </span>
                </div>

                {student.isUnactivated ? (
                  <div className="mt-3 flex items-center justify-between border-t border-gray-100 pt-3 text-[11px]">
                    <span className="text-amber-700">
                      Belum aktivasi — data profil belum dilengkapi.
                    </span>
                    {!selectMode && (
                      <button
                        type="button"
                        onClick={() => setDetailUser(student)}
                        className="inline-flex cursor-pointer items-center gap-1 font-bold text-[#1B5E3A] hover:underline"
                      >
                        <span>Detail</span>
                        <ChevronRight className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                ) : isAdminCard ? (
                  <div className="mt-3 flex items-center justify-between border-t border-gray-100 pt-3 text-[11px] text-gray-500">
                    <span>{student.no_telp ? formatIndonesianPhone(student.no_telp, true) : "No. WhatsApp belum diisi"}</span>
                    {!selectMode && (
                      <button
                        type="button"
                        onClick={() => setDetailUser(student)}
                        className="inline-flex cursor-pointer items-center gap-1 font-bold text-[#1B5E3A] hover:underline"
                      >
                        <span>Detail</span>
                        <ChevronRight className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                ) : isGuruCard ? (
                  <div className="mt-3 space-y-1.5 border-t border-gray-100 pt-3 text-[11px]">
                    <div className="flex items-center gap-2">
                      <Building2
                        className={`h-3.5 w-3.5 shrink-0 ${
                          gMetric.supervisedCompanies.length > 0
                            ? "text-gray-400"
                            : "text-amber-500"
                        }`}
                      />
                      <span
                        className={
                          gMetric.supervisedCompanies.length > 0
                            ? "truncate font-medium text-gray-700"
                            : "font-semibold text-amber-600"
                        }
                      >
                        {gMetric.supervisedCompanies.length > 0
                          ? gMetric.supervisedCompanies.map((c) => c.nama).join(", ")
                          : "Belum ada DUDI bimbingan"}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Users
                        className={`h-3.5 w-3.5 shrink-0 ${
                          gMetric.supervisedStudents.length > 0
                            ? "text-[#1B5E3A]"
                            : "text-gray-400"
                        }`}
                      />
                      <span className="font-semibold text-[#111827]">
                        {gMetric.supervisedStudents.length} Siswa Bimbingan
                      </span>
                      {gMetric.supervisedStudents.length > 0 && (
                        <span className="truncate text-gray-400">
                          ({gMetric.supervisedStudents.slice(0, 2).map((s) => s.name).join(", ")})
                        </span>
                      )}
                    </div>
                    {!selectMode && (
                      <div className="flex justify-end pt-1.5">
                        <button
                          type="button"
                          onClick={() => setDetailUser(student)}
                          className="inline-flex cursor-pointer items-center gap-1 font-bold text-[#1B5E3A] hover:underline"
                        >
                          <span>Detail</span>
                          <ChevronRight className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                ) : (
                  <>
                    <div className="mt-3 space-y-1.5 text-[11px]">
                      <div className="flex items-center gap-2">
                        <Building2
                          className={`h-3.5 w-3.5 shrink-0 ${
                            student.company ? "text-gray-400" : "text-amber-500"
                          }`}
                        />
                        <span
                          className={
                            student.company
                              ? "font-medium text-gray-700"
                              : "font-semibold text-amber-600"
                          }
                        >
                          {student.company ? student.company.nama : "Belum ditempatkan"}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <User
                          className={`h-3.5 w-3.5 shrink-0 ${
                            student.guru ? "text-gray-400" : "text-amber-500"
                          }`}
                        />
                        <span
                          className={
                            student.guru ? "text-gray-500" : "font-medium text-amber-600"
                          }
                        >
                          {student.guru ? student.guru.name : "Belum ada pembimbing"}
                        </span>
                      </div>
                    </div>

                    {/* Jurnal Progress Bar (Khusus Siswa) */}
                    <div className="mt-3 flex items-center gap-3 border-t border-gray-100 pt-3">
                      <span className="text-[11px] font-medium text-gray-400">Jurnal</span>
                      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-gray-100">
                        <div
                          className="h-full rounded-full bg-[#1B5E3A]"
                          style={{ width: `${student.journalProgress}%` }}
                        />
                      </div>
                      <span className="text-[11px] font-bold text-[#111827]">
                        {student.journalProgress}%
                      </span>
                    </div>
                  </>
                )}
              </div>
            );
          })
        )}

        {filteredUsers.length > 4 && !showAllMobile && (
          <button
            type="button"
            onClick={() => setShowAllMobile(true)}
            className="w-full rounded-2xl border border-gray-200 bg-white py-3 text-center text-xs font-bold text-[#111827] hover:bg-gray-50"
          >
            Lihat semua {filteredUsers.length} {roleFilter === "guru" ? "guru" : "siswa"}
          </button>
        )}
      </section>

      {/* 3. TABLET & DESKTOP MAIN CARD (>= md) */}
      <section className="hidden md:block rounded-2xl border border-gray-200/80 bg-white p-5 sm:p-6">
        {/* Filter Toolbar */}
        <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-4 border-b border-gray-100 pb-4">
          {/* Status Tabs */}
          <div className="flex items-center gap-6">
            {(isAdminView
              ? [
                  { key: "all", label: "Semua", count: adminStats.total },
                  { key: "active", label: "Aktif", count: adminStats.aktif },
                  { key: "unplaced", label: "Nonaktif", count: adminStats.nonaktif },
                ]
              : roleFilter === "guru"
              ? [
                  { key: "all", label: "Semua", count: computedGuruStats.total },
                  { key: "active", label: "Membimbing", count: computedGuruStats.membimbing },
                  { key: "unplaced", label: "Belum Bimbingan", shortLabel: "Standby", count: computedGuruStats.belumBimbingan },
                  { key: "completed", label: "Nonaktif", count: computedGuruStats.nonaktif },
                ]
              : [
                  { key: "all", label: "Semua", count: stats.total },
                  { key: "active", label: "Aktif", count: stats.aktif },
                  { key: "unplaced", label: "Belum Ditempatkan", shortLabel: "Belum", count: stats.belum },
                  { key: "completed", label: "Selesai", count: stats.selesai },
                  { key: "inactive", label: "Nonaktif", count: stats.nonaktif },
                ]).map((tab) => {
              const active = statusTab === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setStatusTab(tab.key)}
                  className={`relative cursor-pointer pb-2 text-xs font-bold transition ${
                    active ? "text-[#1B5E3A]" : "text-gray-500 hover:text-gray-800"
                  }`}
                >
                  <span className="xl:hidden">{tab.shortLabel || tab.label}</span>
                  <span className="hidden xl:inline">{tab.label}</span>
                  <span
                    className={`ml-1.5 rounded-md px-1.5 py-0.5 text-[11px] ${
                      active
                        ? "bg-[#1B5E3A]/10 text-[#1B5E3A]"
                        : "bg-gray-100 text-gray-500"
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
            {/* Tablet Search Input (left in row 2 on tablet) */}
            <div className="relative flex-1 xl:hidden">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={roleFilter === "guru" ? "Cari nama, NIP, atau DUDI" : "Cari nama, NISN, atau kelas"}
                className="w-full rounded-xl border border-gray-200 bg-white py-2 pl-9 pr-3 text-xs text-gray-700 placeholder:text-gray-400 focus:border-[#1B5E3A] focus:outline-none"
              />
            </div>

            {isSiswaView && (
                <div className="relative">
                  <GraduationCap className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-gray-400" />
                  <select
                    value={kelasFilter}
                    onChange={(e) => setKelasFilter(e.target.value)}
                    className="appearance-none rounded-xl border border-gray-200 bg-white py-2 pl-8 pr-8 text-xs font-semibold text-gray-700 focus:border-[#1B5E3A] focus:outline-none"
                  >
                    <option value="all">Semua Kelas</option>
                    {kelasOptions.map((kls) => (
                      <option key={kls} value={kls}>
                        {kls}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-gray-400" />
                </div>
              )}
              {(isSiswaView || roleFilter === "guru") && (
                <div className="relative">
                  <Building2 className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-gray-400" />
                  <select
                    value={dudiFilter}
                    onChange={(e) => setDudiFilter(e.target.value)}
                    className="appearance-none rounded-xl border border-gray-200 bg-white py-2 pl-8 pr-8 text-xs font-semibold text-gray-700 focus:border-[#1B5E3A] focus:outline-none"
                  >
                    <option value="all">
                      {roleFilter === "guru" ? "Semua DUDI Bimbingan" : "Semua DUDI"}
                    </option>
                    {(state.perusahaans || []).map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.nama}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-gray-400" />
                </div>
              )}

            {/* Desktop Search Input */}
            <div className="relative hidden xl:block">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={isAdminView ? "Cari nama, email, atau jabatan" : roleFilter === "guru" ? "Cari nama, NIP, atau DUDI" : "Cari nama, NISN, atau kelas"}
                className="w-56 rounded-xl border border-gray-200 bg-[#F6F7F5] py-2 pl-9 pr-3 text-xs text-gray-700 placeholder:text-gray-400 focus:border-[#1B5E3A] focus:bg-white focus:outline-none"
              />
            </div>

            <button
              type="button"
              onClick={() => {
                if (selectMode) {
                  setSelectMode(false);
                  setSelectedIds([]);
                } else {
                  setSelectMode(true);
                }
              }}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition active:scale-95 ${
                selectMode
                  ? "border-[#1B5E3A] bg-[#1B5E3A]/10 text-[#1B5E3A]"
                  : "border-gray-200 bg-white text-gray-700 hover:bg-gray-50"
              }`}
            >
              <CheckSquare className="h-3.5 w-3.5" />
              <span>{selectMode ? "Batal Pilih" : "Pilih Beberapa"}</span>
            </button>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-gray-100 text-[10px] font-bold uppercase tracking-wider text-gray-400">
                {selectMode && (
                  <th className="w-9 py-3.5 pr-2">
                    <input
                      type="checkbox"
                      checked={allPageSelected}
                      onChange={toggleSelectAllPage}
                      aria-label="Pilih semua di halaman ini"
                      className="h-4 w-4 rounded border-gray-300 accent-[#1B5E3A]"
                    />
                  </th>
                )}
                <th className="py-3.5 pr-4">{pageTitle.toUpperCase()}</th>
                <th className="px-4 py-3.5">{isAdminView ? "JABATAN / PERAN" : roleFilter === "guru" ? "DUDI BIMBINGAN" : "PENEMPATAN / DUDI"}</th>
                <th className="px-4 py-3.5">{isAdminView ? "NO. WHATSAPP" : roleFilter === "guru" ? "SISWA BIMBINGAN" : "JURNAL"}</th>
                <th className="px-4 py-3.5">STATUS</th>
                <th className="pl-4 py-3.5 text-right">
                  <span className="hidden xl:inline">AKSI</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-xs">
              {paginatedUsers.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-xs text-gray-400">
                    Tidak ada data {isAdminView ? "admin" : roleFilter === "guru" ? "guru" : "siswa"} yang sesuai dengan filter saat ini.
                  </td>
                </tr>
              ) : (
                paginatedUsers.map((student) => (
                  <tr
                      key={student.id}
                      onClick={() => selectMode && toggleSelect(student.id)}
                      className={`transition ${
                        selectMode
                          ? selectedIds.includes(student.id)
                            ? "cursor-pointer bg-[#1B5E3A]/5"
                            : "cursor-pointer hover:bg-gray-50/80"
                          : "hover:bg-gray-50/50"
                      }`}
                    >
                      {selectMode && (
                        <td className="py-4 pr-2" onClick={(e) => e.stopPropagation()}>
                          <input
                            type="checkbox"
                            checked={selectedIds.includes(student.id)}
                            onChange={() => toggleSelect(student.id)}
                            aria-label={`Pilih ${student.name}`}
                            className="h-4 w-4 rounded border-gray-300 accent-[#1B5E3A]"
                          />
                        </td>
                      )}
                      {/* SISWA / GURU / ADMIN */}
                    <td className="py-4 pr-4">
                      <div className="flex items-start gap-3">
                        <UserAvatar user={student} size="md" />
                        <div className="min-w-0">
                          <p className="font-bold text-[#111827]">{student.name}</p>
                          {!student.isUnactivated && (() => {
                            const sub =
                              student.role === "admin"
                                ? student.jabatan || "Admin Pokja PKL"
                                : student.role === "guru"
                                ? [student.nip ? `NIP ${student.nip}` : null, student.bidang_keahlian].filter(Boolean).join(" · ")
                                : [student.nisn, student.kelas].filter(Boolean).join(" · ");
                            return sub ? (
                              <p className="text-[11px] font-medium text-gray-500">{sub}</p>
                            ) : null;
                          })()}
                          <p className="mt-0.5 truncate text-[11px] text-gray-400">
                            {student.email}
                          </p>
                        </div>
                      </div>
                    </td>

                    {student.isUnactivated ? (
                      <>
                        <td colSpan={2} className="px-4 py-4">
                          <span className="text-[11px] font-medium text-amber-700">
                            Belum aktivasi — data profil belum dilengkapi.
                          </span>
                        </td>
                        <td className="px-4 py-4">
                          <span className="pointer-events-none select-none inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-bold text-amber-700">
                            Belum Aktivasi •
                          </span>
                        </td>
                        <td className="pl-4 py-4 text-right">
                          <button
                            type="button"
                            onClick={() => setDetailUser(student)}
                            className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2 py-1 font-bold text-[#1B5E3A] transition hover:bg-[#1B5E3A]/10"
                          >
                            <span>Detail</span>
                            <ChevronRight className="h-4 w-4 text-[#1B5E3A]" />
                          </button>
                        </td>
                      </>
                    ) : (
                      <>

                    {/* PENEMPATAN / DUDI / JABATAN */}
                    <td className="px-4 py-4">
                      {isAdminView ? (
                        <div>
                          <p className="font-semibold text-gray-800">{student.jabatan || "Admin Pokja PKL"}</p>
                          <p className="mt-0.5 text-[11px] text-gray-400">Administrator Sistem</p>
                        </div>
                      ) : roleFilter === "guru" ? (
                        (() => {
                          const gm = guruMetricsById[Number(student.id)] || {
                            supervisedCompanies: [],
                          };
                          return gm.supervisedCompanies.length > 0 ? (
                            <div>
                              <p className="font-semibold text-gray-800">
                                {gm.supervisedCompanies[0].nama}
                                {gm.supervisedCompanies.length > 1 && (
                                  <span className="pointer-events-none select-none ml-1.5 rounded bg-gray-100 px-1.5 py-0.5 text-[10px] font-bold text-gray-600">
                                    +{gm.supervisedCompanies.length - 1} DUDI
                                  </span>
                                )}
                              </p>
                              <p className="mt-0.5 text-[11px] text-gray-400">
                                {gm.supervisedCompanies
                                  .slice(1, 3)
                                  .map((c) => c.nama)
                                  .join(", ") || student.email}
                              </p>
                            </div>
                          ) : (
                            <div>
                              <p className="font-semibold text-amber-600">Belum ada DUDI bimbingan</p>
                              <p className="mt-0.5 text-[11px] text-gray-400">{student.email}</p>
                            </div>
                          );
                        })()
                      ) : student.company ? (
                        <div>
                          <p className="font-semibold text-gray-800">{student.company.nama}</p>
                          <p className="mt-0.5 text-[11px] text-gray-400">
                            {student.guru ? student.guru.name : "Belum ada pembimbing"}
                          </p>
                        </div>
                      ) : (
                        <div>
                          <p className="font-semibold text-amber-600">Belum ditempatkan</p>
                          <p className="mt-0.5 text-[11px] text-amber-500">
                            Belum ada pembimbing
                          </p>
                        </div>
                      )}
                    </td>

                    {/* JURNAL / SISWA BIMBINGAN / KONTAK */}
                    <td className="px-4 py-4">
                      {isAdminView ? (
                        <span className="text-xs font-medium text-gray-600">
                          {student.no_telp ? formatIndonesianPhone(student.no_telp, true) : "Belum diisi"}
                        </span>
                      ) : roleFilter === "guru" ? (
                        (() => {
                          const list =
                            guruMetricsById[Number(student.id)]?.supervisedStudents || [];
                          return list.length > 0 ? (
                            <div>
                              <span className="pointer-events-none select-none inline-flex items-center gap-1.5 rounded-lg bg-[#1B5E3A]/10 px-2.5 py-1 text-[11px] font-bold text-[#1B5E3A]">
                                <Users className="h-3 w-3" />
                                {list.length} Siswa Aktif
                              </span>
                              <p className="mt-1 max-w-[200px] truncate text-[11px] text-gray-400">
                                {list.slice(0, 2).map((s) => s.name).join(", ")}
                                {list.length > 2 ? ` +${list.length - 2}` : ""}
                              </p>
                            </div>
                          ) : (
                            <span className="text-[11px] text-gray-400">0 Siswa</span>
                          );
                        })()
                      ) : (
                        <div className="flex items-center gap-3">
                          <div className="h-1.5 w-24 overflow-hidden rounded-full bg-gray-100">
                            <div
                              className="h-full rounded-full bg-[#1B5E3A]"
                              style={{ width: `${student.journalProgress}%` }}
                            />
                          </div>
                          <span className="w-9 font-bold text-[#111827]">
                            {student.journalProgress}%
                          </span>
                        </div>
                      )}
                    </td>

                    {/* STATUS */}
                    <td className="px-4 py-4">
                      {(() => {
                        const pillText = isAdminView
                          ? student.is_active
                            ? "Aktif"
                            : "Nonaktif"
                          : roleFilter === "guru"
                          ? guruMetricsById[Number(student.id)]?.guruStatus ||
                            (student.is_active ? "Standby" : "Nonaktif")
                          : student.placementStatus;
                        return (
                          <span
                            className={`pointer-events-none select-none inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold ${statusPillStyle(
                              pillText
                            )}`}
                          >
                            {pillText} •
                          </span>
                        );
                      })()}
                    </td>

                    {/* AKSI */}
                    <td className="pl-4 py-4 text-right">
                      <button
                        type="button"
                        onClick={() => setDetailUser(student)}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2 py-1 font-bold text-[#1B5E3A] transition hover:bg-[#1B5E3A]/10"
                      >
                        <span>Detail</span>
                        <ChevronRight className="h-4 w-4 text-[#1B5E3A]" />
                      </button>
                    </td>
                      </>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        <div className="mt-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-t border-gray-100 pt-4 text-xs">
          <p className="text-gray-400">
            Menampilkan{" "}
            <strong className="font-semibold text-gray-600">
              {filteredUsers.length === 0 ? 0 : (safePage - 1) * perPage + 1}–
              {Math.min(safePage * perPage, filteredUsers.length)}
            </strong>{" "}
            dari <strong className="font-semibold text-gray-600">{filteredUsers.length}</strong> {isAdminView ? "admin" : roleFilter === "guru" ? "guru" : "siswa"}
          </p>

          <div className="flex items-center gap-1">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="flex h-7 w-7 items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100 disabled:opacity-40"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>

            {Array.from({ length: Math.min(totalPages, 3) }, (_, i) => i + 1).map((num) => (
              <button
                key={num}
                type="button"
                onClick={() => setPage(num)}
                className={`flex h-7 w-7 items-center justify-center rounded-lg font-bold transition ${
                  safePage === num
                    ? "bg-[#1B5E3A] text-white"
                    : "text-gray-600 hover:bg-gray-100"
                }`}
              >
                {num}
              </button>
            ))}

            {totalPages > 3 && <span className="px-1 text-gray-400">...</span>}

            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="flex h-7 w-7 items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100 disabled:opacity-40"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </section>

      {/* MODAL TAMBAH / EDIT SISWA */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-gray-200 bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between border-b border-gray-100 pb-4">
              <div>
                <h2 className="text-base font-bold text-[#111827]">
                  {editingUser ? "Edit Data Akun" : form.role === "guru" ? "Undang Guru Pembimbing Baru" : form.role === "admin" ? "Undang Admin Pokja Baru" : "Undang Siswa PKL Baru"}
                </h2>
                <p className="mt-0.5 text-xs text-gray-500">
                  {editingUser
                    ? "Perbarui informasi profil dan kontak pengguna."
                    : "Masukkan nama lengkap dan email aktif. Akun pengguna akan langsung aktif tanpa kode aktivasi."}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveUser} noValidate className="mt-4 space-y-4 text-xs">
              {formError && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 font-medium text-rose-700">
                  {formError}
                </div>
              )}

              {!editingUser ? (
                <>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block font-semibold text-gray-700">Nama Lengkap *</label>
                      <input
                        type="text"
                        value={form.name}
                        onChange={(e) => {
                          setForm({ ...form, name: e.target.value });
                          setFieldErrors((prev) => ({ ...prev, name: undefined }));
                        }}
                        placeholder="Nama lengkap sesuai identitas"
                        className={`w-full rounded-xl border px-3 py-2 text-xs outline-none ${fieldErrors.name ? "border-rose-400 bg-rose-50/30 focus:ring-2 focus:ring-rose-200" : "border-gray-200 focus:border-[#1B5E3A]"}`}
                      />
                      {fieldErrors.name && (
                        <p className="mt-1 text-[11px] font-medium text-rose-600">{fieldErrors.name}</p>
                      )}
                    </div>
                    <div>
                      <label className="mb-1 block font-semibold text-gray-700">Email Aktif *</label>
                      <input
                        type="email"
                        value={form.email}
                        onChange={(e) => {
                          setForm({ ...form, email: e.target.value });
                          setFieldErrors((prev) => ({ ...prev, email: undefined }));
                        }}
                        placeholder="nama@email.com"
                        className={`w-full rounded-xl border px-3 py-2 text-xs outline-none ${fieldErrors.email ? "border-rose-400 bg-rose-50/30 focus:ring-2 focus:ring-rose-200" : "border-gray-200 focus:border-[#1B5E3A]"}`}
                      />
                      {fieldErrors.email && (
                        <p className="mt-1 text-[11px] font-medium text-rose-600">{fieldErrors.email}</p>
                      )}
                    </div>
                  </div>

                  <div className="rounded-xl border border-[#1B5E3A]/15 bg-[#F6F7F5] px-3.5 py-3 text-[11px] text-gray-600">
                    Akun pengguna akan langsung aktif dan dapat masuk menggunakan email terdaftar serta kata sandi bawaan (sipkl12345).
                  </div>
                </>
              ) : (
                <>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block font-semibold text-gray-700">Peran Akun</label>
                      <SelectField
                        value={form.role}
                        disabled
                        onChange={(v) => setForm({ ...form, role: v })}
                        options={[
                          { value: "siswa", label: "Siswa PKL" },
                          { value: "guru", label: "Guru Pembimbing" },
                          { value: "admin", label: "Admin Pokja PKL" },
                        ]}
                      />
                    </div>
                    <div>
                      <label className="mb-1 block font-semibold text-gray-700">No. HP / WhatsApp</label>
                      <input
                        type="text"
                        value={form.no_telp}
                        onChange={(e) => setForm({ ...form, no_telp: formatIndonesianPhone(e.target.value, false) })}
                        onBlur={(e) => setForm({ ...form, no_telp: formatIndonesianPhone(e.target.value, true) })}
                        placeholder="+62 812-xxxx-xxxx"
                        className="w-full rounded-xl border border-gray-200 px-3 py-2 text-xs"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block font-semibold text-gray-700">Nama Lengkap *</label>
                      <input
                        type="text"
                        value={form.name}
                        onChange={(e) => {
                          setForm({ ...form, name: e.target.value });
                          setFieldErrors((prev) => ({ ...prev, name: undefined }));
                        }}
                        className={`w-full rounded-xl border px-3 py-2 text-xs outline-none ${fieldErrors.name ? "border-rose-400 bg-rose-50/30 focus:ring-2 focus:ring-rose-200" : "border-gray-200 focus:border-[#1B5E3A]"}`}
                      />
                      {fieldErrors.name && (
                        <p className="mt-1 text-[11px] font-medium text-rose-600">{fieldErrors.name}</p>
                      )}
                    </div>
                    <div>
                      <label className="mb-1 block font-semibold text-gray-700">Email Login *</label>
                      <input
                        type="email"
                        value={form.email}
                        onChange={(e) => {
                          setForm({ ...form, email: e.target.value });
                          setFieldErrors((prev) => ({ ...prev, email: undefined }));
                        }}
                        className={`w-full rounded-xl border px-3 py-2 text-xs outline-none ${fieldErrors.email ? "border-rose-400 bg-rose-50/30 focus:ring-2 focus:ring-rose-200" : "border-gray-200 focus:border-[#1B5E3A]"}`}
                      />
                      {fieldErrors.email && (
                        <p className="mt-1 text-[11px] font-medium text-rose-600">{fieldErrors.email}</p>
                      )}
                    </div>
                  </div>

                  {form.role === "siswa" && (
                    <div className="grid grid-cols-1 gap-3 rounded-xl bg-gray-50 p-3.5 sm:grid-cols-3">
                      <div>
                        <label className="mb-1 block font-semibold text-gray-700">NISN (10 Digit)</label>
                        <input
                          type="text"
                          maxLength={10}
                          value={form.nisn}
                          onChange={(e) => setForm({ ...form, nisn: e.target.value.replace(/\D/g, "") })}
                          className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 font-mono text-xs"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block font-semibold text-gray-700">Kelas</label>
                        <input
                          type="text"
                          value={form.kelas}
                          onChange={(e) => setForm({ ...form, kelas: e.target.value })}
                          className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block font-semibold text-gray-700">Jurusan</label>
                        <input
                          type="text"
                          value={form.jurusan}
                          onChange={(e) => setForm({ ...form, jurusan: e.target.value })}
                          className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs"
                        />
                      </div>
                    </div>
                  )}

                  {form.role === "admin" && (
                    <div className="rounded-xl bg-gray-50 p-3.5">
                      <label className="mb-1 block font-semibold text-gray-700">Jabatan Pokja PKL</label>
                      <input
                        type="text"
                        value={form.jabatan}
                        onChange={(e) => setForm({ ...form, jabatan: e.target.value })}
                        className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs"
                      />
                    </div>
                  )}

                  {form.role === "guru" && (
                    <div className="grid grid-cols-1 gap-3 rounded-xl bg-gray-50 p-3.5 sm:grid-cols-2">
                      <div>
                        <label className="mb-1 block font-semibold text-gray-700">NIP (18 Digit)</label>
                        <input
                          type="text"
                          maxLength={18}
                          value={form.nip}
                          onChange={(e) => setForm({ ...form, nip: e.target.value.replace(/\D/g, "") })}
                          className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block font-semibold text-gray-700">Bidang Keahlian</label>
                        <input
                          type="text"
                          value={form.bidang_keahlian}
                          onChange={(e) => setForm({ ...form, bidang_keahlian: e.target.value })}
                          className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs"
                        />
                      </div>
                    </div>
                  )}
                </>
              )}

              
              <div className="flex justify-end gap-2 border-t border-gray-100 pt-4">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl border border-gray-200 px-4 py-2 font-semibold text-gray-600 hover:bg-gray-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-xl bg-[#1B5E3A] px-4 py-2 font-bold text-white hover:bg-[#154A2E] disabled:opacity-50"
                >
                  {submitting ? "Menyimpan..." : editingUser ? "Simpan Perubahan" : "Simpan Akun"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL IMPOR CSV SISWA */}
      {csvModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-2xl border border-gray-200 bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between border-b border-gray-100 pb-3">
              <div>
                <h2 className="text-base font-bold text-[#111827]">Impor Data Siswa (CSV)</h2>
                <p className="text-xs text-gray-500">Unggah file CSV sesuai format template.</p>
              </div>
              <button
                type="button"
                onClick={() => setCsvModalOpen(false)}
                className="rounded-lg p-1 text-gray-400 hover:bg-gray-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleImportCsv} className="mt-4 space-y-4 text-xs">
              {csvError && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-rose-700">
                  {csvError}
                </div>
              )}

              <button
                type="button"
                onClick={downloadCsvTemplate}
                className="inline-flex items-center gap-1.5 font-semibold text-[#1B5E3A] hover:underline"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Unduh Template CSV</span>
              </button>

              <input
                type="file"
                accept=".csv,text/csv"
                onChange={(e) => setCsvFile(e.target.files?.[0] || null)}
                className="block w-full rounded-xl border border-gray-200 p-2.5 text-xs"
              />

              {csvResult && (
                <div className="rounded-xl bg-[#1B5E3A]/10 p-3 text-[#1B5E3A]">
                  Berhasil mengimpor <strong>{csvResult.created?.length || 0}</strong> siswa baru.
                </div>
              )}

              <div className="flex justify-end gap-2 border-t border-gray-100 pt-3">
                <button
                  type="button"
                  onClick={() => setCsvModalOpen(false)}
                  className="rounded-xl border border-gray-200 px-4 py-2 font-semibold text-gray-600"
                >
                  Tutup
                </button>
                <button
                  type="submit"
                  disabled={csvUploading}
                  className="rounded-xl bg-[#1B5E3A] px-4 py-2 font-bold text-white hover:bg-[#154A2E]"
                >
                  {csvUploading ? "Mengimpor..." : "Unggah & Impor"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL DETAIL SISWA / AKUN */}
      {detailUser && detailRelations && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => setDetailUser(null)}
        >
          <div
            className="w-full max-w-xl rounded-2xl border border-gray-200 bg-white p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 border-b border-gray-100 pb-4">
              <div className="flex items-center gap-3.5">
                <div className="relative">
                  <UserAvatar user={detailRelations.user} size="lg" />
                  <button
                    type="button"
                    disabled={uploadingAvatarId === detailRelations.user.id}
                    onClick={() => detailAvatarInputRef.current?.click()}
                    className="absolute -right-1 -bottom-1 flex h-6 w-6 items-center justify-center rounded-full bg-[#1B5E3A] text-white ring-2 ring-white"
                  >
                    <Camera className="h-3 w-3" />
                  </button>
                  <input
                    ref={detailAvatarInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={handleAdminUploadUserAvatar}
                    className="hidden"
                  />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-base font-bold text-[#111827]">{detailRelations.user.name}</h2>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        ROLE_META[detailRelations.user.role]?.badge || "bg-gray-100 text-gray-700"
                      }`}
                    >
                      {ROLE_META[detailRelations.user.role]?.label || detailRelations.user.role}
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        detailRelations.user.isUnactivated
                          ? "bg-amber-50 text-amber-700"
                          : detailRelations.user.is_active
                          ? "bg-[#1B5E3A]/10 text-[#1B5E3A]"
                          : "bg-rose-50 text-rose-700"
                      }`}
                    >
                      {detailRelations.user.isUnactivated
                        ? "Belum Aktivasi"
                        : detailRelations.user.is_active
                        ? "Aktif"
                        : "Nonaktif"}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-gray-500">{detailRelations.user.email}</p>
                  {!detailRelations.user.isUnactivated && (() => {
                    const u = detailRelations.user;
                    const metaLine =
                      u.role === "admin"
                        ? u.jabatan || "Admin Pokja PKL"
                        : u.role === "guru"
                        ? [u.nip ? `NIP ${u.nip}` : null, u.bidang_keahlian].filter(Boolean).join(" · ")
                        : [u.nisn ? `NISN ${u.nisn}` : null, u.kelas, u.jurusan].filter(Boolean).join(" · ");
                    return metaLine ? (
                      <p className="mt-0.5 text-[11px] font-medium text-gray-400">{metaLine}</p>
                    ) : null;
                  })()}
                </div>
              </div>

              <button
                type="button"
                onClick={() => setDetailUser(null)}
                className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-4 text-xs">
              {detailRelations.user.isUnactivated ? (
                <>
                  <div className="grid grid-cols-1 gap-2.5 rounded-xl border border-gray-200/80 bg-white p-3.5 sm:grid-cols-2">
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">Nama Lengkap</p>
                      <p className="mt-0.5 font-semibold text-gray-800">{detailRelations.user.name || "-"}</p>
                    </div>
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">Email</p>
                      <p className="mt-0.5 break-all font-semibold text-gray-800">{detailRelations.user.email || "-"}</p>
                    </div>
                  </div>
                  <div className="rounded-xl border border-amber-200/80 bg-amber-50/70 px-4 py-3 text-amber-800">
                    Akun ini <strong>belum aktivasi</strong> karena pengguna belum melengkapi data profil yang diperlukan.
                  </div>
                </>
              ) : (
              <>
              {/* Biodata & Kontak Lengkap */}
              <div className="grid grid-cols-1 gap-2.5 rounded-xl border border-gray-200/80 bg-white p-3.5 sm:grid-cols-2">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">Email</p>
                  <p className="mt-0.5 break-all font-semibold text-gray-800">{detailRelations.user.email || "-"}</p>
                </div>
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">No. HP / WhatsApp</p>
                  <p className="mt-0.5 font-semibold text-gray-800">{detailRelations.user.no_telp ? formatIndonesianPhone(detailRelations.user.no_telp, true) : "Belum diisi"}</p>
                </div>
                {detailRelations.user.role === "siswa" && (
                  <>
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">NISN</p>
                      <p className="mt-0.5 font-mono font-semibold text-gray-800">{detailRelations.user.nisn || "-"}</p>
                    </div>
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">Kelas &amp; Jurusan</p>
                      <p className="mt-0.5 font-semibold text-gray-800">
                        {[detailRelations.user.kelas, detailRelations.user.jurusan].filter(Boolean).join(" — ") || "Belum diisi"}
                      </p>
                    </div>
                  </>
                )}
                {detailRelations.user.role === "guru" && (
                  <>
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">NIP / NUPTK</p>
                      <p className="mt-0.5 font-mono font-semibold text-gray-800">
                        {[detailRelations.user.nip, detailRelations.user.nuptk].filter(Boolean).join(" / ") || "Belum diisi"}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">Bidang Keahlian</p>
                      <p className="mt-0.5 font-semibold text-gray-800">{detailRelations.user.bidang_keahlian || "Belum diisi"}</p>
                    </div>
                  </>
                )}
                {detailRelations.user.role === "admin" && (
                  <>
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">Jabatan</p>
                      <p className="mt-0.5 font-semibold text-gray-800">{detailRelations.user.jabatan || "Admin Pokja PKL"}</p>
                    </div>
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">Hak Akses</p>
                      <p className="mt-0.5 font-semibold text-[#1B5E3A]">Administrator Pokja PKL</p>
                    </div>
                  </>
                )}
                {detailRelations.user.alamat && (
                  <div className="sm:col-span-2">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">Alamat</p>
                    <p className="mt-0.5 font-medium text-gray-700">{detailRelations.user.alamat}</p>
                  </div>
                )}
              </div>

              {detailRelations.user.role === "siswa" && (
                <div className="rounded-xl border border-gray-200/80 bg-[#F6F7F5] p-4 space-y-2">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-gray-400">
                    Informasi Penempatan
                  </p>
                  {detailRelations.activePlacement ? (
                    <>
                      <p className="text-sm font-bold text-[#111827]">
                        {detailRelations.activePlacement.company?.nama || "Mitra Industri"}
                      </p>
                      <p className="text-gray-600">
                        Guru Pembimbing:{" "}
                        <strong>{detailRelations.activePlacement.guru?.name || "Belum ditetapkan"}</strong>
                      </p>
                      <p className="text-gray-500">
                        Periode:{" "}
                        {detailRelations.activePlacement.tanggal_selesai
                          ? `${detailRelations.activePlacement.tanggal_mulai || "-"} s.d. ${detailRelations.activePlacement.tanggal_selesai}`
                          : `Mulai ${detailRelations.activePlacement.tanggal_mulai || "-"} (Berjalan)`}
                      </p>
                    </>
                  ) : (
                    <p className="font-semibold text-amber-600">
                      Siswa belum memiliki penempatan DUDI aktif.
                    </p>
                  )}
                </div>
              )}

              {detailRelations.user.role === "guru" && (() => {
                const guidedList = detailRelations.activeGuided || [];
                const groupedByCompany = guidedList.reduce((acc, item) => {
                  const compId = item.company?.id || `unknown-${item.perusahaan_id || 0}`;
                  if (!acc[compId]) {
                    acc[compId] = {
                      company: item.company || { nama: "Mitra Industri" },
                      mentors: item.companyMentors || [],
                      items: [],
                    };
                  }
                  acc[compId].items.push(item);
                  return acc;
                }, {});
                const companyGroups = Object.values(groupedByCompany);

                return (
                  <div className="rounded-xl border border-gray-200/80 bg-[#F6F7F5] p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-gray-500">
                        Rincian DUDI &amp; Siswa Bimbingan
                      </p>
                      <div className="flex items-center gap-1.5">
                        <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-bold text-gray-700 border border-gray-200/80">
                          {companyGroups.length} DUDI
                        </span>
                        <span className="rounded-full bg-[#1B5E3A]/10 px-2.5 py-0.5 text-[11px] font-bold text-[#1B5E3A]">
                          {guidedList.length} Siswa Aktif
                        </span>
                      </div>
                    </div>

                    {companyGroups.length === 0 ? (
                      <p className="font-semibold text-amber-600">
                        Guru ini belum memiliki siswa bimbingan PKL yang aktif.
                      </p>
                    ) : (
                      <div className="max-h-60 space-y-2.5 overflow-y-auto pr-1">
                        {companyGroups.map((grp, idx) => (
                          <div
                            key={grp.company?.id || idx}
                            className="rounded-xl border border-gray-200/80 bg-white p-3 space-y-2"
                          >
                            <div className="flex items-start justify-between gap-2 border-b border-gray-100 pb-2">
                              <div>
                                <p className="text-xs font-bold text-[#111827]">
                                  {grp.company?.nama || "Mitra Industri"}
                                </p>
                                <p className="text-[11px] text-gray-400">
                                  {[
                                    grp.company?.wilayah,
                                    grp.mentors.length > 0
                                      ? `Mentor: ${grp.mentors.map((m) => m.name).join(", ")}`
                                      : null,
                                  ]
                                    .filter(Boolean)
                                    .join(" · ") || "Mitra PKL Aktif"}
                                </p>
                              </div>
                              <span className="shrink-0 rounded-md bg-gray-100 px-2 py-0.5 text-[10px] font-bold text-gray-600">
                                {grp.items.length} siswa
                              </span>
                            </div>

                            <div className="divide-y divide-gray-100">
                              {grp.items.map((item) => (
                                <div
                                  key={item.id}
                                  className="flex items-center justify-between gap-2 py-1.5 first:pt-0 last:pb-0"
                                >
                                  <div className="min-w-0">
                                    <p className="truncate font-semibold text-gray-800">
                                      {item.siswa?.name || `Siswa #${item.siswa_id}`}
                                    </p>
                                    <p className="truncate text-[11px] text-gray-400">
                                      {[
                                        item.siswa?.nisn ? `NISN ${item.siswa.nisn}` : null,
                                        item.siswa?.kelas,
                                        item.siswa?.jurusan,
                                      ]
                                        .filter(Boolean)
                                        .join(" · ") || "Siswa PKL"}
                                    </p>
                                  </div>
                                  <span className="shrink-0 text-[10px] font-medium text-gray-400">
                                    {item.tanggal_mulai || "-"}
                                  </span>
                                </div>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })()}

              </>
              )}
              <div className="flex flex-wrap items-center gap-2.5 border-t border-gray-100 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    const u = detailRelations.user;
                    setDetailUser(null);
                    openEditModal(u);
                  }}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3.5 py-2 font-semibold text-gray-700 shadow-2xs transition-all duration-150 hover:-translate-y-0.5 hover:bg-gray-50 hover:shadow-xs active:translate-y-0 active:scale-95"
                >
                  <Pencil className="h-3.5 w-3.5 text-gray-500" />
                  Edit Data
                </button>
                {!isSelfUser(detailRelations.user) && (
                  <>
                    <button
                      type="button"
                      onClick={() => handleResetPassword(detailRelations.user)}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2 font-semibold text-amber-800 shadow-2xs transition-all duration-150 hover:-translate-y-0.5 hover:bg-amber-100 hover:shadow-xs active:translate-y-0 active:scale-95"
                    >
                      <KeyRound className="h-3.5 w-3.5" />
                      Atur Ulang Kata Sandi
                    </button>
                    <button
                      type="button"
                      onClick={() => handleToggleActive(detailRelations.user)}
                      className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl border px-3.5 py-2 font-bold shadow-2xs transition-all duration-150 hover:-translate-y-0.5 hover:shadow-xs active:translate-y-0 active:scale-95 ${
                        detailRelations.user.is_active
                          ? "border-rose-600 bg-rose-600 text-white hover:bg-rose-700"
                          : "border-[#1B5E3A] bg-[#1B5E3A] text-white hover:bg-[#154A2E]"
                      }`}
                    >
                      <Power className="h-3.5 w-3.5" />
                      {detailRelations.user.is_active ? "Nonaktifkan" : "Aktifkan"}
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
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
