import { createInertiaApp, Head, usePage } from "@inertiajs/react";
import { createRoot } from "react-dom/client";
import { OutletContext } from "./utils/router";
import ProtectedRoute from "./component/ProtectedRoute";
import MentorRoute from "./component/MentorRoute";
import GuruGuard from "./component/GuruGuard";
import GuruLayout from "./component/layout/GuruLayout";
import AdminGuard from "./component/AdminGuard";
import AdminLayout from "./component/layout/AdminLayout";
import StudentLayout from "./component/layout/StudentLayout";

const NAMA_APP = "SIPKL SMKN 2 Pekanbaru";

const HALAMAN_SISWA = [
    "Dashboard",
    "ProfileSiswa",
    "Absensi",
    "Journal",
    "Nilai",
    "Info",
];

const JUDUL_HALAMAN = {
    LandingPage: "Beranda",
    Login: "Masuk Akun",
    Dashboard: "Dashboard Siswa",
    ProfileSiswa: "Profil Siswa",
    Absensi: "Presensi Harian",
    Journal: "Jurnal Kegiatan",
    Nilai: "Penilaian & Sertifikat",
    Info: "Informasi & Pedoman PKL",
    "mentor/MentorDashboard": "Dashboard Mentor",
    "mentor/MentorSiswa": "Daftar Siswa Bimbingan (Mentor)",
    "mentor/MentorProfil": "Profil Mentor",
    "mentor/MentorAbsensi": "Bukti & Verifikasi Absensi",
    "mentor/MentorJurnal": "Validasi Jurnal Siswa",
    "mentor/MentorNilai": "Input Penilaian Industri",
    "mentor/MentorLapor": "Laporan Kendala Siswa",
    "guru/GuruDashboard": "Dashboard Guru Pembimbing",
    "guru/GuruSiswa": "Siswa Bimbingan",
    "guru/GuruSiswaDetail": "Detail Monitoring Siswa",
    "guru/GuruNilai": "Penilaian Siswa (4 TP)",
    "guru/GuruLapor": "Laporan & Monitoring PKL",
    "guru/GuruProfil": "Profil Guru Pembimbing",
        "guru/GuruGantiPassword": "Ganti Kata Sandi",
    "admin/AdminLogin": "Login Administrator",
    "admin/AdminDashboard": "Dashboard Admin",
    "admin/AdminAkun": "Manajemen Akun Pengguna",
    "admin/AdminPerusahaan": "Manajemen Perusahaan DUDI",
    "admin/AdminPenempatan": "Penempatan & Mutasi PKL",
    "admin/AdminMonitoring": "Monitoring Global & Penilaian",
    "admin/AdminPeriode": "Periode & Tahun Ajaran PKL",
    "admin/AdminProfil": "Profil Admin",
};

function PageTitleSync() {
    const { component } = usePage();
    const judul = JUDUL_HALAMAN[component];
    return judul ? <Head title={judul} /> : null;
}

const LANDING_LAYOUT = (page) => (
    <>
        <PageTitleSync />
        {page}
    </>
);

const GURU_TEMP_LAYOUT = (page) => (
    <>
        <PageTitleSync />
        <GuruGuard allowTemp>{page}</GuruGuard>
    </>
);

const ADMIN_LAYOUT = (page) => (
    <>
        <PageTitleSync />
        <AdminGuard>
            <OutletContext.Provider value={page}>
                <AdminLayout />
            </OutletContext.Provider>
        </AdminGuard>
    </>
);

const GURU_LAYOUT = (page) => (
    <>
        <PageTitleSync />
        <GuruGuard>
            <OutletContext.Provider value={page}>
                <GuruLayout />
            </OutletContext.Provider>
        </GuruGuard>
    </>
);

const MENTOR_LAYOUT = (page) => (
    <>
        <PageTitleSync />
        <OutletContext.Provider value={page}>
            <MentorRoute />
        </OutletContext.Provider>
    </>
);

const SISWA_LAYOUT = (page) => (
    <>
        <PageTitleSync />
        <OutletContext.Provider value={<StudentLayout>{page}</StudentLayout>}>
            <ProtectedRoute />
        </OutletContext.Provider>
    </>
);

const DEFAULT_LAYOUT = (page) => (
    <>
        <PageTitleSync />
        {page}
    </>
);

// Penjaga + layout tiap halaman (referensi tetap agar tidak remount saat pindah menu)
const layoutUntuk = (name) => {
    if (name === "LandingPage") return LANDING_LAYOUT;
    if (name === "guru/GuruGantiPassword") return GURU_TEMP_LAYOUT;
    if (name === "admin/AdminLogin") return DEFAULT_LAYOUT;
    if (name.startsWith("admin/")) return ADMIN_LAYOUT;
    if (name.startsWith("guru/")) return GURU_LAYOUT;
    if (name.startsWith("mentor/")) return MENTOR_LAYOUT;
    if (HALAMAN_SISWA.includes(name)) return SISWA_LAYOUT;
    return null;
};

createInertiaApp({
    title: (title) => (title ? `${title} — ${NAMA_APP}` : NAMA_APP),
    resolve: async (name) => {
        const pages = import.meta.glob([
            "./Pages/**/*.jsx",
            "./component/pages/**/*.jsx",
        ]);
        const loader =
            pages[`./Pages/${name}.jsx`] ??
            pages[`./component/pages/${name}.jsx`];
        if (!loader) {
            throw new Error(`Halaman Inertia tidak ditemukan: ${name}`);
        }
        const module = await loader();

        const penjaga = layoutUntuk(name);
        const bawaan = module.default.layout;
        if (penjaga) {
            module.default.layout = penjaga;
        } else if (typeof bawaan === "function") {
            module.default.layout = (page) => (
                <>
                    <PageTitleSync />
                    {bawaan(page)}
                </>
            );
        } else {
            module.default.layout = DEFAULT_LAYOUT;
        }
        return module;
    },
    setup({ el, App, props }) {
        createRoot(el).render(<App {...props} />);
    },
});