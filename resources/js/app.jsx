import { createInertiaApp } from "@inertiajs/react";
import { createRoot } from "react-dom/client";
import { OutletContext } from "./utils/router";
import ProtectedRoute from "./component/ProtectedRoute";
import MentorRoute from "./component/MentorRoute";
import GuruGuard from "./component/GuruGuard";
import GuruLayout from "./component/layout/GuruLayout";
import Footer from "./component/layout/Footer";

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
    "mentor/MentorSiswa": "Daftar Siswa Bimbingan (Mentor)",
    "mentor/MentorJurnal": "Validasi Jurnal Siswa",
    "mentor/MentorNilai": "Input Penilaian Industri",
    "mentor/MentorLapor": "Laporan Kendala Siswa",
    "guru/GuruDashboard": "Dashboard Guru Pembimbing",
    "guru/GuruSiswa": "Siswa Bimbingan",
    "guru/GuruSiswaDetail": "Detail Monitoring Siswa",
    "guru/GuruLapor": "Laporan & Monitoring PKL",
    "guru/GuruProfil": "Profil Guru Pembimbing",
    "guru/GuruGantiPassword": "Ganti Kata Sandi",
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
            <OutletContext.Provider value={page}>
                <ProtectedRoute />
            </OutletContext.Provider>
        );
    }
    return null;
};

createInertiaApp({
    title: (title) => {
        if (title) return `${title} — SIPKL SMKN 2 Pekanbaru`;
        const path = window.location.pathname;
        const petaPath = {
            "/": "Beranda",
            "/login": "Masuk Akun",
            "/dashboard": "Dashboard Siswa",
            "/profile": "Profil Siswa",
            "/absensi": "Presensi Harian",
            "/jurnal": "Jurnal Kegiatan",
            "/nilai": "Penilaian & Sertifikat",
            "/info": "Informasi & Pedoman PKL",
            "/mentor": "Dashboard Mentor",
            "/mentor/jurnal": "Validasi Jurnal",
            "/mentor/nilai": "Penilaian Industri",
            "/mentor/lapor": "Laporan Kendala",
            "/guru/dashboard": "Dashboard Guru",
            "/guru/siswa": "Siswa Bimbingan",
            "/guru/laporan": "Laporan Monitoring",
            "/guru/profil": "Profil Guru",
        };
        const label = petaPath[path] || (path.startsWith("/guru/siswa/") ? "Detail Siswa" : "Sistem Informasi PKL");
        return `${label} — SIPKL SMKN 2 Pekanbaru`;
    },
    resolve: async (name) => {
        const pages = import.meta.glob([
            "./Pages/**/*.jsx",
            "./component/pages/**/*.jsx",
        ]);
        const loader =
            pages[`./Pages/${name}.jsx`] ??
            pages[`./component/pages/${name}.jsx`];
        const module = await loader();

        const layout = layoutUntuk(name);
        if (layout) module.default.layout = layout;
        return module;
    },
    setup({ el, App, props }) {
        createRoot(el).render(<App {...props} />);
    },
});
