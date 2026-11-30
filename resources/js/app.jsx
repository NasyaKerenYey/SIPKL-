import { createInertiaApp, Head } from "@inertiajs/react";
import { createRoot } from "react-dom/client";
import { OutletContext } from "./utils/router";
import ProtectedRoute from "./component/ProtectedRoute";
import MentorRoute from "./component/MentorRoute";
import GuruGuard from "./component/GuruGuard";
import GuruLayout from "./component/layout/GuruLayout";
import AdminGuard from "./component/AdminGuard";
import AdminLayout from "./component/layout/AdminLayout";
import StudentLayout from "./component/layout/StudentLayout";
import Footer from "./component/layout/Footer";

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
    "admin/AdminDashboard": "Dashboard Admin",
    "admin/AdminAkun": "Manajemen Akun Pengguna",
    "admin/AdminPerusahaan": "Manajemen Perusahaan DUDI",
    "admin/AdminPenempatan": "Penempatan & Mutasi PKL",
    "admin/AdminMonitoring": "Monitoring Global & Penilaian",
    "admin/AdminProfil": "Profil Admin",
};

// Penjaga + layout tiap halaman
const layoutUntuk = (name) => {
    if (name === "LandingPage") {
        return (page) => (
            <>
                {page}
                <Footer />
            </>
        );
    }
    if (name === "guru/GuruGantiPassword") {
        return (page) => <GuruGuard allowTemp>{page}</GuruGuard>;
    }
    if (name.startsWith("admin/")) {
        return (page) => (
            <AdminGuard>
                <OutletContext.Provider value={page}>
                    <AdminLayout />
                </OutletContext.Provider>
            </AdminGuard>
        );
    }
    if (name.startsWith("guru/")) {
        return (page) => (
            <GuruGuard>
                <OutletContext.Provider value={page}>
                    <GuruLayout />
                </OutletContext.Provider>
            </GuruGuard>
        );
    }
    if (name.startsWith("mentor/")) {
        return (page) => (
            <OutletContext.Provider value={page}>
                <MentorRoute />
            </OutletContext.Provider>
        );
    }
    if (HALAMAN_SISWA.includes(name)) {
        return (page) => (
            <OutletContext.Provider value={<StudentLayout>{page}</StudentLayout>}>
                <ProtectedRoute />
            </OutletContext.Provider>
        );
    }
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

        // Judul tab dipasang di sini supaya selalu cocok dengan halaman yang tampil
        const judul = JUDUL_HALAMAN[name];
        const penjaga = layoutUntuk(name);
        const bawaan = module.default.layout;
        module.default.layout = (page) => (
            <>
                {judul && <Head title={judul} />}
                {penjaga
                    ? penjaga(page)
                    : typeof bawaan === "function"
                      ? bawaan(page)
                      : page}
            </>
        );
        return module;
    },
    setup({ el, App, props }) {
        createRoot(el).render(<App {...props} />);
    },
});