import React, { useCallback, useEffect, useRef, useState } from "react";
import { router } from "@inertiajs/react";
import { Bell, Building2, Menu, X } from "lucide-react";
import Logosipkl from "../assets/logo sipkl.png";
import useAttendance from "../hooks/useAttendance";
import AttendanceBanner from "../component/attendance/AttendanceBanner";
import ClockOutModal from "../component/attendance/ClockOutModal";
import AttendanceModal from "../component/attendance/AttendanceModal";
import AttendanceSummary from "../component/attendance/AttendanceSummary";
import AttendanceHistory from "../component/attendance/AttendanceHistory";
import {
  ERROR_MESSAGES,
  officeFromPenempatan,
  scheduleFromPenempatan,
} from "../utils/attendanceRules";
import useProfile, { DEFAULT_AVATAR } from "../hooks/useProfile";
import useJurnalStats from "../hooks/useJurnalStats";
import Banner from "../assets/bannerskanda.png";
import BannerM from "../assets/bannerm.png";

/* ---------- Toast ---------- */
function useToast(duration = 3000) {
  const [toast, setToast] = useState({ show: false, message: "" });
  const timer = useRef(null);

  useEffect(() => () => clearTimeout(timer.current), []);

  const showToast = useCallback(
    (message) => {
      clearTimeout(timer.current);
      setToast({ show: true, message });
      timer.current = setTimeout(
        () => setToast((t) => ({ ...t, show: false })),
        duration
      );
    },
    [duration]
  );

  return { toast, showToast };
}

/* ---------- Donut ---------- */
function Donut({ percent, label, color }) {
  const value = Math.min(100, Math.max(0, Math.round(Number(percent) || 0)));
  return (
    <div
      className="flex flex-col items-center gap-1.5 sm:gap-2 group"
      role="img"
      aria-label={`${label} ${value} persen`}
    >
      <div className="relative w-14 h-14 sm:w-20 sm:h-20 xl:w-24 xl:h-24 flex items-center justify-center transition-transform group-hover:scale-110">
        <svg className="w-full h-full -rotate-90" viewBox="0 0 36 36" aria-hidden="true">
          <path
            className="text-slate-100"
            strokeWidth="4"
            stroke="currentColor"
            fill="none"
            d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
          />
          {value > 0 && (
            <path
              className={color}
              strokeDasharray={`${value}, 100`}
              strokeWidth="4"
              strokeLinecap="round"
              stroke="currentColor"
              fill="none"
              d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
            />
          )}
        </svg>
        <span className="absolute font-black text-xs sm:text-base xl:text-lg text-slate-900">
          {value}%
        </span>
      </div>
      <span className="text-[9px] sm:text-xs font-bold text-slate-800 tracking-wider leading-tight text-center">{label}</span>
    </div>
  );
}

/* ---------- Strip penempatan ----------
   Bentuk data yang diharapkan (nanti dari backend):
   { perusahaan, mode, jamMasuk, jamPulang, hariKerja }
   Selama belum ada, strip menampilkan keadaan kosong. */
function PenempatanCard({ penempatan }) {
  const base =
    "bg-white px-4 py-4 sm:px-6 rounded-2xl sm:rounded-3xl shadow-sm border border-slate-100";

  if (!penempatan) {
    return (
      <section className={`${base} flex items-center gap-3`}>
        <Building2 className="w-5 h-5 text-slate-400 shrink-0" />
        <div>
          <h2 className="text-sm font-bold text-slate-900">Tempat PKL</h2>
          <p className="text-xs text-slate-500">
            Data penempatan belum tersedia. Hubungi admin sekolah.
          </p>
        </div>
      </section>
    );
  }

  const rows = [
    ["Mode kerja", penempatan.mode],
    ["Jam kerja", `${penempatan.jamMasuk} – ${penempatan.jamPulang}`],
    ["Hari kerja", penempatan.hariKerja],
  ];

  return (
    <section className={`${base} flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-8`}>
      <div className="flex items-center gap-3 min-w-0 sm:flex-1">
        <Building2 className="w-5 h-5 text-emerald-600 shrink-0" />
        <div className="min-w-0">
          <h2 className="text-sm font-bold text-slate-900 truncate">{penempatan.perusahaan}</h2>
          <p className="text-xs text-slate-500">Tempat PKL aktif</p>
        </div>
      </div>
      <dl className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-8 text-xs">
        {rows.map(([k, v]) => (
          <div key={k} className="flex justify-between sm:block border-b sm:border-b-0 border-slate-50 pb-1 sm:pb-0">
            <dt className="text-slate-500">{k}</dt>
            <dd className="font-semibold text-slate-800">{v}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

/* ---------- Dashboard ---------- */
const getInitials = (name) => {
  const parts = String(name || "Siswa").trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "SP";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
};

function Dashboard() {
  const { profile } = useProfile();
  const { toast, showToast } = useToast();
    const [showAbsenModal, setShowAbsenModal] = useState(false);
  const [showClockOutModal, setShowClockOutModal] = useState(false);

  const {
    now,
    todayRecord,
    isSunday,
    canFillToday,
    stats,
    attendancePercent,
    weekDays,
    history,
    saveAttendance,
    saveClockOut,
  } = useAttendance({
    schedule: scheduleFromPenempatan(profile?.penempatan),
    office: officeFromPenempatan(profile?.penempatan),
  });

  const jurnal = useJurnalStats();
  const belumJurnal = !isSunday && !jurnal.filledToday;

  // Sesuaikan nama field dengan isi useProfile milikmu
  const nama =
    profile?.nama ?? profile?.name ?? profile?.namaLengkap ?? profile?.fullName ?? "";
  const penempatan = profile?.penempatan ?? null;

  const handleSave = async (data) => {
    const result = await saveAttendance(data);

    if (result.ok) {
      setShowAbsenModal(false);
      showToast(
        `Absensi berhasil dicatat: ${data.status}${
          result.menitTerlambat ? ` (terlambat ${result.menitTerlambat} menit)` : ""
        }`
      );
      return;
    }

    showToast(ERROR_MESSAGES[result.reason] ?? "Gagal menyimpan absensi.");
    // Kalau sudah diisi atau hari Minggu, modal tidak perlu tetap terbuka
    if (["filled", "sunday", "outside"].includes(result.reason)) {
      setShowAbsenModal(false);
    }
  };

  const handleBell = () => {
    const pesan = [];
    if (canFillToday) pesan.push("Kamu belum mengisi absensi hari ini.");
    if (belumJurnal) pesan.push("Jurnal harian hari ini belum diisi.");
    showToast(pesan.length ? pesan.join(" ") : "Tidak ada notifikasi baru hari ini.");
  };

  return (
    <div>
      {/* TOAST */}
      <div
        role="status"
        aria-live="polite"
        className={`fixed top-4 right-4 left-4 sm:left-auto z-[70] transition-all duration-300 ${
          toast.show
            ? "opacity-100 translate-y-0"
            : "opacity-0 -translate-y-4 pointer-events-none"
        }`}
      >
        <div className="bg-slate-900 text-white px-4 py-3 rounded-2xl shadow-xl flex items-center gap-3 sm:w-fit sm:ml-auto">
          <Bell className="w-5 h-5 text-emerald-400 shrink-0" />
          <span className="text-xs font-medium">{toast.message}</span>
        </div>
      </div>
      <div className="space-y-5 sm:space-y-6">
          {/* HEADER DESKTOP */}
          <header className="hidden lg:flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 sm:gap-3">
              <img
                src={Logosipkl}
                alt="SIPKL"
                className="h-8 sm:h-10 w-auto object-contain"
              />
            </div>

            <div className="flex items-center gap-2.5 sm:gap-4">
              <button
                onClick={handleBell}
                aria-label={
                  canFillToday || belumJurnal
                    ? "Notifikasi: ada yang belum diisi hari ini"
                    : "Notifikasi"
                }
                className="relative p-2.5 bg-white rounded-full border border-slate-200 shadow-sm cursor-pointer hover:bg-slate-50 transition-all active:scale-95 min-h-[44px] min-w-[44px] flex items-center justify-center shrink-0"
              >
                <Bell className="w-5 h-5 sm:w-6 sm:h-6 text-slate-700" />
                {(canFillToday || belumJurnal) && (
                  <span className="absolute top-1 right-1 w-2.5 h-2.5 bg-red-600 rounded-full border-2 border-white" />
                )}
              </button>

              <button
                onClick={() => router.visit("/profile")}
                aria-label="Buka profil"
                className="w-10 h-10 sm:w-11 sm:h-11 rounded-full overflow-hidden border-2 border-emerald-600 shadow-sm cursor-pointer hover:opacity-90 transition-opacity shrink-0 min-h-[44px] min-w-[44px]"
              >
                {profile?.avatar ? <img src={profile.avatar} alt="Foto profil" className="w-full h-full object-cover" /> : <span>{getInitials(profile?.name)}</span>}
              </button>
            </div>
          </header>

          {/* SAMBUTAN + BANNER */}
          <section className="space-y-3">
            <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold text-center text-slate-900">
              {nama ? `Selamat datang, ${nama}` : "Selamat datang"}
            </h1>
            <picture>
              {/* Layar kecil (< 640px) memakai versi mobile */}
              <source media="(max-width: 639px)" srcSet={BannerM} />
              <img
                src={Banner}
                alt="Selamat datang di SIPKL"
                className="w-full aspect-[16/9] sm:aspect-[2/1] lg:aspect-[16/5] max-h-[420px] object-cover rounded-2xl sm:rounded-3xl shadow-sm"
              />
            </picture>
          </section>

          {/* ABSENSI HARI INI */}
          <AttendanceBanner
            todayRecord={todayRecord}
            isSunday={isSunday}
            onFill={() => setShowAbsenModal(true)}
            onClockOut={() => setShowClockOutModal(true)}
          />

          <ClockOutModal
            open={showClockOutModal}
            todayRecord={todayRecord}
            onClose={() => setShowClockOutModal(false)}
            onSave={async (payload) => {
              const result = await saveClockOut(payload);
              if (result.ok) {
                setShowClockOutModal(false);
                showToast(
                  result.early
                    ? "Pengajuan pulang cepat terkirim dan menunggu persetujuan mentor."
                    : "Absen pulang berhasil dicatat."
                );
                return;
              }
              showToast(result.message ?? ERROR_MESSAGES[result.reason] ?? "Gagal memproses absen pulang.");
            }}
          />

          <div className="grid grid-cols-1 xl:grid-cols-3 gap-5 sm:gap-6">
            <div className="xl:col-span-2 [&>*]:h-full">
              <AttendanceSummary now={now} weekDays={weekDays} stats={stats} />
            </div>

            <section className="bg-white p-4 sm:p-6 rounded-2xl sm:rounded-3xl shadow-sm border border-slate-100 grid grid-cols-3 gap-1 sm:gap-4 items-start content-center text-center h-full">
              <Donut percent={attendancePercent} label="ABSENSI" color="text-emerald-500" />
              <Donut percent={jurnal.harianPercent} label="JURNAL HARIAN" color="text-sky-400" />
              <Donut percent={jurnal.projectPercent} label="JURNAL PROYEK" color="text-purple-300" />
            </section>
          </div>

          <PenempatanCard penempatan={penempatan} />

          <AttendanceHistory history={history} limit={4} />
      </div>

      <AttendanceModal
        open={showAbsenModal}
        schedule={scheduleFromPenempatan(profile?.penempatan)}
        onClose={() => setShowAbsenModal(false)}
        onSave={handleSave}
      />
    </div>
  );
}

export default Dashboard;