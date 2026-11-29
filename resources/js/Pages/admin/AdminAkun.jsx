import { useEffect, useMemo, useRef, useState } from "react";
import { usePage } from "@inertiajs/react";
import {
  Building2,
  Camera,
  Check,
  Copy,
  FileCheck2,
  KeyRound,
  Lock,
  Pencil,
  Plus,
  CheckCircle2,
  Clock,
  Download,
  FileSpreadsheet,
  Power,
  Search,
  ShieldAlert,
  ShieldCheck,
  ArrowUpRight,
  Briefcase,
  CalendarRange,
  Eye,
  GraduationCap,
  MapPin,
  Phone,
  Upload,
  UserCheck,
  UserPlus,
  Users,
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
  siswa: {
    label: "Siswa PKL",
    badge: "bg-emerald-50 text-emerald-700 border-emerald-200",
    avatar: "bg-emerald-50 text-emerald-700 border border-emerald-200",
  },
  guru: {
    label: "Guru Pembimbing",
    badge: "bg-indigo-50 text-indigo-700 border-indigo-200",
    avatar: "bg-indigo-50 text-indigo-700 border border-indigo-200",
  },
  mentor: {
    label: "Mentor Industri",
    badge: "bg-sky-50 text-sky-700 border-sky-200",
    avatar: "bg-sky-50 text-sky-700 border border-sky-200",
  },
  admin: {
    label: "Admin / Pokja",
    badge: "bg-slate-100 text-slate-700 border-slate-300",
    avatar: "bg-slate-100 text-slate-700 border border-slate-300",
  },
};

function getAvatarInitials(name) {
  const parts = String(name || "U").trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "U";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

function UserAvatar({ user, size = "md" }) {
  const [imgError, setImgError] = useState(false);
  const src = user?.avatar || user?.avatar_url || "";
  useEffect(() => { setImgError(false); }, [src]);
  const sizeClass = size === "lg" ? "h-14 w-14 text-base" : size === "sm" ? "h-8 w-8 text-[11px]" : "h-10 w-10 text-xs";
  const toneClass = (ROLE_META[user?.role] || ROLE_META.siswa).avatar;
  return (
    <div className={`flex shrink-0 items-center justify-center overflow-hidden rounded-full font-bold ${sizeClass} ${toneClass}`}>
      {src && !imgError ? (
        <img src={src} alt={user?.name || "Foto profil"} onError={() => setImgError(true)} className="h-full w-full object-cover" />
      ) : (
        <span>{getAvatarInitials(user?.name)}</span>
      )}
    </div>
  );
}

function generateTempPassword() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ";
  const prefix = Array.from({ length: 4 }, () => chars[Math.floor(Math.random() * chars.length)]).join("");
  const num = Math.floor(1000 + Math.random() * 9000);
  return `PKL-${prefix}${num}`;
}

function syncSystemWarnings(state) {
  const tempUsers = state.users.filter((u) => u.is_active && u.must_change_password);
  const otherWarnings = (state.peringatanDini || []).filter(
    (w) => w.id !== "warn-2" && w.id !== "warn-mentor-kosong"
  );

  if (tempUsers.length > 0) {
    const previewNames = tempUsers
      .slice(0, 2)
      .map((u) => `${u.name} (${ROLE_META[u.role]?.label || u.role})`)
      .join(" dan ");
    otherWarnings.push({
      id: "warn-2",
      tingkat: "sedang",
      judul: `${tempUsers.length} Akun Masih Menggunakan Password Sementara`,
      deskripsi: `${previewNames}${tempUsers.length > 2 ? ` serta ${tempUsers.length - 2} akun lainnya` : ""} belum mengganti password awal.`,
      tautan: "/admin/akun",
      labelAksi: "Cek Status Akun",
    });
  }

  const activeCompanyIdsWithStudents = new Set(
    (state.penempatans || [])
      .filter((p) => p.status === "Aktif")
      .map((p) => Number(p.perusahaan_id))
  );

  const companiesWithoutMentor = (state.perusahaans || []).filter((c) => {
    if (!activeCompanyIdsWithStudents.has(Number(c.id))) return false;
    const activeMentors = state.users.filter(
      (u) => u.role === "mentor" && u.is_active && Number(u.perusahaan_id) === Number(c.id)
    );
    return activeMentors.length === 0;
  });

  if (companiesWithoutMentor.length > 0) {
    otherWarnings.unshift({
      id: "warn-mentor-kosong",
      tingkat: "tinggi",
      judul: "Perusahaan DUDI Tanpa Mentor Aktif",
      deskripsi: `${companiesWithoutMentor.map((c) => c.nama).join(", ")} memiliki siswa PKL aktif tetapi belum memiliki akun mentor aktif.`,
      tautan: "/admin/akun",
      labelAksi: "Tambah / Aktifkan Mentor",
    });
  }

  return otherWarnings;
}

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

export default function AdminAkun() {
  const { url } = usePage();
  const [admin] = useState(() => getAdminSession());
  const [state, setState] = useState(() => loadAdminState());
  const [roleFilter, setRoleFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("active");
  const [search, setSearch] = useState(() => {
    if (typeof window === "undefined") return "";
    return new URLSearchParams(window.location.search).get("q") || "";
  });

  useEffect(() => {
    const idx = url.indexOf("?");
    if (idx === -1) return;
    const q = new URLSearchParams(url.slice(idx)).get("q");
    if (q !== null) {
      setSearch(q);
      if (q.trim() !== "") {
        setStatusFilter("all");
      }
    }
  }, [url]);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState("");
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

  async function handleAdminUploadUserAvatar(e) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !detailRelations?.user) return;
    const targetUser = detailRelations.user;
    setUploadingAvatarId(targetUser.id);
    try {
      const res = await adminApi.uploadUserAvatar(targetUser.id, file);
      if (!res?.ok) return window.alert(res?.data?.message || "Gagal mengunggah foto profil pengguna.");
      const nextState = await syncAdminFromApi();
      const updated = (nextState?.users || []).find((u) => Number(u.id) === Number(targetUser.id));
      if (updated) setDetailUser(updated);
    } finally {
      setUploadingAvatarId(null);
    }
  }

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

      return {
        ...p,
        siswa,
        guru,
        company,
        specificMentor,
        companyMentors,
        assessment,
      };
    };

    if (target.role === "siswa") {
      const studentPlacements = placements
        .filter((p) => Number(p.siswa_id) === Number(target.id))
        .map(enrichPlacement)
        .sort((a, b) => Number(b.id) - Number(a.id));

      const activePlacement =
        studentPlacements.find((p) => p.status === "Aktif") ||
        studentPlacements[0] ||
        null;
      const historyPlacements = studentPlacements.filter(
        (p) => !activePlacement || Number(p.id) !== Number(activePlacement.id)
      );

      return {
        user: target,
        activePlacement,
        historyPlacements,
      };
    }

    if (target.role === "guru") {
      const guidedAll = placements
        .filter((p) => Number(p.guru_id) === Number(target.id))
        .map(enrichPlacement)
        .sort((a, b) => Number(b.id) - Number(a.id));

      const activeGuided = guidedAll.filter((p) => p.status === "Aktif");
      const pastGuided = guidedAll.filter((p) => p.status !== "Aktif");

      const companyGroupMap = {};
      activeGuided.forEach((p) => {
        const cid = Number(p.perusahaan_id);
        if (!companyGroupMap[cid]) {
          companyGroupMap[cid] = {
            company: p.company,
            mentors: p.companyMentors,
            students: [],
          };
        }
        companyGroupMap[cid].students.push(p);
      });

      return {
        user: target,
        activeGuided,
        pastGuided,
        companyGroups: Object.values(companyGroupMap),
      };
    }

    if (target.role === "mentor") {
      const company = target.perusahaan_id
        ? companyMap[Number(target.perusahaan_id)] || null
        : null;
      const coMentors = target.perusahaan_id
        ? allUsers.filter(
            (u) =>
              u.role === "mentor" &&
              Number(u.perusahaan_id) === Number(target.perusahaan_id) &&
              Number(u.id) !== Number(target.id)
          )
        : [];

      const directPlacements = placements
        .filter((p) => Number(p.mentor_id) === Number(target.id))
        .map(enrichPlacement)
        .sort((a, b) => Number(b.id) - Number(a.id));

      const companyActiveUnassigned = target.perusahaan_id
        ? placements
            .filter(
              (p) =>
                p.status === "Aktif" &&
                Number(p.perusahaan_id) === Number(target.perusahaan_id) &&
                !p.mentor_id
            )
            .map(enrichPlacement)
        : [];

      return {
        user: target,
        company,
        coMentors,
        activeStudents: directPlacements.filter((p) => p.status === "Aktif"),
        pastStudents: directPlacements.filter((p) => p.status !== "Aktif"),
        companyActiveUnassigned,
      };
    }

    return {
      user: target,
      summary: {
        activePlacements: placements.filter((p) => p.status === "Aktif").length,
        activeCompanies: (state.perusahaans || []).filter((c) => c.is_active).length,
        totalUsers: allUsers.length,
      },
    };
  }, [detailUser, userMap, companyMap, state.penempatans, state.penilaianAkhirs, state.users, state.perusahaans]);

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

  const counts = useMemo(() => {
    const users = state.users || [];
    return {
      all: users.length,
      siswa: users.filter((u) => u.role === "siswa").length,
      guru: users.filter((u) => u.role === "guru").length,
      mentor: users.filter((u) => u.role === "mentor").length,
      admin: users.filter((u) => u.role === "admin").length,
      tempPwd: users.filter((u) => u.role !== "siswa" && u.must_change_password).length,
      pendingActivation: users.filter((u) => u.role === "siswa" && u.is_activated === false).length,
    };
  }, [state.users]);

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (state.users || []).filter((u) => {
      if (roleFilter !== "all" && u.role !== roleFilter) return false;
      if (statusFilter === "active" && !u.is_active) return false;
      if (statusFilter === "inactive" && u.is_active) return false;
      if (statusFilter === "temp" && (u.role === "siswa" || !u.must_change_password)) return false;
      if (statusFilter === "pending_activation" && !(u.role === "siswa" && u.is_activated === false)) return false;

      if (!q) return true;
      const companyName = u.perusahaan_id ? companyMap[Number(u.perusahaan_id)]?.nama || "" : "";
      const haystack = [
        u.name,
        u.email,
        u.nisn,
        u.kelas,
        u.nip,
        u.nuptk,
        u.jurusan,
        u.jabatan,
        u.nomor_surat_balasan,
        companyName,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [state.users, roleFilter, statusFilter, search, companyMap]);

  function openCreateModal(defaultRole = "siswa") {
    const firstActiveCompany = (state.perusahaans || []).find((p) => p.is_active);
    const safeRole = defaultRole === "all" || defaultRole === "admin" ? "siswa" : defaultRole;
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
    if (user.role === "admin") return;
    setEditingUser(user);
    setFormError("");
    setForm({
      name: user.name || "",
      email: user.email || "",
      role: user.role || "siswa",
      no_telp: user.no_telp || "",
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

    const name = form.name.trim();
    const email = form.email.trim().toLowerCase();
    if (!name || !email) {
      setFormError("Nama lengkap dan email wajib diisi.");
      return;
    }

    const duplicateEmail = (state.users || []).some(
      (u) => u.email.toLowerCase() === email && (!editingUser || u.id !== editingUser.id)
    );
    if (duplicateEmail) {
      setFormError("Email tersebut sudah terdaftar pada akun lain.");
      return;
    }

    if (form.role === "siswa") {
      if (!/^[a-zA-Z0-9._%+-]+@smk\.belajar\.id$/i.test(email)) {
        setFormError("Email siswa wajib menggunakan akun belajar.id (@smk.belajar.id).");
        return;
      }
      if (!/^\d{10}$/.test(form.nisn.trim())) {
        setFormError("NISN wajib terdiri dari tepat 10 digit angka.");
        return;
      }
      if (!form.kelas.trim()) {
        setFormError("Kelas siswa wajib diisi (contoh: XI PPLG 1).");
        return;
      }
    }

    if (form.role === "guru") {
      if (form.nip.trim() && !/^\d{18}$/.test(form.nip.trim())) {
        setFormError("NIP wajib terdiri dari tepat 18 digit angka (atau kosongkan jika non-ASN).");
        return;
      }
      if (!form.bidang_keahlian.trim()) {
        setFormError("Bidang Keahlian wajib diisi untuk akun Guru Pembimbing.");
        return;
      }
    }

    if (form.role === "mentor") {
      if (!form.perusahaan_id) {
        setFormError("Pilih perusahaan mitra untuk akun Mentor Industri.");
        return;
      }
      if (!form.nomor_surat_balasan.trim()) {
        setFormError(
          "Nomor Surat Balasan Resmi perusahaan wajib diisi sesuai kebijakan Closed Registration."
        );
        return;
      }
    }

    const basePayload = {
      name,
      email,
      ...(editingUser ? {} : { role: form.role }),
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
      ...(form.role === "mentor" && {
        perusahaan_id: Number(form.perusahaan_id),
        jabatan: form.jabatan.trim() || "Mentor Industri",
        nomor_surat_balasan: form.nomor_surat_balasan.trim(),
      }),
    };

    setSubmitting(true);
    try {
      if (editingUser) {
        const res = await adminApi.updateUser(editingUser.id, basePayload);
        if (!res || !res.ok) {
          setFormError(res?.data?.message || `Gagal menyimpan akun ke server (HTTP ${res?.status || "Offline"}).`);
          return;
        }
        await syncAdminFromApi();
        setModalOpen(false);
      } else {
        const res = await adminApi.createUser(basePayload);
        if (!res || !res.ok) {
          setFormError(res?.data?.message || `Gagal menyimpan akun ke server (HTTP ${res?.status || "Offline"}).`);
          return;
        }
        const apiData = res.data?.data || {};
        const activationCode = apiData.activation_code;
        const tempPassword = apiData.temporary_password;
        const secret = activationCode || tempPassword;
        await syncAdminFromApi();
        if (secret) {
          setIssuedCredential({
            title: activationCode
              ? "Akun Siswa & Kode Aktivasi 14 Hari Diterbitkan"
              : "Akun Berhasil Diterbitkan",
            name,
            email,
            roleLabel: ROLE_META[form.role]?.label || form.role,
            isActivationCode: Boolean(activationCode),
            expiresAt: apiData.activation_expires_at || null,
            tempPassword: secret,
          });
          setCopied(false);
        }
        setModalOpen(false);
      }
    } finally {
      setSubmitting(false);
    }
  }

  async function handleResetPassword(user) {
    if (user.role === "admin") return;

    const res = await adminApi.resetUserPassword(user.id);
    if (!res || !res.ok) {
      window.alert(res?.data?.message || "Gagal mereset kata sandi pengguna.");
      return;
    }

    const apiData = res.data?.data || {};
    const activationCode = apiData.activation_code;
    const tempPassword = apiData.temporary_password;
    const secret = activationCode || tempPassword;
    await syncAdminFromApi();

    if (secret) {
      setIssuedCredential({
        title: activationCode
          ? "Kode Aktivasi 14 Hari Berhasil Diterbitkan Ulang"
          : "Password Sementara Berhasil Dibuat",
        name: user.name,
        email: user.email,
        roleLabel: ROLE_META[user.role]?.label || user.role,
        isActivationCode: Boolean(activationCode),
        expiresAt: apiData.activation_expires_at || null,
        tempPassword: secret,
      });
      setCopied(false);
    }
  }

  async function handleToggleActive(user) {
    if (user.role === "admin" || (admin?.email && user.email === admin.email)) return;

    const res = await adminApi.toggleUserStatus(user.id);
    if (!res || !res.ok) {
      window.alert(res?.data?.message || "Gagal mengubah status aktif akun.");
      return;
    }

    await syncAdminFromApi();
  }

  function formatShortDate(isoStr) {
    if (!isoStr) return "-";
    const d = new Date(isoStr);
    if (Number.isNaN(d.getTime())) return "-";
    return d.toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" });
  }

  function copyCredentialText() {
    if (!issuedCredential) return;
    const text = issuedCredential.isActivationCode
      ? `Aktivasi Akun SIPKL (Siswa PKL)\nNama: ${issuedCredential.name}\nEmail Belajar.id: ${issuedCredential.email}\nKode Aktivasi (Berlaku 14 Hari): ${issuedCredential.tempPassword}\nBuka halaman Login -> pilih tab "Aktivasi Siswa" untuk membuat password baru.`
      : `Akun SIPKL (${issuedCredential.roleLabel})\nNama: ${issuedCredential.name}\nEmail: ${issuedCredential.email}\nPassword Sementara: ${issuedCredential.tempPassword}\n(Wajib ganti password saat login pertama)`;
    navigator.clipboard?.writeText(text);
    setCopied(true);
  }

  function downloadCsvTemplate() {
    const csvContent = [
      "nama,nisn,email,kelas,jurusan,no_telp",
      "Ahmad Fauzan,0081234567,ahmad.fauzan12@smk.belajar.id,XI PPLG 1,PPLG,081234567890",
      "Siti Rahmawati,0081234568,siti.rahmawati34@smk.belajar.id,XI TJKT 2,TJKT,082198765432",
    ].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "template_impor_siswa_sipkl.csv";
    a.click();
    URL.revokeObjectURL(url);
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

  function downloadImportedCodesCsv() {
    const rows = csvResult?.created || [];
    if (!rows.length) return;
    const header = "nama,nisn,email,kelas,jurusan,kode_aktivasi_14_hari,berlaku_hingga";
    const body = rows.map((r) =>
      [
        `"${String(r.name || "").replace(/"/g, '""')}"`,
        r.nisn,
        r.email,
        `"${String(r.kelas || "").replace(/"/g, '""')}"`,
        `"${String(r.jurusan || "").replace(/"/g, '""')}"`,
        r.activation_code,
        formatShortDate(r.activation_expires_at),
      ].join(",")
    );
    const blob = new Blob([[header, ...body].join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `kode_aktivasi_siswa_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6">
      {/* Header & Kebijakan Closed Registration */}
      <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xs">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-[11px] font-semibold text-emerald-700">
              <Lock className="h-3.5 w-3.5" />
              Closed Registration Aktif • Registrasi Publik Ditutup
            </div>
            <h1 className="mt-2.5 text-xl font-bold text-slate-900">
              Manajemen Akun Pengguna
            </h1>
            <p className="mt-1 text-xs text-slate-500">
              Penerbitan akun terpusat untuk Siswa, Guru Pembimbing, dan Mentor Industri berdasarkan surat balasan resmi perusahaan.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setCsvFile(null);
                setCsvError("");
                setCsvResult(null);
                setCsvModalOpen(true);
              }}
              className="inline-flex items-center justify-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-800 transition hover:bg-emerald-100"
            >
              <Upload className="h-4 w-4" />
              Impor CSV Siswa
            </button>

            <button
              type="button"
              onClick={() => openCreateModal(roleFilter)}
              className="inline-flex items-center justify-center gap-2 rounded-2xl bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-slate-800"
            >
              <UserPlus className="h-4 w-4" />
              Terbitkan Akun Baru
            </button>
          </div>
        </div>

        {/* Banner Kredensial Sementara */}
        {issuedCredential && (
          <div className="mt-5 flex flex-col gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/80 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-xs font-bold text-emerald-900">
                <ShieldCheck className="h-4 w-4 text-emerald-600" />
                {issuedCredential.title} — {issuedCredential.name} ({issuedCredential.roleLabel})
              </div>
              <p className="text-xs text-emerald-800">
                Email: <span className="font-semibold">{issuedCredential.email}</span> •{" "}
                {issuedCredential.isActivationCode ? "Kode Aktivasi (14 Hari):" : "Password Sementara:"}{" "}
                <code className="rounded bg-white px-2 py-0.5 font-mono font-bold text-emerald-900">
                  {issuedCredential.tempPassword}
                </code>{" "}
                <span className="text-[11px] text-emerald-700">
                  {issuedCredential.isActivationCode
                    ? `(Berlaku s/d ${formatShortDate(issuedCredential.expiresAt)} • Hanya tampil sekali)`
                    : "(Wajib ganti password saat login pertama)"}
                </span>
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={copyCredentialText}
                className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-300 bg-white px-3 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
              >
                {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? "Tersalin" : "Salin Info Login"}
              </button>
              <button
                type="button"
                onClick={() => setIssuedCredential(null)}
                className="rounded-xl p-1.5 text-emerald-700 hover:bg-emerald-100"
                title="Tutup"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        {/* Ringkasan Mentor per Perusahaan */}
        <div className="mt-5 grid grid-cols-1 gap-3 border-t border-slate-100 pt-4 sm:grid-cols-2 lg:grid-cols-3">
          {(state.perusahaans || []).map((comp) => {
            const activeMentors = mentorCountByCompany[Number(comp.id)] || 0;
            return (
              <div
                key={comp.id}
                className="flex items-center justify-between rounded-2xl border border-slate-200/70 bg-slate-50/70 px-3.5 py-2.5"
              >
                <div className="min-w-0 max-w-[190px] xl:max-w-[230px]">
                  <p className="truncate text-xs font-semibold text-slate-800">{comp.nama}</p>
                  <p className="text-[11px] text-slate-500">
                    {activeMentors > 0
                      ? `${activeMentors} mentor aktif (multi-mentor didukung)`
                      : "Belum ada mentor aktif"}
                  </p>
                </div>
                <span
                  className={`ml-2 shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                    activeMentors > 0
                      ? "border-sky-200 bg-sky-50 text-sky-700"
                      : "border-amber-200 bg-amber-50 text-amber-700"
                  }`}
                >
                  {activeMentors} Mentor
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Filter Tab Role & Pencarian */}
      <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xs">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap gap-1.5">
            {[
              { key: "all", label: `Semua (${counts.all})` },
              { key: "siswa", label: `Siswa (${counts.siswa})` },
              { key: "guru", label: `Guru (${counts.guru})` },
              { key: "mentor", label: `Mentor Industri (${counts.mentor})` },
              { key: "admin", label: `Admin (${counts.admin})` },
            ].map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setRoleFilter(tab.key)}
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                  roleFilter === tab.key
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
              <option value="pending_activation">Belum Aktivasi ({counts.pendingActivation})</option>
              <option value="temp">Password Sementara ({counts.tempPwd})</option>
            </select>

            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari nama, email, NISN/NIP, perusahaan..."
                className="w-full rounded-xl border border-slate-200 py-2 pr-3 pl-8 text-xs text-slate-700 placeholder:text-slate-400 focus:border-slate-400 focus:outline-none sm:w-64"
              />
            </div>
          </div>
        </div>

        {/* Tabel Daftar Akun */}
        <div className="mt-5 overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-[11px] font-semibold tracking-wide text-slate-500 uppercase">
                <th className="py-3 pr-3 pl-1">Pengguna</th>
                <th className="px-3 py-3">Role</th>
                <th className="px-3 py-3">Identitas / Relasi Perusahaan</th>
                <th className="px-3 py-3">Status & Password</th>
                <th className="py-3 pl-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-xs text-slate-400">
                    Tidak ada akun pengguna yang sesuai dengan filter saat ini.
                  </td>
                </tr>
              ) : (
                filteredUsers.map((user) => {
                  const meta = ROLE_META[user.role] || ROLE_META.siswa;
                  const company = user.perusahaan_id
                    ? companyMap[Number(user.perusahaan_id)]
                    : null;
                  const isAdminRow = user.role === "admin";

                  return (
                    <tr
                      key={user.id}
                      onClick={() => setDetailUser(user)}
                      className="cursor-pointer transition hover:bg-slate-50/90"
                    >
                      <td className="py-3.5 pr-3 pl-1">
                        <div className="flex items-center gap-3">
                          <UserAvatar user={user} size="md" />
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <p className="truncate font-semibold text-slate-900">{user.name}</p>
                              <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                            </div>
                            <div className="flex flex-wrap items-center gap-1.5">
                              <p className="truncate text-[11px] text-slate-500">{user.email}</p>
                              {user.role === "siswa" &&
                                user.email &&
                                !/@smk\.belajar\.id$/i.test(user.email) && (
                                  <span
                                    title="Email siswa wajib berakhiran @smk.belajar.id"
                                    className="inline-flex items-center rounded-md border border-amber-200 bg-amber-50 px-1.5 py-0.5 text-[10px] font-semibold text-amber-700"
                                  >
                                    Bukan @smk.belajar.id
                                  </span>
                                )}
                            </div>
                            {user.no_telp && (
                              <p className="text-[11px] text-slate-400">{user.no_telp}</p>
                            )}
                          </div>
                        </div>
                      </td>

                      <td className="px-3 py-3.5">
                        <span
                          className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${meta.badge}`}
                        >
                          {meta.label}
                        </span>
                      </td>

                      <td className="px-3 py-3.5">
                        {user.role === "siswa" && (
                          <div>
                            <p className="font-medium text-slate-800">NISN: {user.nisn || "-"}</p>
                            <p className="text-[11px] text-slate-500">
                              {user.kelas || "-"} • {user.jurusan || "-"}
                            </p>
                          </div>
                        )}
                        {user.role === "guru" && (
                          <div>
                            <p className="font-medium text-slate-800">NIP: {user.nip || "-"}</p>
                            <p className="text-[11px] text-slate-500">
                              {user.bidang_keahlian || "-"}
                            </p>
                          </div>
                        )}
                        {user.role === "mentor" && (
                          <div className="space-y-0.5">
                            <p className="flex items-center gap-1.5 font-semibold text-slate-800">
                              <Building2 className="h-3.5 w-3.5 text-sky-600" />
                              {company ? company.nama : "Perusahaan belum dipilih"}
                            </p>
                            <p className="text-[11px] text-slate-500">
                              {user.jabatan || "Mentor Industri"}
                            </p>
                            <p className="inline-flex items-center gap-1 rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] text-slate-600">
                              <FileCheck2 className="h-3 w-3 text-emerald-600" />
                              Surat: {user.nomor_surat_balasan || "-"}
                            </p>
                          </div>
                        )}
                        {user.role === "admin" && (
                          <p className="text-slate-600">{user.jabatan || "Pokja PKL Sekolah"}</p>
                        )}
                      </td>

                      <td className="px-3 py-3.5">
                        <div className="flex flex-col items-start gap-1">
                          <span
                            className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                              user.is_active
                                ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                                : "border-rose-200 bg-rose-50 text-rose-700"
                            }`}
                          >
                            {user.is_active ? "Aktif" : "Nonaktif"}
                          </span>
                          {user.role === "siswa" ? (
                            user.is_activated === false ? (
                              <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-700">
                                <Clock className="h-3 w-3" />
                                Menunggu Aktivasi
                                {user.activation_expires_at ? ` (s/d ${formatShortDate(user.activation_expires_at)})` : ""}
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 rounded-full border border-sky-200 bg-sky-50 px-2 py-0.5 text-[10px] font-semibold text-sky-700">
                                <CheckCircle2 className="h-3 w-3" />
                                Teraktivasi
                              </span>
                            )
                          ) : (
                            user.must_change_password && (
                              <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-700">
                                <ShieldAlert className="h-3 w-3" />
                                Password Sementara
                              </span>
                            )
                          )}
                        </div>
                      </td>

                      <td
                        className="py-3.5 pl-3 text-right"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {isAdminRow ? (
                          <div className="inline-flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => setDetailUser(user)}
                              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-50"
                            >
                              <Eye className="h-3 w-3" />
                              Detail
                            </button>
                            <span className="inline-flex items-center rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-500">
                              Terproteksi
                            </span>
                          </div>
                        ) : (
                          <div className="inline-flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => setDetailUser(user)}
                              className="inline-flex items-center gap-1 rounded-xl border border-indigo-200 bg-indigo-50/70 px-2.5 py-1.5 text-[11px] font-semibold text-indigo-700 hover:bg-indigo-100"
                              title="Lihat detail & relasi akun"
                            >
                              <Eye className="h-3 w-3" />
                              Detail
                            </button>

                            <button
                              type="button"
                              onClick={() => openEditModal(user)}
                              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-50"
                              title="Edit akun"
                            >
                              <Pencil className="h-3 w-3" />
                              Edit
                            </button>

                            <button
                              type="button"
                              onClick={() => handleResetPassword(user)}
                              className="inline-flex items-center gap-1 rounded-xl border border-amber-200 bg-amber-50/70 px-2.5 py-1.5 text-[11px] font-semibold text-amber-800 hover:bg-amber-100"
                              title="Terbitkan password sementara baru"
                            >
                              <KeyRound className="h-3 w-3" />
                              {user.role === "siswa" ? "Kode Baru" : "Reset PW"}
                            </button>

                            <button
                              type="button"
                              onClick={() => handleToggleActive(user)}
                              className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-[11px] font-semibold transition ${
                                user.is_active
                                  ? "border-rose-200 bg-rose-50/70 text-rose-700 hover:bg-rose-100"
                                  : "border-emerald-200 bg-emerald-50/70 text-emerald-700 hover:bg-emerald-100"
                              }`}
                              title={user.is_active ? "Nonaktifkan akun" : "Aktifkan kembali akun"}
                            >
                              <Power className="h-3 w-3" />
                              {user.is_active ? "Nonaktifkan" : "Aktifkan"}
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Tambah / Edit Akun */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between border-b border-slate-100 pb-4">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  {editingUser ? "Edit Data Akun Pengguna" : "Terbitkan Akun Baru (Closed Registration)"}
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  {editingUser
                    ? "Perubahan relasi perusahaan mentor tidak memutus riwayat penempatan siswa."
                    : "Password sementara akan dibuat otomatis dan wajib diganti saat login pertama."}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveUser} className="mt-4 space-y-4 text-xs">
              {formError && (
                <div className="rounded-2xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
                  {formError}
                </div>
              )}

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">Role Akun</label>
                  <select
                    value={form.role}
                    disabled={Boolean(editingUser)}
                    onChange={(e) => setForm({ ...form, role: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-800 disabled:bg-slate-100"
                  >
                    <option value="siswa">Siswa PKL</option>
                    <option value="guru">Guru Pembimbing</option>
                    <option value="mentor">Mentor Industri</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block font-semibold text-slate-700">No. HP / WhatsApp</label>
                  <input
                    type="text"
                    value={form.no_telp}
                    onChange={(e) => setForm({ ...form, no_telp: e.target.value })}
                    placeholder="0812xxxxxxxx"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-800"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">Nama Lengkap *</label>
                  <input
                    type="text"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="Nama lengkap & gelar"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-800"
                    required
                  />
                </div>

                <div>
                  <label className="mb-1 block font-semibold text-slate-700">
                    {form.role === "siswa" ? "Email Belajar.id *" : "Email Login *"}
                  </label>
                  <input
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    placeholder={form.role === "siswa" ? "nama@smk.belajar.id" : "nama@domain.id"}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-800"
                    required
                  />
                  {form.role === "siswa" && (
                    <p className="mt-1 text-[10px] text-emerald-700">
                      Wajib domain @smk.belajar.id • Kode aktivasi 14 hari dibuat otomatis.
                    </p>
                  )}
                </div>
              </div>

              {/* Field Khusus Siswa */}
              {form.role === "siswa" && (
                <div className="space-y-3 rounded-2xl border border-emerald-100 bg-emerald-50/40 p-3.5">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block font-semibold text-slate-700">
                        NISN (10 Digit) *
                      </label>
                      <input
                        type="text"
                        maxLength={10}
                        value={form.nisn}
                        onChange={(e) =>
                          setForm({ ...form, nisn: e.target.value.replace(/\D/g, "") })
                        }
                        placeholder="0082301048"
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-mono text-xs text-slate-800"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block font-semibold text-slate-700">Kelas *</label>
                      <input
                        type="text"
                        value={form.kelas}
                        onChange={(e) => setForm({ ...form, kelas: e.target.value })}
                        placeholder="Contoh: XI PPLG 1"
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="mb-1 block font-semibold text-slate-700">Kompetensi Keahlian / Jurusan</label>
                    <input
                      type="text"
                      value={form.jurusan}
                      onChange={(e) => setForm({ ...form, jurusan: e.target.value })}
                      placeholder="Contoh: PPLG / TJKT / DKV"
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800"
                    />
                  </div>
                </div>
              )}

              {/* Field Khusus Guru */}
              {form.role === "guru" && (
                <div className="space-y-3 rounded-2xl border border-indigo-100 bg-indigo-50/40 p-3.5">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block font-semibold text-slate-700">NIP (18 Digit / Opsional Non-ASN)</label>
                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength={18}
                        value={form.nip}
                        onChange={(e) => setForm({ ...form, nip: e.target.value.replace(/\D/g, "").slice(0, 18) })}
                        placeholder="198704122015031002"
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block font-semibold text-slate-700">NUPTK (Opsional)</label>
                      <input
                        type="text"
                        value={form.nuptk}
                        onChange={(e) => setForm({ ...form, nuptk: e.target.value })}
                        placeholder="16 digit NUPTK"
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="mb-1 block font-semibold text-slate-700">Bidang Keahlian *</label>
                    <input
                      type="text"
                      value={form.bidang_keahlian}
                      onChange={(e) => setForm({ ...form, bidang_keahlian: e.target.value })}
                      placeholder="Rekayasa Perangkat Lunak"
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800"
                    />
                  </div>
                </div>
              )}

              {/* Field Khusus Mentor Industri */}
              {form.role === "mentor" && (
                <div className="space-y-3 rounded-2xl border border-sky-200 bg-sky-50/50 p-3.5">
                  <div>
                    <label className="mb-1 block font-semibold text-slate-700">
                      Perusahaan Mitra *
                    </label>
                    <select
                      value={form.perusahaan_id}
                      onChange={(e) => setForm({ ...form, perusahaan_id: e.target.value })}
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-800"
                    >
                      <option value="">-- Pilih Perusahaan DUDI --</option>
                      {(state.perusahaans || []).map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.nama} ({mentorCountByCompany[Number(p.id)] || 0} mentor aktif)
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block font-semibold text-slate-700">
                        No. Surat Balasan Resmi *
                      </label>
                      <input
                        type="text"
                        value={form.nomor_surat_balasan}
                        onChange={(e) =>
                          setForm({ ...form, nomor_surat_balasan: e.target.value })
                        }
                        placeholder="Contoh: SB/NVR/2026/015"
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block font-semibold text-slate-700">
                        Jabatan di Perusahaan
                      </label>
                      <input
                        type="text"
                        value={form.jabatan}
                        onChange={(e) => setForm({ ...form, jabatan: e.target.value })}
                        placeholder="Lead Developer / Supervisor"
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800"
                      />
                    </div>
                  </div>
                </div>
              )}

              <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
                >
                  <Plus className="h-3.5 w-3.5" />
                  {submitting
                    ? "Menyimpan..."
                    : editingUser
                    ? "Simpan Perubahan"
                    : "Terbitkan Akun"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Detail & Relasi Pengguna */}
      {detailUser && detailRelations && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          onClick={() => setDetailUser(null)}
        >
          <div
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-slate-200 bg-white p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header Modal */}
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-4">
              <div className="flex items-start gap-3.5">
                <div className="relative">
                  <UserAvatar user={detailRelations.user} size="lg" />
                  <button
                    type="button"
                    disabled={uploadingAvatarId === detailRelations.user.id}
                    onClick={() => detailAvatarInputRef.current?.click()}
                    title="Unggah / ganti foto profil"
                    className="absolute -right-1 -bottom-1 flex h-6 w-6 items-center justify-center rounded-full bg-slate-900 text-white ring-2 ring-white transition hover:bg-emerald-700 disabled:opacity-50"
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
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                        (ROLE_META[detailRelations.user.role] || ROLE_META.siswa).badge
                      }`}
                    >
                      {(ROLE_META[detailRelations.user.role] || ROLE_META.siswa).label}
                    </span>
                    <span
                      className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                        detailRelations.user.is_active
                          ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                          : "border-rose-200 bg-rose-50 text-rose-700"
                      }`}
                    >
                      {detailRelations.user.is_active ? "Aktif" : "Nonaktif"}
                    </span>
                  </div>
                  <h2 className="text-lg font-bold text-slate-900">{detailRelations.user.name}</h2>
                  <p className="text-xs text-slate-500">{detailRelations.user.email}</p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {detailRelations.user.role !== "admin" && (
                  <button
                    type="button"
                    onClick={() => {
                      const u = detailRelations.user;
                      setDetailUser(null);
                      openEditModal(u);
                    }}
                    className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Edit Akun
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setDetailUser(null)}
                  className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="mt-4 space-y-5 text-xs">
              {/* Biodata & Identitas Dasar */}
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                <div className="rounded-2xl border border-slate-200/70 bg-slate-50/70 p-3">
                  <p className="text-[11px] text-slate-400">No. Telepon / WhatsApp</p>
                  <p className="mt-0.5 flex items-center gap-1.5 font-semibold text-slate-800">
                    <Phone className="h-3.5 w-3.5 text-slate-400" />
                    {detailRelations.user.no_telp || "-"}
                  </p>
                </div>

                {detailRelations.user.role === "siswa" && (
                  <>
                    <div className="rounded-2xl border border-slate-200/70 bg-slate-50/70 p-3">
                      <p className="text-[11px] text-slate-400">NISN</p>
                      <p className="mt-0.5 font-mono font-semibold text-slate-800">
                        {detailRelations.user.nisn || "-"}
                      </p>
                    </div>
                    <div className="rounded-2xl border border-slate-200/70 bg-slate-50/70 p-3">
                      <p className="text-[11px] text-slate-400">Kelas & Jurusan</p>
                      <p className="mt-0.5 font-semibold text-slate-800">
                        {[detailRelations.user.kelas, detailRelations.user.jurusan]
                          .filter(Boolean)
                          .join(" • ") || "-"}
                      </p>
                    </div>
                  </>
                )}

                {detailRelations.user.role === "guru" && (
                  <>
                    <div className="rounded-2xl border border-slate-200/70 bg-slate-50/70 p-3">
                      <p className="text-[11px] text-slate-400">NIP / NUPTK</p>
                      <p className="mt-0.5 font-mono font-semibold text-slate-800">
                        {detailRelations.user.nip || detailRelations.user.nuptk || "-"}
                      </p>
                    </div>
                    <div className="rounded-2xl border border-slate-200/70 bg-slate-50/70 p-3">
                      <p className="text-[11px] text-slate-400">Bidang Keahlian</p>
                      <p className="mt-0.5 font-semibold text-slate-800">
                        {detailRelations.user.bidang_keahlian || "-"}
                      </p>
                    </div>
                  </>
                )}

                {detailRelations.user.role === "mentor" && (
                  <>
                    <div className="rounded-2xl border border-slate-200/70 bg-slate-50/70 p-3">
                      <p className="text-[11px] text-slate-400">Jabatan</p>
                      <p className="mt-0.5 font-semibold text-slate-800">
                        {detailRelations.user.jabatan || "Mentor Industri"}
                      </p>
                    </div>
                    <div className="rounded-2xl border border-slate-200/70 bg-slate-50/70 p-3">
                      <p className="text-[11px] text-slate-400">No. Surat Balasan</p>
                      <p className="mt-0.5 font-mono font-semibold text-slate-800">
                        {detailRelations.user.nomor_surat_balasan || "-"}
                      </p>
                    </div>
                  </>
                )}

                {detailRelations.user.role === "admin" && (
                  <div className="rounded-2xl border border-slate-200/70 bg-slate-50/70 p-3 sm:col-span-2">
                    <p className="text-[11px] text-slate-400">Peran & Wewenang</p>
                    <p className="mt-0.5 font-semibold text-slate-800">
                      {detailRelations.user.jabatan || "Pokja PKL Sekolah"}
                    </p>
                  </div>
                )}
              </div>

              {/* RELASI SISWA */}
              {detailRelations.user.role === "siswa" && (
                <div className="space-y-4">
                  <h3 className="text-xs font-bold tracking-wide text-slate-500 uppercase">
                    Relasi Penempatan & Pembimbingan PKL
                  </h3>

                  {!detailRelations.activePlacement ? (
                    <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-amber-800">
                      Siswa ini belum memiliki data penempatan PKL. Atur penempatannya melalui menu{" "}
                      <strong>Penempatan Siswa</strong>.
                    </div>
                  ) : (
                    <div className="space-y-3 rounded-2xl border border-emerald-200/80 bg-emerald-50/40 p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <Building2 className="h-4 w-4 text-sky-600" />
                          <span className="text-sm font-bold text-slate-900">
                            {detailRelations.activePlacement.company?.nama || "Perusahaan Mitra"}
                          </span>
                        </div>
                        <span className="rounded-full border border-emerald-200 bg-white px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                          Status: {detailRelations.activePlacement.status} •{" "}
                          {detailRelations.activePlacement.tahun_ajaran}
                        </span>
                      </div>

                      {detailRelations.activePlacement.company?.alamat && (
                        <p className="flex items-start gap-1.5 text-[11px] text-slate-600">
                          <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                          <span>{detailRelations.activePlacement.company.alamat}</span>
                        </p>
                      )}

                      <div className="flex flex-wrap gap-3 text-[11px] text-slate-600">
                        <span className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1 border border-slate-200/70">
                          <CalendarRange className="h-3.5 w-3.5 text-emerald-600" />
                          Mulai: <strong>{detailRelations.activePlacement.tanggal_mulai || "-"}</strong>
                          {detailRelations.activePlacement.tanggal_selesai
                            ? ` s.d. ${detailRelations.activePlacement.tanggal_selesai}`
                            : ""}
                        </span>
                        {detailRelations.activePlacement.company && (
                          <span className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1 border border-slate-200/70">
                            <Clock className="h-3.5 w-3.5 text-sky-600" />
                            {detailRelations.activePlacement.company.mode_kerja} (
                            {detailRelations.activePlacement.company.jam_masuk}–
                            {detailRelations.activePlacement.company.jam_pulang})
                          </span>
                        )}
                      </div>

                      {/* Kartu Guru & Mentor (Bisa diklik untuk berpindah detail) */}
                      <div className="grid grid-cols-1 gap-3 pt-1 sm:grid-cols-2">
                        <div className="rounded-2xl border border-slate-200/80 bg-white p-3">
                          <p className="flex items-center gap-1.5 text-[11px] font-medium text-slate-400">
                            <GraduationCap className="h-3.5 w-3.5 text-indigo-600" />
                            Guru Pembimbing (Sekolah)
                          </p>
                          {detailRelations.activePlacement.guru ? (
                            <button
                              type="button"
                              onClick={() => setDetailUser(detailRelations.activePlacement.guru)}
                              className="mt-1 flex w-full items-center justify-between text-left group"
                            >
                              <div>
                                <p className="font-bold text-indigo-700 group-hover:underline">
                                  {detailRelations.activePlacement.guru.name}
                                </p>
                                <p className="text-[11px] text-slate-500">
                                  {detailRelations.activePlacement.guru.no_telp ||
                                    detailRelations.activePlacement.guru.email}
                                </p>
                              </div>
                              <ArrowUpRight className="h-4 w-4 text-indigo-400" />
                            </button>
                          ) : (
                            <p className="mt-1 font-semibold text-slate-600">Belum ditentukan</p>
                          )}
                        </div>

                        <div className="rounded-2xl border border-slate-200/80 bg-white p-3">
                          <p className="flex items-center gap-1.5 text-[11px] font-medium text-slate-400">
                            <UserCheck className="h-3.5 w-3.5 text-sky-600" />
                            Mentor Industri (Lapangan)
                          </p>
                          {detailRelations.activePlacement.specificMentor ? (
                            <button
                              type="button"
                              onClick={() =>
                                setDetailUser(detailRelations.activePlacement.specificMentor)
                              }
                              className="mt-1 flex w-full items-center justify-between text-left group"
                            >
                              <div>
                                <p className="font-bold text-sky-700 group-hover:underline">
                                  {detailRelations.activePlacement.specificMentor.name}
                                </p>
                                <p className="text-[11px] text-slate-500">
                                  {detailRelations.activePlacement.specificMentor.jabatan ||
                                    "Mentor Industri"}
                                </p>
                              </div>
                              <ArrowUpRight className="h-4 w-4 text-sky-400" />
                            </button>
                          ) : detailRelations.activePlacement.companyMentors.length > 0 ? (
                            <div className="mt-1 space-y-1">
                              {detailRelations.activePlacement.companyMentors.map((m) => (
                                <button
                                  key={m.id}
                                  type="button"
                                  onClick={() => setDetailUser(m)}
                                  className="flex w-full items-center justify-between text-left text-sky-700 hover:underline"
                                >
                                  <span className="font-bold">{m.name}</span>
                                  <ArrowUpRight className="h-3.5 w-3.5" />
                                </button>
                              ))}
                            </div>
                          ) : (
                            <p className="mt-1 font-semibold text-amber-700">
                              Belum ada mentor aktif di DUDI ini
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center justify-between rounded-xl border border-slate-200/70 bg-white px-3 py-2 text-[11px]">
                        <span className="text-slate-500">Status Nilai Akhir PKL</span>
                        <span className="font-bold text-slate-900">
                          {detailRelations.activePlacement.assessment?.nilai_akhir !== null &&
                          detailRelations.activePlacement.assessment?.nilai_akhir !== undefined
                            ? `${detailRelations.activePlacement.assessment.nilai_akhir} (Sudah Final)`
                            : "Belum Difinalisasi"}
                        </span>
                      </div>
                    </div>
                  )}

                  {detailRelations.historyPlacements.length > 0 && (
                    <div className="space-y-2">
                      <p className="text-[11px] font-bold text-slate-500 uppercase">
                        Riwayat Penempatan Sebelumnya ({detailRelations.historyPlacements.length})
                      </p>
                      {detailRelations.historyPlacements.map((hp) => (
                        <div
                          key={hp.id}
                          className="rounded-2xl border border-slate-200 bg-slate-50 p-3 text-[11px]"
                        >
                          <div className="flex items-center justify-between font-semibold text-slate-800">
                            <span>{hp.company?.nama || "-"}</span>
                            <span className="rounded-full bg-slate-200 px-2 py-0.5 text-[10px]">
                              {hp.status}
                            </span>
                          </div>
                          <p className="mt-0.5 text-slate-500">
                            {hp.tanggal_mulai} s.d. {hp.tanggal_selesai || "-"}
                            {hp.alasan_perubahan ? ` • ${hp.alasan_perubahan}` : ""}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* RELASI GURU PEMBIMBING */}
              {detailRelations.user.role === "guru" && (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="rounded-2xl border border-indigo-200/80 bg-indigo-50/50 p-3.5">
                      <p className="text-[11px] font-medium text-indigo-700">
                        Siswa Bimbingan Aktif
                      </p>
                      <p className="mt-1 text-lg font-bold text-indigo-950">
                        {detailRelations.activeGuided.length} Siswa
                      </p>
                    </div>
                    <div className="rounded-2xl border border-sky-200/80 bg-sky-50/50 p-3.5">
                      <p className="text-[11px] font-medium text-sky-700">
                        Perusahaan Mitra (DUDI)
                      </p>
                      <p className="mt-1 text-lg font-bold text-sky-950">
                        {detailRelations.companyGroups.length} Instansi
                      </p>
                    </div>
                  </div>

                  {/* Relasi Perusahaan & Mentor Pendamping */}
                  <div className="space-y-2">
                    <h3 className="text-xs font-bold tracking-wide text-slate-500 uppercase">
                      Relasi DUDI & Mentor Industri Pendamping
                    </h3>
                    {detailRelations.companyGroups.length === 0 ? (
                      <p className="rounded-2xl border border-slate-200 bg-slate-50 p-3.5 text-slate-500">
                        Belum ada perusahaan mitra yang terhubung ke guru pembimbing ini.
                      </p>
                    ) : (
                      <div className="space-y-2.5">
                        {detailRelations.companyGroups.map((grp, idx) => (
                          <div
                            key={grp.company?.id || idx}
                            className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <p className="flex items-center gap-1.5 font-bold text-slate-900">
                                  <Building2 className="h-4 w-4 text-sky-600" />
                                  {grp.company?.nama || "Perusahaan Mitra"}
                                </p>
                                <p className="mt-0.5 text-[11px] text-slate-500">
                                  {grp.company?.alamat || "-"}
                                </p>
                              </div>
                              <span className="rounded-full border border-slate-200 bg-white px-2.5 py-0.5 text-[10px] font-semibold text-slate-700">
                                {grp.students.length} Siswa
                              </span>
                            </div>

                            <div className="mt-2.5 flex flex-wrap items-center gap-1.5 border-t border-slate-200/70 pt-2 text-[11px]">
                              <span className="text-slate-500">Mentor Industri:</span>
                              {grp.mentors.length > 0 ? (
                                grp.mentors.map((m) => (
                                  <button
                                    key={m.id}
                                    type="button"
                                    onClick={() => setDetailUser(m)}
                                    className="inline-flex items-center gap-1 rounded-lg border border-sky-200 bg-sky-50 px-2 py-0.5 font-semibold text-sky-700 hover:bg-sky-100"
                                  >
                                    {m.name}
                                    <ArrowUpRight className="h-3 w-3" />
                                  </button>
                                ))
                              ) : (
                                <span className="font-medium text-amber-700">
                                  Belum ada mentor aktif
                                </span>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Daftar Siswa Bimbingan */}
                  <div className="space-y-2">
                    <h3 className="text-xs font-bold tracking-wide text-slate-500 uppercase">
                      Daftar Siswa Bimbingan ({detailRelations.activeGuided.length})
                    </h3>
                    {detailRelations.activeGuided.length === 0 ? (
                      <p className="rounded-2xl border border-slate-200 bg-slate-50 p-3.5 text-slate-500">
                        Belum ada siswa aktif yang dibimbing.
                      </p>
                    ) : (
                      <div className="divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white">
                        {detailRelations.activeGuided.map((p) => (
                          <div
                            key={p.id}
                            className="flex flex-col justify-between gap-2 p-3 sm:flex-row sm:items-center"
                          >
                            <div>
                              {p.siswa ? (
                                <button
                                  type="button"
                                  onClick={() => setDetailUser(p.siswa)}
                                  className="inline-flex items-center gap-1 font-bold text-slate-900 hover:text-emerald-700 hover:underline"
                                >
                                  {p.siswa.name}
                                  <ArrowUpRight className="h-3.5 w-3.5 text-slate-400" />
                                </button>
                              ) : (
                                <p className="font-bold text-slate-900">Siswa #{p.siswa_id}</p>
                              )}
                              <p className="text-[11px] text-slate-500">
                                NISN: {p.siswa?.nisn || "-"} • {p.siswa?.kelas || "-"}
                              </p>
                            </div>
                            <div className="text-left sm:text-right">
                              <p className="font-semibold text-sky-700">
                                {p.company?.nama || "-"}
                              </p>
                              <p className="text-[11px] text-slate-500">
                                Mentor: {p.specificMentor?.name || p.companyMentors[0]?.name || "-"}
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* RELASI MENTOR INDUSTRI */}
              {detailRelations.user.role === "mentor" && (
                <div className="space-y-4">
                  {/* Detail Perusahaan Tempat Mentor Bekerja */}
                  <div className="space-y-2">
                    <h3 className="text-xs font-bold tracking-wide text-slate-500 uppercase">
                      Detail Perusahaan Mitra (DUDI)
                    </h3>
                    {!detailRelations.company ? (
                      <div className="rounded-2xl border border-amber-200 bg-amber-50 p-3.5 text-amber-800">
                        Mentor ini belum ditautkan ke perusahaan mitra mana pun.
                      </div>
                    ) : (
                      <div className="space-y-2.5 rounded-2xl border border-sky-200/80 bg-sky-50/40 p-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <Briefcase className="h-4 w-4 text-sky-600" />
                            <span className="text-sm font-bold text-slate-900">
                              {detailRelations.company.nama}
                            </span>
                          </div>
                          <span className="rounded-full border border-sky-200 bg-white px-2.5 py-0.5 text-[11px] font-semibold text-sky-700">
                            {detailRelations.company.bidang_usaha || "Mitra Industri"}
                          </span>
                        </div>

                        <p className="flex items-start gap-1.5 text-[11px] text-slate-600">
                          <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                          <span>{detailRelations.company.alamat || "-"}</span>
                        </p>

                        <div className="flex flex-wrap gap-2 text-[11px] text-slate-600">
                          <span className="rounded-lg border border-slate-200/70 bg-white px-2.5 py-1">
                            Jadwal: <strong>{detailRelations.company.mode_kerja}</strong> (
                            {detailRelations.company.jam_masuk}–
                            {detailRelations.company.jam_pulang})
                          </span>
                          <span className="rounded-lg border border-slate-200/70 bg-white px-2.5 py-1">
                            Telp: <strong>{detailRelations.company.no_telp || "-"}</strong>
                          </span>
                          <span className="rounded-lg border border-slate-200/70 bg-white px-2.5 py-1">
                            Email: <strong>{detailRelations.company.email || "-"}</strong>
                          </span>
                        </div>

                        {detailRelations.coMentors.length > 0 && (
                          <div className="flex flex-wrap items-center gap-1.5 border-t border-sky-200/60 pt-2 text-[11px]">
                            <span className="text-slate-500">Rekan Mentor di Kantor Ini:</span>
                            {detailRelations.coMentors.map((cm) => (
                              <button
                                key={cm.id}
                                type="button"
                                onClick={() => setDetailUser(cm)}
                                className="inline-flex items-center gap-1 rounded-lg border border-sky-200 bg-white px-2 py-0.5 font-semibold text-sky-700 hover:bg-sky-50"
                              >
                                {cm.name}
                                <ArrowUpRight className="h-3 w-3" />
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Daftar Siswa yang Dipegang Mentor */}
                  <div className="space-y-2">
                    <h3 className="text-xs font-bold tracking-wide text-slate-500 uppercase">
                      Siswa PKL yang Dibimbing ({detailRelations.activeStudents.length})
                    </h3>
                    {detailRelations.activeStudents.length === 0 ? (
                      <p className="rounded-2xl border border-slate-200 bg-slate-50 p-3.5 text-slate-500">
                        Belum ada siswa aktif yang ditugaskan khusus ke mentor ini.
                      </p>
                    ) : (
                      <div className="divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white">
                        {detailRelations.activeStudents.map((p) => (
                          <div
                            key={p.id}
                            className="flex flex-col justify-between gap-2 p-3 sm:flex-row sm:items-center"
                          >
                            <div>
                              {p.siswa ? (
                                <button
                                  type="button"
                                  onClick={() => setDetailUser(p.siswa)}
                                  className="inline-flex items-center gap-1 font-bold text-slate-900 hover:text-emerald-700 hover:underline"
                                >
                                  {p.siswa.name}
                                  <ArrowUpRight className="h-3.5 w-3.5 text-slate-400" />
                                </button>
                              ) : (
                                <p className="font-bold text-slate-900">Siswa #{p.siswa_id}</p>
                              )}
                              <p className="text-[11px] text-slate-500">
                                NISN: {p.siswa?.nisn || "-"} • {p.siswa?.kelas || "-"} • Mulai{" "}
                                {p.tanggal_mulai}
                              </p>
                            </div>
                            <div className="text-left sm:text-right">
                              <p className="text-[11px] text-slate-400">Guru Pembimbing</p>
                              {p.guru ? (
                                <button
                                  type="button"
                                  onClick={() => setDetailUser(p.guru)}
                                  className="inline-flex items-center gap-1 font-semibold text-indigo-700 hover:underline"
                                >
                                  {p.guru.name}
                                  <ArrowUpRight className="h-3 w-3" />
                                </button>
                              ) : (
                                <p className="font-semibold text-slate-600">-</p>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* RELASI ADMIN */}
              {detailRelations.user.role === "admin" && (
                <div className="grid grid-cols-3 gap-3">
                  <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3.5">
                    <p className="text-[11px] text-slate-500">Total Akun</p>
                    <p className="mt-1 text-base font-bold text-slate-900">
                      {detailRelations.summary.totalUsers} Pengguna
                    </p>
                  </div>
                  <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3.5">
                    <p className="text-[11px] text-slate-500">DUDI Aktif</p>
                    <p className="mt-1 text-base font-bold text-sky-700">
                      {detailRelations.summary.activeCompanies} Mitra
                    </p>
                  </div>
                  <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3.5">
                    <p className="text-[11px] text-slate-500">Penempatan Aktif</p>
                    <p className="mt-1 text-base font-bold text-emerald-700">
                      {detailRelations.summary.activePlacements} Siswa
                    </p>
                  </div>
                </div>
              )}
            </div>

            <div className="mt-5 flex justify-end border-t border-slate-100 pt-4">
              <button
                type="button"
                onClick={() => setDetailUser(null)}
                className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
