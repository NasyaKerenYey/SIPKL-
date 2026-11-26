import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { Link, Outlet, useNavigate } from "../../utils/router";
import { Flag, House, LogOut, Menu, User, Users } from "lucide-react";
import { getGuruSession, logoutGuru } from "../../utils/guruAuth";
import { ringkasanGuru } from "../../utils/guruData";
import GuruSidebar from "./GuruSidebar";

const ShellContext = createContext(null);

const inisial = (nama) =>
    String(nama || "")
        .split(" ")
        .filter((k) => k && !/\.$|^(Ibu|Bpk)$/.test(k))
        .slice(0, 2)
        .map((k) => k[0])
        .join("")
        .toUpperCase();

function GuruAvatar({ guru, size = "w-7 h-7 md:w-9 md:h-9" }) {
    return (
        <div
            className={`${size} rounded-full overflow-hidden border-[1.5px] md:border-2 border-emerald-600 bg-emerald-50 flex items-center justify-center shrink-0`}
        >
            {guru?.foto ? (
                <img
                    src={guru.foto}
                    alt={guru.nama}
                    className="w-full h-full object-cover"
                />
            ) : (
                <span className="text-[10px] md:text-xs font-bold text-emerald-700">
                    {inisial(guru?.nama)}
                </span>
            )}
        </div>
    );
}

function GuruProfileCard({ guru }) {
    return (
        <Link
            to="/guru/profil"
            className="w-fit flex items-center gap-2 md:gap-2.5 bg-white hover:bg-slate-50 rounded-xl border border-slate-200 px-2 py-1 md:px-2.5 md:py-1.5 shadow-sm transition-colors min-w-0 max-w-[170px] md:max-w-[260px] shrink-0"
        >
            <div className="min-w-0 flex-1 text-left">
                <p className="text-xs md:text-sm font-semibold text-slate-800 leading-tight truncate">
                    {guru?.nama}
                </p>
                <p className="text-xs font-semibold leading-tight text-slate-500 truncate">
                    Guru Pembimbing
                </p>
            </div>
            <GuruAvatar guru={guru} />
        </Link>
    );
}

function GuruHeader({ title, subtitle, hideProfile }) {
    const shell = useContext(ShellContext);

    const judul = title ? (
        <div className="min-w-0">
            <h1 className="text-2xl md:text-3xl font-bold text-slate-900 leading-tight">
                {title}
            </h1>
            {subtitle && (
                <p className="mt-1 text-xs md:text-sm font-semibold text-slate-500 line-clamp-2">
                    {subtitle}
                </p>
            )}
        </div>
    ) : null;

    return (
        <header className="space-y-3 md:space-y-0">
            <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3 min-w-0 flex-1">
                    <button
                        type="button"
                        onClick={shell?.toggle}
                        aria-label="Buka menu"
                        className="p-2 text-slate-700 hover:text-emerald-700 lg:hidden rounded-xl bg-white shadow-sm border border-slate-200 cursor-pointer transition-all active:scale-95 shrink-0"
                    >
                        <Menu className="w-5 h-5" />
                    </button>
                    <div className="hidden md:block min-w-0 flex-1">
                        {judul}
                    </div>
                </div>
                {!hideProfile && <GuruProfileCard guru={shell?.akun} />}
            </div>
            <div className="md:hidden">{judul}</div>
        </header>
    );
}

// Dipakai di dalam halaman: hanya header + isi (kerangka sudah dibuat GuruShell).
function GuruHalaman({ title, subtitle, toastEl, hideProfile, children }) {
    return (
        <>
            <GuruHeader
                title={title}
                subtitle={subtitle}
                hideProfile={hideProfile}
            />
            {children}
            {toastEl}
        </>
    );
}

// Kerangka: sidebar + area konten.
function GuruShell({ title, subtitle, toastEl, hideProfile, children }) {
    const nav = useNavigate();
    const akun = getGuruSession();
    const akunId = akun?.id;
    const [baru, setBaru] = useState(0);
    const [buka, setBuka] = useState(false);

    useEffect(() => {
        if (!akunId) return undefined;
        const hitung = () => setBaru(ringkasanGuru(akunId).laporanBaru);
        hitung();
        window.addEventListener("guru-data-changed", hitung);
        return () => window.removeEventListener("guru-data-changed", hitung);
    }, [akunId]);

    const keluar = () => {
        logoutGuru();
        nav("/login", { replace: true });
    };

    const menu = useMemo(
        () => [
            { icon: House, label: "Dashboard", path: "/guru/dashboard" },
            { icon: Users, label: "Siswa", path: "/guru/siswa" },
            {
                icon: Flag,
                label: "Laporan",
                path: "/guru/laporan",
                badge: baru,
            },
            { icon: User, label: "Profil", path: "/guru/profil" },
        ],
        [baru],
    );
    const bawah = [{ icon: LogOut, label: "Keluar", onClick: keluar }];

    const shell = useMemo(
        () => ({ akun, toggle: () => setBuka((v) => !v) }),
        // eslint-disable-next-line react-hooks/exhaustive-deps
        [akunId, akun?.nama, akun?.foto],
    );

    return (
        <ShellContext.Provider value={shell}>
            <div className="min-h-screen bg-slate-100 font-poppins text-slate-800">
                {buka && (
                    <div
                        className="fixed inset-0 bg-slate-900/40 z-30 lg:hidden backdrop-blur-sm"
                        onClick={() => setBuka(false)}
                    />
                )}

                <GuruSidebar
                    isOpen={buka}
                    onClose={() => setBuka(false)}
                    menu={menu}
                    bottom={bawah}
                />

                <div className="lg:pl-24">
                    <main className="w-full max-w-5xl mx-auto p-4 sm:p-6 lg:p-8 space-y-5 sm:space-y-6 pb-16">
                        {children === undefined ? (
                            <Outlet />
                        ) : (
                            <GuruHalaman
                                title={title}
                                subtitle={subtitle}
                                toastEl={toastEl}
                                hideProfile={hideProfile}
                            >
                                {children}
                            </GuruHalaman>
                        )}
                    </main>
                </div>
            </div>
        </ShellContext.Provider>
    );
}

export default function GuruLayout({
    title,
    subtitle,
    toastEl,
    hideProfile = false,
    children,
}) {
    const sudahAdaKerangka = useContext(ShellContext);

    if (sudahAdaKerangka) {
        return (
            <GuruHalaman
                title={title}
                subtitle={subtitle}
                toastEl={toastEl}
                hideProfile={hideProfile}
            >
                {children}
            </GuruHalaman>
        );
    }

    return (
        <GuruShell
            title={title}
            subtitle={subtitle}
            toastEl={toastEl}
            hideProfile={hideProfile}
        >
            {children}
        </GuruShell>
    );
}
