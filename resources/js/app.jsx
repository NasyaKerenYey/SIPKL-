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
    "Info",
];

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
    resolve: async (name) => {
        const pages = import.meta.glob([
            "./Pages/**/*.jsx",
            "./component/pages/**/*.jsx",
        ]);
        // Prioritaskan halaman terbaru di ./Pages/ terlebih dahulu, lalu fallback ke ./component/pages/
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