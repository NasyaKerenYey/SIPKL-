import { useEffect, useMemo, useState } from "react";
import {
  Building2,
  Check,
  Copy,
  FileCheck2,
  KeyRound,
  Lock,
  Pencil,
  Plus,
  Power,
  Search,
  ShieldAlert,
  ShieldCheck,
  UserPlus,
  X,
} from "lucide-react";
import { getAdminSession } from "../../utils/adminAuth";
import {
  adminApi,
  appendAuditLog,
  loadAdminState,
  onAdminDataChange,
  saveAdminState,
} from "../../utils/adminData";

const ROLE_META = {
  siswa: {
    label: "Siswa PKL",
    badge: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  guru: {
    label: "Guru Pembimbing",
    badge: "bg-indigo-50 text-indigo-700 border-indigo-200",
  },
  mentor: {
    label: "Mentor Industri",
    badge: "bg-sky-50 text-sky-700 border-sky-200",
  },
  admin: {
    label: "Admin / Pokja",
    badge: "bg-slate-100 text-slate-700 border-slate-300",
  },
};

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
  const [admin] = useState(() => getAdminSession());
  const [state, setState] = useState(() => loadAdminState());
  const [roleFilter, setRoleFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("active");
  const [search, setSearch] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const [issuedCredential, setIssuedCredential] = useState(null);
  const [copied, setCopied] = useState(false);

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
      tempPwd: users.filter((u) => u.must_change_password).length,
    };
  }, [state.users]);

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (state.users || []).filter((u) => {
      if (roleFilter !== "all" && u.role !== roleFilter) return false;
      if (statusFilter === "active" && !u.is_active) return false;
      if (statusFilter === "inactive" && u.is_active) return false;
      if (statusFilter === "temp" && !u.must_change_password) return false;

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
      const current = loadAdminState();
      let nextUsers;
      let nextAudit;

      if (editingUser) {
        const res = await adminApi.updateUser(editingUser.id, basePayload);
        if (res && !res.ok && res.status === 422) {
          setFormError(res.data?.message || "Validasi gagal. Periksa kembali data yang dimasukkan.");
          return;
        }

        nextUsers = current.users.map((u) =>
          u.id === editingUser.id ? { ...u, ...basePayload } : u
        );
        const companyInfo =
          form.role === "mentor"
            ? ` pada ${companyMap[Number(form.perusahaan_id)]?.nama || "Perusahaan"}`
            : "";
        nextAudit = appendAuditLog(current, {
          actor_name: admin?.name || "Admin Pokja PKL",
          action: "user.updated",
          target_label: `${name} <${email}>`,
          summary: `Memperbarui data akun ${name} (${ROLE_META[form.role]?.label || form.role})${companyInfo}.`,
        });
      } else {
        const res = await adminApi.createUser(basePayload);
        if (res && !res.ok && res.status === 422) {
          setFormError(res.data?.message || "Validasi gagal. Periksa kembali data yang dimasukkan.");
          return;
        }

        const apiData = res?.ok ? res.data?.data : null;
        const tempPassword = apiData?.temporary_password || generateTempPassword();
        const createdId = apiData?.user?.id || Date.now();

        const newUser = {
          id: createdId,
          ...basePayload,
          role: form.role,
          must_change_password: true,
        };
        nextUsers = [newUser, ...current.users];
        const detailText =
          form.role === "mentor"
            ? `Akun mentor dibuat untuk ${companyMap[Number(form.perusahaan_id)]?.nama || "DUDI"} berdasarkan surat balasan ${form.nomor_surat_balasan.trim()}.`
            : `Menerbitkan akun baru untuk ${name} (${ROLE_META[form.role]?.label || form.role}).`;

        nextAudit = appendAuditLog(current, {
          actor_name: admin?.name || "Admin Pokja PKL",
          action: "user.created",
          target_label: `${name} <${email}>`,
          summary: detailText,
        });

        setIssuedCredential({
          title: "Akun Berhasil Diterbitkan",
          name,
          email,
          roleLabel: ROLE_META[form.role]?.label || form.role,
          tempPassword,
        });
        setCopied(false);
      }

      const draftState = {
        ...current,
        users: nextUsers,
        auditLogs: nextAudit,
      };
      draftState.peringatanDini = syncSystemWarnings(draftState);
      saveAdminState(draftState);
      setModalOpen(false);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleResetPassword(user) {
    if (user.role === "admin") return;

    const res = await adminApi.resetUserPassword(user.id);
    const tempPassword = res?.ok
      ? res.data?.data?.temporary_password || generateTempPassword()
      : generateTempPassword();

    const current = loadAdminState();
    const nextUsers = current.users.map((u) =>
      u.id === user.id ? { ...u, must_change_password: true } : u
    );
    const nextAudit = appendAuditLog(current, {
      actor_name: admin?.name || "Admin Pokja PKL",
      action: "user.password_reset",
      target_label: `${user.name} <${user.email}>`,
      summary: `Mereset kata sandi sementara untuk ${user.name} (${ROLE_META[user.role]?.label || user.role}).`,
    });

    const draftState = {
      ...current,
      users: nextUsers,
      auditLogs: nextAudit,
    };
    draftState.peringatanDini = syncSystemWarnings(draftState);
    saveAdminState(draftState);

    setIssuedCredential({
      title: "Password Sementara Berhasil Dibuat",
      name: user.name,
      email: user.email,
      roleLabel: ROLE_META[user.role]?.label || user.role,
      tempPassword,
    });
    setCopied(false);
  }

  async function handleToggleActive(user) {
    if (user.role === "admin" || (admin?.email && user.email === admin.email)) return;

    await adminApi.toggleUserStatus(user.id);

    const nextStatus = !user.is_active;
    const current = loadAdminState();
    const nextUsers = current.users.map((u) =>
      u.id === user.id ? { ...u, is_active: nextStatus } : u
    );
    const nextAudit = appendAuditLog(current, {
      actor_name: admin?.name || "Admin Pokja PKL",
      action: nextStatus ? "user.activated" : "user.deactivated",
      target_label: `${user.name} <${user.email}>`,
      summary: nextStatus
        ? `Mengaktifkan kembali akun ${user.name} (${user.role}).`
        : `Menonaktifkan akun ${user.name} (${user.role}) tanpa menghapus riwayat data.`,
    });

    const draftState = {
      ...current,
      users: nextUsers,
      auditLogs: nextAudit,
    };
    draftState.peringatanDini = syncSystemWarnings(draftState);
    saveAdminState(draftState);
  }

  function copyCredentialText() {
    if (!issuedCredential) return;
    const text = `Akun SIPKL (${issuedCredential.roleLabel})\nNama: ${issuedCredential.name}\nEmail: ${issuedCredential.email}\nPassword Sementara: ${issuedCredential.tempPassword}\n(Wajib ganti password saat login pertama)`;
    navigator.clipboard?.writeText(text);
    setCopied(true);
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

          <button
            type="button"
            onClick={() => openCreateModal(roleFilter)}
            className="inline-flex items-center justify-center gap-2 rounded-2xl bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-slate-800"
          >
            <UserPlus className="h-4 w-4" />
            Terbitkan Akun Baru
          </button>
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
                Email: <span className="font-semibold">{issuedCredential.email}</span> • Password Sementara:{" "}
                <code className="rounded bg-white px-2 py-0.5 font-mono font-bold text-emerald-900">
                  {issuedCredential.tempPassword}
                </code>{" "}
                <span className="text-[11px] text-emerald-700">(Wajib ganti password saat login pertama)</span>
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
                <div className="min-w-0">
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
                <th className="py-3 pr-4">Pengguna</th>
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
                    <tr key={user.id} className="hover:bg-slate-50/70">
                      <td className="py-3.5 pr-4">
                        <p className="font-semibold text-slate-900">{user.name}</p>
                        <p className="text-[11px] text-slate-500">{user.email}</p>
                        {user.no_telp && (
                          <p className="text-[11px] text-slate-400">{user.no_telp}</p>
                        )}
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
                          {user.must_change_password && (
                            <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-700">
                              <ShieldAlert className="h-3 w-3" />
                              Password Sementara
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="py-3.5 pl-3 text-right">
                        {isAdminRow ? (
                          <span className="inline-flex items-center rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-500">
                            Akun Terproteksi
                          </span>
                        ) : (
                          <div className="inline-flex items-center justify-end gap-1.5">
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
                              Reset PW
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
                  <label className="mb-1 block font-semibold text-slate-700">Email Login *</label>
                  <input
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    placeholder="nama@domain.id"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-800"
                    required
                  />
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
    </div>
  );
}
