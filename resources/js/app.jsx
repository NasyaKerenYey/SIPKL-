import { createInertiaApp } from "@inertiajs/react";
import { createRoot } from "react-dom/client";
import { OutletContext } from "./utils/router";
import ProtectedRoute from "./component/ProtectedRoute";
import MentorRoute from "./component/MentorRoute";
import Footer from "./component/layout/Footer";

// Penjaga halaman (dulu dipasang di App.jsx lama)
const penjaga = (name) => {
    if (name.startsWith("mentor/")) return MentorRoute;
    if (
        ["Dashboard", "ProfileSiswa", "Absensi", "Journal", "Info"].includes(
            name,
        )
    )
        return ProtectedRoute;
    return null;
};

createInertiaApp({
    resolve: async (name) => {
        const pages = import.meta.glob([
            "./Pages/**/*.jsx",
            "./component/pages/**/*.jsx",
        ]);
        const loader =
            pages[`./component/pages/${name}.jsx`] ??
            pages[`./Pages/${name}.jsx`];
        const module = await loader();

        const Guard = penjaga(name);
        if (Guard) {
            module.default.layout = (page) => (
                <OutletContext.Provider value={page}>
                    <Guard />
                </OutletContext.Provider>
            );
        }
        if (name === "LandingPage") {
            module.default.layout = (page) => (
                <>
                    {page}
                    <Footer />
                </>
            );
        }
        return module;
    },
    setup({ el, App, props }) {
        createRoot(el).render(
            <div className="w-full max-w-full overflow-x-clip min-h-screen bg-gray-50 relative">
                <App {...props} />
            </div>,
        );
    },
});
