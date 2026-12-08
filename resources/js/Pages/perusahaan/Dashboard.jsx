import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Head, usePage } from "@inertiajs/react";
import {
  AlertTriangle,
  Award,
  BookOpen,
  Building2,
  CalendarCheck2,
  Check,
  CheckCircle2,
  ClipboardCheck,
  FileWarning,
  Loader2,
  Lock,
  Save,
  UserCheck,
  Users,
  X,
} from "lucide-react";
import PerusahaanLayout from "../../component/layout/PerusahaanLayout";
import { api } from "../../utils/api";
import { getUser, isLoggedIn, syncCurrentUser } from "../../utils/auth";
import { getPerusahaanSession, updatePerusahaanSession } from "../../utils/perusahaanAuth";
import { useNavigate } from "../../utils/router";

function unwrap(res) {
  if (!res?.ok) return [];
  if (Array.isArray(res.data)) return res.data;
  if (Array.isArray(res.data?.data)) return res.data.data;
  return [];
}

export default function Dashboard() {
  const nav = useNavigate();
  const navRef = useRef(nav);
  navRef.current = nav;
  const { url } = usePage();
  const cleanUrl = String(url || "").split("?")[0];

  const [session, setSessionState] = useState(() => getPerusahaanSession());
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState(() => {
    if (cleanUrl.startsWith("/perusahaan/profil")) return "profil";
    if (cleanUrl.startsWith("/perusahaan/siswa")) return "siswa";
    return "ringkasan";
  });

  useEffect(() => {
    if (cleanUrl.startsWith("/perusahaan/profil")) setActiveTab("profil");
    else if (cleanUrl.startsWith("/perusahaan/absensi") || cleanUrl.startsWith("/perusahaan/jurnal")) setActiveTab("validasi");
    else if (cleanUrl.startsWith("/perusahaan/siswa") || cleanUrl.startsWith("/perusahaan/penilaian")) setActiveTab("siswa");
    else if (cleanUrl.startsWith("/perusahaan/laporan")) setReportModal(true);
    else setActiveTab("ringkasan");
  }, [cleanUrl]);

  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState("");
  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(""), 4500);
  };

  const [dashboardStats, setDashboardStats] = useState({
    total_placements: 0,
    active_placements: 0,
    today_attendance: 0,
    present_today: 0,
    absent_today: 0,
    leave_today: 0,
    pending_leave_requests: 0,
    pending_journals: 0,
    total_projects: 0,
  });

  const [placements, setPlacements] = useState([]);
  const [attendances, setAttendances] = useState([]);
  const [journals, setJournals] = useState([]);
  const [leaves, setLeaves] = useState([]);
  const [assessments, setAssessments] = useState([]);
  const [reports, setReports] = useState([]);

  // Modal Penilaian 4 TP
  const [gradeModal, setGradeModal] = useState(null);
  const [gradeForm, setGradeForm] = useState({ tp1: "", tp2: "", tp3: "", tp4: "" });
  const [savingGrade, setSavingGrade] = useState(false);

  // Modal Laporan Kendala ke Guru
  const [reportModal, setReportModal] = useState(false);
  const [reportForm, setReportForm] = useState({
    placement_id: "",
    jenis: "Masalah",
    uraian: "",
  });
  const [savingReport, setSavingReport] = useState(false);

  // Form Profil Perusahaan & Ganti Password
  const [profileForm, setProfileForm] = useState({
    nama: session.nama || "",
    pic_nama: session.pic_nama || "",
    pic_jabatan: session.pic_jabatan || "PIC / Pembimbing Industri",
    bidang_usaha: session.bidang || "",
    no_telp: session.telepon || "",
    alamat: session.alamat || "",
    website: session.website || "",
    nomor_surat_balasan: session.nomor_surat_balasan || "",
  });
  const [savingProfile, setSavingProfile] = useState(false);

  const [pwForm, setPwForm] = useState({
    current_password: "",
    password: "",
    password_confirmation: "",
  });
  const [savingPw, setSavingPw] = useState(false);

  const loadAll = useCallback(async () => {
    if (!isLoggedIn()) {
      navRef.current("/login", { replace: true });
      return;
    }

    setLoading(true);
    try {
      const me = await syncCurrentUser(true);
      const user = me || getUser();
      if (!user || !["perusahaan", "dudi", "mentor"].includes(String(user.role || "").toLowerCase())) {
        navRef.current("/login", { replace: true });
        return;
      }

      const freshSession = getPerusahaanSession();
      setSessionState(freshSession);
      setProfileForm({
        nama: freshSession.nama || "",
        pic_nama: freshSession.pic_nama || "",
        pic_jabatan: freshSession.pic_jabatan || "PIC / Pembimbing Industri",
        bidang_usaha: freshSession.bidang || "",
        no_telp: freshSession.telepon || "",
        alamat: freshSession.alamat || "",
        website: freshSession.website || "",
        nomor_surat_balasan: freshSession.nomor_surat_balasan || "",
      });

      const [dashRes, plcRes, attRes, jrnRes, lvRes, assRes, repRes] = await Promise.all([
        api("/api/company/dashboard"),
        api("/api/company/placements"),
        api("/api/company/attendance"),
        api("/api/company/journals"),
        api("/api/company/leave-requests"),
        api("/api/company/assessments"),
        api("/api/company/reports"),
      ]);

      if (dashRes.ok && dashRes.data?.data) {
        setDashboardStats((prev) => ({ ...prev, ...dashRes.data.data }));
      }
      setPlacements(unwrap(plcRes));
      setAttendances(unwrap(attRes));
      setJournals(unwrap(jrnRes));
      setLeaves(unwrap(lvRes));
      setAssessments(unwrap(assRes));
      setReports(unwrap(repRes));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const assessmentByPlacement = useMemo(() => {
    const map = {};
    assessments.forEach((a) => {
      const pid = Number(a.placement_id);
      if (pid) map[pid] = a;
    });
    return map;
  }, [assessments]);

  const filteredPlacements = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return placements;
    return placements.filter((p) => {
      const nama = p.siswa?.user?.name || p.siswa?.nama || "";
      const kelas = p.siswa?.kelas || "";
      const pembimbing = p.pembimbing_nama || "";
      return (
        nama.toLowerCase().includes(q) ||
        kelas.toLowerCase().includes(q) ||
        pembimbing.toLowerCase().includes(q)
      );
    });
  }, [placements, searchQuery]);

  async function handleSaveSupervisor(placementId, pembimbingNama) {
    const res = await api(`/api/company/placements/${placementId}/supervisor`, {
      method: "PATCH",
      body: { pembimbing_nama: pembimbingNama.trim() || null },
    });
    if (res.ok) {
      setPlacements((prev) =>
        prev.map((p) =>
          p.id === placementId ? { ...p, pembimbing_nama: pembimbingNama.trim() || null } : p
        )
      );
      showToast("Nama pembimbing lapangan berhasil diperbarui.");
    }
  }

  async function handleValidateAttendance(attendanceId, decision) {
    const res = await api(`/api/company/attendance/${attendanceId}/validate`, {
      method: "PATCH",
      body: { decision },
    });
    if (res.ok) {
      showToast(decision === "validated" ? "Kehadiran siswa divalidasi." : "Kehadiran ditolak.");
      loadAll();
    } else {
      showToast(res.data?.message || "Gagal memproses validasi kehadiran.");
    }
  }

  async function handleBulkValidateAttendance() {
    const res = await api("/api/company/attendance/bulk-validate", {
      method: "POST",
      body: {},
    });
    if (res.ok) {
      showToast(res.data?.message || "Semua kehadiran pending berhasil divalidasi.");
      loadAll();
    }
  }

  async function handleReviewJournal(journalId, decision) {
    const comment =
      decision === "revision_required"
        ? window.prompt("Catatan revisi jurnal untuk siswa:", "Mohon lengkapi rincian kegiatan.")
        : null;
    if (decision === "revision_required" && comment === null) return;

    const res = await api(`/api/company/journals/${journalId}/review`, {
      method: "POST",
      body: { decision, comment },
    });
    if (res.ok) {
      showToast(decision === "approved" ? "Jurnal harian disetujui." : "Permintaan revisi dikirim.");
      loadAll();
    } else {
      showToast(res.data?.message || "Gagal memproses jurnal.");
    }
  }

  async function handleDecideLeave(leaveId, decision) {
    const res = await api(`/api/company/leave-requests/${leaveId}/decision`, {
      method: "PATCH",
      body: { decision },
    });
    if (res.ok) {
      showToast(decision === "approved" ? "Pengajuan izin disetujui." : "Pengajuan izin ditolak.");
      loadAll();
    } else {
      showToast(res.data?.message || "Gagal memproses pengajuan izin.");
    }
  }

  async function openGradeModal(placement) {
    const existing = assessmentByPlacement[Number(placement.id)];
    let targetAssessment = existing;

    if (!targetAssessment) {
      const res = await api(`/api/company/placements/${placement.id}/assessment`);
      if (res.ok && res.data?.data) {
        targetAssessment = res.data.data;
      }
    }

    const scores = Array.isArray(targetAssessment?.scores) ? targetAssessment.scores : [];
    const getTp = (k) => {
      const row = scores.find(
        (s) => s.category === k && ["mentor", "perusahaan"].includes(s.evaluator_role || s.evaluator?.role || "mentor")
      );
      return row ? String(row.score) : "";
    };

    setGradeForm({
      tp1: getTp("tp1"),
      tp2: getTp("tp2"),
      tp3: getTp("tp3"),
      tp4: getTp("tp4"),
    });
    setGradeModal({ placement, assessment: targetAssessment });
  }

  async function handleSaveGrade(e, finalize = false) {
    e.preventDefault();
    if (!gradeModal?.assessment || savingGrade) return;

    const payload = {
      tp1: Number(gradeForm.tp1),
      tp2: Number(gradeForm.tp2),
      tp3: Number(gradeForm.tp3),
      tp4: Number(gradeForm.tp4),
    };

    if (Object.values(payload).some((v) => Number.isNaN(v) || v < 0 || v > 100)) {
      showToast("Semua nilai TP1–TP4 wajib diisi antara 0 sampai 100.");
      return;
    }

    setSavingGrade(true);
    try {
      const saveRes = await api(
        `/api/company/assessments/${gradeModal.assessment.id}/scores/industry`,
        { method: "PUT", body: payload }
      );
      if (!saveRes.ok) {
        showToast(saveRes.data?.message || "Gagal menyimpan nilai IDUKA.");
        return;
      }

      if (finalize) {
        const finRes = await api(
          `/api/company/assessments/${gradeModal.assessment.id}/finalize`,
          { method: "POST" }
        );
        if (!finRes.ok) {
          showToast(finRes.data?.message || "Nilai tersimpan, namun finalisasi belum dapat dilakukan.");
          setGradeModal(null);
          loadAll();
          return;
        }
        showToast("Nilai IDUKA berhasil disimpan dan difinalisasi.");
      } else {
        showToast("Draf nilai IDUKA berhasil disimpan.");
      }

      setGradeModal(null);
      loadAll();
    } finally {
      setSavingGrade(false);
    }
  }

  async function handleCreateReport(e) {
    e.preventDefault();
    if (!reportForm.placement_id || !reportForm.uraian.trim() || savingReport) return;
    setSavingReport(true);
    try {
      const res = await api("/api/company/reports", {
        method: "POST",
        body: {
          placement_id: Number(reportForm.placement_id),
          jenis: reportForm.jenis,
          uraian: reportForm.uraian.trim(),
        },
      });
      if (!res.ok) {
        showToast(res.data?.message || "Gagal mengirim laporan ke guru pembimbing.");
        return;
      }
      setReportModal(false);
      setReportForm({ placement_id: "", jenis: "Masalah", uraian: "" });
      showToast("Laporan berhasil dikirim ke Guru Pembimbing.");
      loadAll();
    } finally {
      setSavingReport(false);
    }
  }

  async function handleSaveProfile(e) {
    e.preventDefault();
    if (savingProfile) return;
    setSavingProfile(true);
    try {
      const res = await api("/api/v1/profile", {
        method: "PUT",
        body: profileForm,
      });
      if (!res.ok) {
        showToast(res.data?.message || "Gagal memperbarui profil perusahaan.");
        return;
      }
      const updated = updatePerusahaanSession({
        nama: profileForm.nama,
        pic_nama: profileForm.pic_nama,
        pic_jabatan: profileForm.pic_jabatan,
        bidang: profileForm.bidang_usaha,
        telepon: profileForm.no_telp,
        alamat: profileForm.alamat,
        website: profileForm.website,
        nomor_surat_balasan: profileForm.nomor_surat_balasan,
      });
      setSessionState(updated);
      showToast("Profil perusahaan berhasil diperbarui.");
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleChangePassword(e) {
    e.preventDefault();
    if (savingPw) return;
    if (pwForm.password !== pwForm.password_confirmation) {
      showToast("Konfirmasi kata sandi baru tidak cocok.");
      return;
    }
    setSavingPw(true);
    try {
      const res = await api("/api/v1/change-password", {
        method: "POST",
        body: pwForm,
      });
      if (!res.ok) {
        showToast(res.data?.message || "Gagal mengganti kata sandi.");
        return;
      }
      updatePerusahaanSession({ passwordSementara: false });
      setPwForm({ current_password: "", password: "", password_confirmation: "" });
      showToast("Kata sandi akun perusahaan berhasil diperbarui.");
    } finally {
      setSavingPw(false);
    }
  }

  const attendancePct =
    dashboardStats.active_placements > 0
      ? Math.round((dashboardStats.present_today / dashboardStats.active_placements) * 100)
      : 0;

  const pendingAttendances = attendances.filter((a) => a.review_status === "pending");
  const pendingJournals = journals.filter((j) => j.status === "pending");
  const pendingLeaves = leaves.filter((l) => l.status === "pending");

  return (
    <PerusahaanLayout
      title={
        activeTab === "profil"
          ? "Profil Perusahaan"
          : activeTab === "siswa"
          ? "Siswa PKL & Pengawasan"
          : "Dashboard Perusahaan"
      }
      subtitle={`${session.nama || "Mitra Industri"} · PIC: ${session.pic_nama || "-"}`}
      pendingJurnalCount={dashboardStats.pending_journals}
      searchQuery={searchQuery}
      onSearchChange={setSearchQuery}
      toastEl={
        toast ? (
          <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-2xl bg-[#0D3B22] px-4 py-3 text-xs font-semibold text-white shadow-lg">
            <CheckCircle2 className="h-4 w-4 text-[#F5E000]" />
            <span>{toast}</span>
          </div>
        ) : null
      }
    >
      <Head title="Portal Perusahaan — SIPKL" />

      {/* SUB-NAVIGASI TAB TERPADU */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-200/80 pb-3">
        <div className="flex flex-wrap gap-1.5">
          {[
            { id: "ringkasan", label: "Ringkasan & Siswa", icon: Users },
            {
              id: "siswa",
              label: `Validasi Harian (${pendingAttendances.length + pendingJournals.length + pendingLeaves.length})`,
              icon: ClipboardCheck,
            },
            { id: "profil", label: "Profil & Akun Perusahaan", icon: Building2 },
          ].map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition cursor-pointer ${
                activeTab === id
                  ? "bg-[#1B5E3A] text-white shadow-xs"
                  : "bg-white text-gray-600 border border-gray-200/80 hover:bg-gray-50"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{label}</span>
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setReportModal(true)}
          className="inline-flex items-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs font-bold text-amber-900 hover:bg-amber-100 cursor-pointer"
        >
          <FileWarning className="h-3.5 w-3.5" />
          <span>Lapor Kendala ke Guru</span>
        </button>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-16 text-gray-500 gap-2 text-xs">
          <Loader2 className="h-5 w-5 animate-spin text-[#1B5E3A]" />
          <span>Memuat data pembimbingan perusahaan...</span>
        </div>
      ) : activeTab === "profil" ? (
        /* ================= TAB PROFIL PERUSAHAAN ================= */
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <form
            onSubmit={handleSaveProfile}
            className="lg:col-span-2 rounded-2xl border border-gray-200/80 bg-white p-6 space-y-4 text-xs"
          >
            <div className="border-b border-gray-100 pb-3">
              <h2 className="text-base font-bold text-[#111827]">Identitas Perusahaan & PIC</h2>
              <p className="text-gray-500 mt-0.5">
                Satu akun perusahaan mengelola seluruh siswa PKL yang ditempatkan di instansi ini.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block font-semibold text-gray-700 mb-1">Nama Perusahaan *</label>
                <input
                  type="text"
                  required
                  value={profileForm.nama}
                  onChange={(e) => setProfileForm({ ...profileForm, nama: e.target.value })}
                  className="w-full rounded-xl border border-gray-200 px-3 py-2.5 text-gray-800"
                />
              </div>
              <div>
                <label className="block font-semibold text-gray-700 mb-1">Bidang Usaha</label>
                <input
                  type="text"
                  value={profileForm.bidang_usaha}
                  onChange={(e) => setProfileForm({ ...profileForm, bidang_usaha: e.target.value })}
                  className="w-full rounded-xl border border-gray-200 px-3 py-2.5 text-gray-800"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block font-semibold text-gray-700 mb-1">
                  Nama Penanggung Jawab (PIC) *
                </label>
                <input
                  type="text"
                  required
                  value={profileForm.pic_nama}
                  onChange={(e) => setProfileForm({ ...profileForm, pic_nama: e.target.value })}
                  className="w-full rounded-xl border border-gray-200 px-3 py-2.5 text-gray-800"
                />
              </div>
              <div>
                <label className="block font-semibold text-gray-700 mb-1">Jabatan PIC</label>
                <input
                  type="text"
                  value={profileForm.pic_jabatan}
                  onChange={(e) => setProfileForm({ ...profileForm, pic_jabatan: e.target.value })}
                  className="w-full rounded-xl border border-gray-200 px-3 py-2.5 text-gray-800"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block font-semibold text-gray-700 mb-1">No. Telepon / WA</label>
                <input
                  type="text"
                  value={profileForm.no_telp}
                  onChange={(e) => setProfileForm({ ...profileForm, no_telp: e.target.value })}
                  className="w-full rounded-xl border border-gray-200 px-3 py-2.5 text-gray-800"
                />
              </div>
              <div>
                <label className="block font-semibold text-gray-700 mb-1">
                  Nomor Surat Balasan PKL
                </label>
                <input
                  type="text"
                  value={profileForm.nomor_surat_balasan}
                  onChange={(e) =>
                    setProfileForm({ ...profileForm, nomor_surat_balasan: e.target.value })
                  }
                  className="w-full rounded-xl border border-gray-200 px-3 py-2.5 text-gray-800"
                />
              </div>
            </div>

            <div>
              <label className="block font-semibold text-gray-700 mb-1">Alamat Kantor</label>
              <textarea
                rows={2}
                value={profileForm.alamat}
                onChange={(e) => setProfileForm({ ...profileForm, alamat: e.target.value })}
                className="w-full rounded-xl border border-gray-200 px-3 py-2.5 text-gray-800"
              />
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="submit"
                disabled={savingProfile}
                className="inline-flex items-center gap-2 rounded-xl bg-[#1B5E3A] px-5 py-2.5 font-bold text-white hover:bg-[#154A2E] disabled:opacity-50 cursor-pointer"
              >
                <Save className="h-4 w-4" />
                <span>{savingProfile ? "Menyimpan..." : "Simpan Profil Perusahaan"}</span>
              </button>
            </div>
          </form>

          <form
            onSubmit={handleChangePassword}
            className="rounded-2xl border border-gray-200/80 bg-white p-6 space-y-4 text-xs h-fit"
          >
            <div className="border-b border-gray-100 pb-3">
              <h2 className="text-base font-bold text-[#111827]">Keamanan Akun</h2>
              <p className="text-gray-500 mt-0.5">Ubah kata sandi login perusahaan.</p>
            </div>

            <div>
              <label className="block font-semibold text-gray-700 mb-1">Kata Sandi Saat Ini</label>
              <input
                type="password"
                required
                value={pwForm.current_password}
                onChange={(e) => setPwForm({ ...pwForm, current_password: e.target.value })}
                className="w-full rounded-xl border border-gray-200 px-3 py-2.5 text-gray-800"
              />
            </div>

            <div>
              <label className="block font-semibold text-gray-700 mb-1">Kata Sandi Baru</label>
              <input
                type="password"
                required
                minLength={8}
                value={pwForm.password}
                onChange={(e) => setPwForm({ ...pwForm, password: e.target.value })}
                className="w-full rounded-xl border border-gray-200 px-3 py-2.5 text-gray-800"
              />
            </div>

            <div>
              <label className="block font-semibold text-gray-700 mb-1">
                Konfirmasi Kata Sandi Baru
              </label>
              <input
                type="password"
                required
                minLength={8}
                value={pwForm.password_confirmation}
                onChange={(e) =>
                  setPwForm({ ...pwForm, password_confirmation: e.target.value })
                }
                className="w-full rounded-xl border border-gray-200 px-3 py-2.5 text-gray-800"
              />
            </div>

            <button
              type="submit"
              disabled={savingPw}
              className="w-full rounded-xl bg-[#0D3B22] py-2.5 font-bold text-white hover:bg-[#1B5E3A] disabled:opacity-50 cursor-pointer"
            >
              {savingPw ? "Memperbarui..." : "Perbarui Kata Sandi"}
            </button>
          </form>
        </div>
      ) : activeTab === "siswa" ? (
        /* ================= TAB VALIDASI KEHADIRAN, JURNAL & IZIN ================= */
        <div className="space-y-6">
          {/* 1. Validasi Presensi */}
          <section className="rounded-2xl border border-gray-200/80 bg-white p-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 pb-3.5">
              <div>
                <h2 className="text-base font-bold text-[#111827] flex items-center gap-2">
                  <CalendarCheck2 className="h-4 w-4 text-[#1B5E3A]" />
                  Validasi Kehadiran Siswa ({pendingAttendances.length} Menunggu)
                </h2>
                <p className="text-xs text-gray-500">
                  Verifikasi catatan masuk/pulang siswa di lokasi perusahaan.
                </p>
              </div>
              {pendingAttendances.length > 0 && (
                <button
                  type="button"
                  onClick={handleBulkValidateAttendance}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#1B5E3A] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#154A2E] cursor-pointer"
                >
                  <Check className="h-3.5 w-3.5" />
                  <span>Validasi Semua ({pendingAttendances.length})</span>
                </button>
              )}
            </div>

            {attendances.length === 0 ? (
              <p className="py-8 text-center text-xs text-gray-400">Belum ada data presensi siswa.</p>
            ) : (
              <div className="mt-3 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-gray-100 text-[11px] uppercase text-gray-500">
                      <th className="py-2.5 pr-3">Tanggal</th>
                      <th className="px-3 py-2.5">Siswa</th>
                      <th className="px-3 py-2.5">Status Harian</th>
                      <th className="px-3 py-2.5">Validasi</th>
                      <th className="py-2.5 pl-3 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {attendances.slice(0, 20).map((att) => (
                      <tr key={att.id}>
                        <td className="py-2.5 pr-3 font-medium text-gray-700">{att.local_date}</td>
                        <td className="px-3 py-2.5 font-semibold text-gray-900">
                          {att.placement?.siswa?.user?.name || `Siswa #${att.placement_id}`}
                        </td>
                        <td className="px-3 py-2.5 capitalize">{att.daily_status}</td>
                        <td className="px-3 py-2.5">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                              att.review_status === "validated"
                                ? "bg-emerald-50 text-emerald-700"
                                : "bg-amber-50 text-amber-700"
                            }`}
                          >
                            {att.review_status === "validated" ? "Tervalidasi" : "Menunggu"}
                          </span>
                        </td>
                        <td className="py-2.5 pl-3 text-right space-x-1.5">
                          {att.review_status !== "validated" && (
                            <>
                              <button
                                type="button"
                                onClick={() => handleValidateAttendance(att.id, "validated")}
                                className="rounded-lg bg-[#1B5E3A] px-2.5 py-1 text-[11px] font-bold text-white hover:bg-[#154A2E] cursor-pointer"
                              >
                                Validasi
                              </button>
                              <button
                                type="button"
                                onClick={() => handleValidateAttendance(att.id, "rejected")}
                                className="rounded-lg border border-rose-200 px-2.5 py-1 text-[11px] font-semibold text-rose-600 hover:bg-rose-50 cursor-pointer"
                              >
                                Tolak
                              </button>
                            </>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* 2. Review Jurnal Harian */}
          <section className="rounded-2xl border border-gray-200/80 bg-white p-5">
            <div className="border-b border-gray-100 pb-3.5">
              <h2 className="text-base font-bold text-[#111827] flex items-center gap-2">
                <BookOpen className="h-4 w-4 text-[#1B5E3A]" />
                Jurnal Kegiatan Harian ({pendingJournals.length} Menunggu)
              </h2>
            </div>

            {journals.length === 0 ? (
              <p className="py-8 text-center text-xs text-gray-400">Belum ada jurnal harian masuk.</p>
            ) : (
              <div className="mt-3 divide-y divide-gray-100">
                {journals.slice(0, 20).map((j) => (
                  <div key={j.id} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-gray-900">
                          {j.placement?.siswa?.user?.name || "Siswa PKL"}
                        </span>
                        <span className="text-gray-400">· {j.local_date}</span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                            j.status === "approved"
                              ? "bg-emerald-50 text-emerald-700"
                              : j.status === "revision_required"
                              ? "bg-rose-50 text-rose-700"
                              : "bg-amber-50 text-amber-700"
                          }`}
                        >
                          {j.status === "approved"
                            ? "Disetujui"
                            : j.status === "revision_required"
                            ? "Perlu Revisi"
                            : "Menunggu"}
                        </span>
                      </div>
                      <p className="text-gray-600 leading-relaxed">{j.activity_summary || j.activities}</p>
                    </div>

                    {j.status !== "approved" && (
                      <div className="flex shrink-0 items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleReviewJournal(j.id, "approved")}
                          className="rounded-xl bg-[#1B5E3A] px-3 py-1.5 font-bold text-white hover:bg-[#154A2E] cursor-pointer"
                        >
                          Setujui
                        </button>
                        <button
                          type="button"
                          onClick={() => handleReviewJournal(j.id, "revision_required")}
                          className="rounded-xl border border-gray-200 px-3 py-1.5 font-semibold text-gray-700 hover:bg-gray-50 cursor-pointer"
                        >
                          Revisi
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* 3. Pengajuan Izin Siswa */}
          {leaves.length > 0 && (
            <section className="rounded-2xl border border-gray-200/80 bg-white p-5">
              <h2 className="text-base font-bold text-[#111827] border-b border-gray-100 pb-3">
                Pengajuan Izin / Sakit Siswa ({pendingLeaves.length} Menunggu)
              </h2>
              <div className="mt-3 divide-y divide-gray-100 text-xs">
                {leaves.map((lv) => (
                  <div key={lv.id} className="py-3 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="font-bold text-gray-900">
                        {lv.placement?.siswa?.user?.name || "Siswa PKL"} · {lv.local_date}
                      </p>
                      <p className="text-gray-600">
                        Kategori: <strong className="capitalize">{lv.category}</strong> — {lv.reason}
                      </p>
                    </div>
                    {lv.status === "pending" ? (
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => handleDecideLeave(lv.id, "approved")}
                          className="rounded-xl bg-[#1B5E3A] px-3 py-1.5 font-bold text-white cursor-pointer"
                        >
                          Setujui
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDecideLeave(lv.id, "rejected")}
                          className="rounded-xl border border-rose-200 px-3 py-1.5 font-semibold text-rose-600 cursor-pointer"
                        >
                          Tolak
                        </button>
                      </div>
                    ) : (
                      <span className="rounded-full bg-gray-100 px-2.5 py-0.5 text-[11px] font-bold capitalize text-gray-700">
                        {lv.status}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      ) : (
        /* ================= TAB RINGKASAN UTAMA ================= */
        <>
          {/* KPI Strip */}
          <section className="grid grid-cols-2 xl:grid-cols-4 border-b border-gray-200/80 pb-5 xl:pb-6">
            <div className="border-r border-b xl:border-b-0 border-gray-200/80 pr-4 pb-4 xl:pr-6 xl:pb-0">
              <div className="text-2xl xl:text-[28px] font-extrabold tracking-tight text-[#111827]">
                {dashboardStats.active_placements} Siswa
              </div>
              <div className="mt-1 text-xs text-gray-500">Siswa PKL Aktif</div>
            </div>

            <div className="border-b xl:border-b-0 xl:border-r border-gray-200/80 pl-4 pb-4 xl:px-6 xl:pb-0">
              <div className="text-2xl xl:text-[28px] font-extrabold tracking-tight text-[#111827]">
                {dashboardStats.pending_journals} Jurnal
              </div>
              <div className="mt-1 text-xs text-gray-500">Menunggu Validasi</div>
            </div>

            <div className="border-r border-gray-200/80 pr-4 pt-4 xl:px-6 xl:pt-0">
              <div className="text-2xl xl:text-[28px] font-extrabold tracking-tight text-[#111827]">
                {dashboardStats.pending_leave_requests} Izin
              </div>
              <div className="mt-1 text-xs text-gray-500">Pengajuan Izin Pending</div>
            </div>

            <div className="pl-4 pt-4 xl:pl-6 xl:pt-0">
              <div className="text-2xl xl:text-[28px] font-extrabold tracking-tight text-[#111827]">
                {attendancePct}% Hadir
              </div>
              <div className="mt-1 text-xs text-gray-500">
                Presensi Hari Ini ({dashboardStats.present_today} dari {dashboardStats.active_placements})
              </div>
            </div>
          </section>

          {/* Daftar Siswa PKL, Pembimbing Lapangan & Penilaian 4 TP */}
          <section className="mt-6">
            <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-bold tracking-tight text-[#111827]">
                  Daftar Siswa PKL & Penilaian Industri (IDUKA)
                </h2>
                <p className="mt-0.5 text-xs text-gray-500">
                  Catat nama pembimbing lapangan di perusahaan (tanpa akun login terpisah) dan kelola nilai 4 TP siswa.
                </p>
              </div>
            </div>

            {filteredPlacements.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-gray-200 bg-white py-12 text-center">
                <p className="text-sm font-bold text-[#111827]">Belum ada siswa PKL aktif</p>
                <p className="mt-1 text-xs text-gray-500">
                  Siswa yang ditempatkan Admin sekolah ke {session.nama} akan muncul otomatis di sini.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto rounded-2xl border border-gray-200/80 bg-white">
                <table className="w-full border-collapse text-left">
                  <thead>
                    <tr className="border-b border-gray-200/80 text-[11px] font-bold uppercase tracking-wider text-gray-500">
                      <th className="py-3 pl-4 pr-3">Siswa & Kelas</th>
                      <th className="px-3 py-3">Guru Pembimbing</th>
                      <th className="px-3 py-3">Pembimbing Lapangan (Catatan)</th>
                      <th className="px-3 py-3">Jurnal</th>
                      <th className="py-3 pl-3 pr-4 text-right">Penilaian 4 TP</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 text-xs">
                    {filteredPlacements.map((p) => {
                      const ass = assessmentByPlacement[Number(p.id)];
                      const isFinalized = ass?.status === "finalized" || ass?.status === "released";
                      return (
                        <tr key={p.id} className="hover:bg-gray-50/70">
                          <td className="py-3 pl-4 pr-3">
                            <p className="font-bold text-[#111827]">
                              {p.siswa?.user?.name || `Siswa #${p.siswa_id}`}
                            </p>
                            <p className="text-[11px] text-gray-500">
                              {p.siswa?.kelas || "-"} · NISN {p.siswa?.nisn || "-"}
                            </p>
                          </td>
                          <td className="px-3 py-3 text-gray-700">
                            {p.teacher?.user?.name || "-"}
                          </td>
                          <td className="px-3 py-3">
                            <input
                              type="text"
                              defaultValue={p.pembimbing_nama || ""}
                              placeholder="Isi nama pembimbing lapangan..."
                              onBlur={(e) => {
                                if ((e.target.value || "") !== (p.pembimbing_nama || "")) {
                                  handleSaveSupervisor(p.id, e.target.value);
                                }
                              }}
                              className="w-full min-w-[190px] rounded-xl border border-gray-200 bg-gray-50/60 px-2.5 py-1.5 text-xs text-gray-800 focus:border-[#1B5E3A] focus:bg-white focus:outline-none"
                            />
                          </td>
                          <td className="px-3 py-3 text-gray-600">
                            <span className="font-bold text-[#111827]">
                              {(p.total_journals_count || 0) - (p.pending_journals_count || 0)}
                            </span>
                            /{p.total_journals_count || 0} disetujui
                          </td>
                          <td className="py-3 pl-3 pr-4 text-right">
                            {isFinalized ? (
                              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-[11px] font-bold text-emerald-700">
                                <Lock className="h-3 w-3" /> Final ({ass.rata_iduka ?? "-"})
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => openGradeModal(p)}
                                className="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3 py-1.5 font-bold text-[#111827] hover:border-[#1B5E3A] hover:text-[#1B5E3A] cursor-pointer"
                              >
                                <Award className="h-3.5 w-3.5 text-[#1B5E3A]" />
                                <span>{ass?.rata_iduka ? `Edit Nilai (${ass.rata_iduka})` : "Beri Nilai"}</span>
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* Riwayat Laporan Kendala */}
          {reports.length > 0 && (
            <section className="mt-6 rounded-2xl border border-gray-200/80 bg-white p-5">
              <h3 className="text-sm font-bold text-[#111827] border-b border-gray-100 pb-2.5">
                Riwayat Laporan ke Guru Pembimbing ({reports.length})
              </h3>
              <div className="mt-2.5 divide-y divide-gray-100 text-xs">
                {reports.map((r) => (
                  <div key={r.id} className="py-2.5 flex items-center justify-between gap-3">
                    <div>
                      <p className="font-bold text-gray-900">
                        [{r.jenis}] {r.siswa?.nama} — {r.guruNama}
                      </p>
                      <p className="text-gray-600 line-clamp-1">{r.uraian}</p>
                    </div>
                    <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-bold text-amber-800">
                      {r.status}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          )}
        </>
      )}

      {/* MODAL INPUT NILAI 4 TP IDUKA */}
      {gradeModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-2xl border border-gray-200 bg-white p-6 shadow-xl text-xs">
            <div className="flex items-start justify-between border-b border-gray-100 pb-3">
              <div>
                <h3 className="text-base font-bold text-[#111827]">Penilaian Industri (IDUKA)</h3>
                <p className="text-gray-500 mt-0.5">
                  {gradeModal.placement?.siswa?.user?.name} · {gradeModal.placement?.siswa?.kelas}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setGradeModal(null)}
                className="rounded-lg p-1 text-gray-400 hover:bg-gray-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={(e) => handleSaveGrade(e, false)} className="mt-4 space-y-3">
              {[
                { key: "tp1", label: "TP 1 — Penerapan Soft Skills & Sikap Kerja" },
                { key: "tp2", label: "TP 2 — Penerapan Norma, POS & K3LH" },
                { key: "tp3", label: "TP 3 — Kompetensi Teknis & Hasil Kerja" },
                { key: "tp4", label: "TP 4 — Kemandirian & Pengembangan Wawasan" },
              ].map(({ key, label }) => (
                <div key={key}>
                  <label className="block font-semibold text-gray-700 mb-1">{label}</label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    step="0.01"
                    required
                    value={gradeForm[key]}
                    onChange={(e) => setGradeForm({ ...gradeForm, [key]: e.target.value })}
                    placeholder="0 - 100"
                    className="w-full rounded-xl border border-gray-200 px-3 py-2 text-gray-800"
                  />
                </div>
              ))}

              <div className="flex flex-wrap justify-end gap-2 border-t border-gray-100 pt-3">
                <button
                  type="button"
                  onClick={() => setGradeModal(null)}
                  className="rounded-xl border border-gray-200 px-3.5 py-2 font-semibold text-gray-600"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={savingGrade}
                  className="rounded-xl border border-[#1B5E3A] px-3.5 py-2 font-bold text-[#1B5E3A] hover:bg-[#1B5E3A]/5 cursor-pointer"
                >
                  Simpan Draf
                </button>
                <button
                  type="button"
                  disabled={savingGrade}
                  onClick={(e) => handleSaveGrade(e, true)}
                  className="rounded-xl bg-[#1B5E3A] px-4 py-2 font-bold text-white hover:bg-[#154A2E] cursor-pointer"
                >
                  Finalisasi Nilai
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL LAPOR KENDALA KE GURU */}
      {reportModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-2xl border border-gray-200 bg-white p-6 shadow-xl text-xs">
            <div className="flex items-start justify-between border-b border-gray-100 pb-3">
              <div>
                <h3 className="text-base font-bold text-[#111827]">Lapor Kendala ke Guru</h3>
                <p className="text-gray-500 mt-0.5">
                  Laporan diteruskan langsung ke guru pembimbing sekolah.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setReportModal(false)}
                className="rounded-lg p-1 text-gray-400 hover:bg-gray-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleCreateReport} className="mt-4 space-y-3">
              <div>
                <label className="block font-semibold text-gray-700 mb-1">Pilih Siswa PKL *</label>
                <select
                  required
                  value={reportForm.placement_id}
                  onChange={(e) => setReportForm({ ...reportForm, placement_id: e.target.value })}
                  className="w-full rounded-xl border border-gray-200 px-3 py-2 text-gray-800"
                >
                  <option value="">-- Pilih Siswa --</option>
                  {placements.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.siswa?.user?.name || `Siswa #${p.siswa_id}`} ({p.siswa?.kelas || "-"})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-gray-700 mb-1">Jenis Laporan *</label>
                <select
                  value={reportForm.jenis}
                  onChange={(e) => setReportForm({ ...reportForm, jenis: e.target.value })}
                  className="w-full rounded-xl border border-gray-200 px-3 py-2 text-gray-800"
                >
                  <option value="Masalah">Kendala / Pembinaan Siswa</option>
                  <option value="Penghentian">Usulan Penghentian PKL</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-gray-700 mb-1">Uraian Kejadian *</label>
                <textarea
                  rows={4}
                  required
                  minLength={10}
                  value={reportForm.uraian}
                  onChange={(e) => setReportForm({ ...reportForm, uraian: e.target.value })}
                  placeholder="Jelaskan kronologi kendala kehadiran, kedisiplinan, atau teknis..."
                  className="w-full rounded-xl border border-gray-200 px-3 py-2 text-gray-800"
                />
              </div>

              <div className="flex justify-end gap-2 border-t border-gray-100 pt-3">
                <button
                  type="button"
                  onClick={() => setReportModal(false)}
                  className="rounded-xl border border-gray-200 px-3.5 py-2 font-semibold text-gray-600"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={savingReport}
                  className="rounded-xl bg-[#1B5E3A] px-4 py-2 font-bold text-white hover:bg-[#154A2E] disabled:opacity-50 cursor-pointer"
                >
                  {savingReport ? "Mengirim..." : "Kirim Laporan"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </PerusahaanLayout>
  );
}