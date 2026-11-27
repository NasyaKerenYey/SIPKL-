import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { Link, Outlet, useNavigate } from "../../utils/router";
import { Flag, House, LogOut, Menu, User, Users, X } from "lucide-react";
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

function GuruAvatar({
    guru,
    size = "w-7 h-7 border-[1.5px] md:w-9 md:h-9 md:border-2 lg:w-8 lg:h-8 lg:border-[1.5px]",
}) {
    return (
        <div
            className={`${size} rounded-full overflow-hidden border-emerald-600 bg-emerald-50 flex items-center justify-center shrink-0`}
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
            className="w-fit flex items-center gap-2 md:gap-2.5 lg:gap-2 bg-white hover:bg-slate-50 rounded-xl border border-slate-200 px-2 py-1 md:px-2.5 md:py-1.5 lg:px-2.5 lg:py-1.5 shadow-sm transition-colors min-w-0 max-w-[170px] md:max-w-[260px] lg:max-w-[210px]"
        >
            <div className="min-w-0 flex-1 text-left">
                <p className="text-[11px] md:text-sm lg:text-xs font-semibold text-slate-800 leading-tight truncate">
                    {guru?.nama}
                </p>
                <p className="text-[10px] md:text-[11px] font-medium leading-tight text-slate-500 mt-0.5 truncate">
                    Guru Pembimbing
                </p>
            </div>
            <GuruAvatar guru={guru} />
        </Link>
    );
}

function GuruHeader({ title, subtitle, hideProfile }) {
    const shell = useContext(ShellContext);
    const terbuka = !!shell?.buka;

    return (
        <header className="sticky top-0 z-20 bg-slate-100 py-2.5 -mx-2 px-2 sm:-mx-3 sm:px-3 space-y-3 sm:space-y-0 sm:flex sm:items-center sm:justify-between sm:gap-4">
            <div className="flex items-center justify-between sm:justify-start gap-3 min-w-0 flex-1">
                <div className="flex items-center gap-3 min-w-0">
                    <button
                        type="button"
                        onClick={shell?.toggle}
                        aria-label="Buka menu"
                        className="p-2 text-slate-700 hover:text-emerald-700 lg:hidden rounded-xl bg-white shadow-sm border border-slate-200 cursor-pointer transition-all active:scale-95 shrink-0"
                    >
                        {terbuka ? (
                            <X className="w-6 h-6" />
                        ) : (
                            <Menu className="w-6 h-6" />
                        )}
                    </button>
                    <div className="hidden sm:block min-w-0">
                        <h1 className="text-xl sm:text-2xl font-bold text-slate-900">
                            {title}
                        </h1>
                        {subtitle && (
                            <p className="text-xs text-slate-500 mt-1 line-clamp-2">
                                {subtitle}
                            </p>
                        )}
                    </div>
                </div>

                {!hideProfile && shell?.akun && (
                    <div className="lg:hidden shrink-0">
                        <GuruAvatar guru={shell.akun} />
                    </div>
                )}
            </div>

            {!hideProfile && shell?.akun && (
                <div className="hidden lg:block shrink-0">
                    <GuruProfileCard guru={shell.akun} />
                </div>
            )}

            <div className="sm:hidden min-w-0">
                <h1 className="text-lg font-bold text-slate-900">
                    {title}
                </h1>
                {subtitle && (
                    <p className="text-xs text-slate-500 mt-0.5 line-clamp-2">
                        {subtitle}
                    </p>
                )}
            </div>
        </header>
    );
}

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
        () => ({ akun, buka, toggle: () => setBuka((v) => !v) }),
        // eslint-disable-next-line react-hooks/exhaustive-deps
        [akunId, akun?.nama, akun?.foto, buka],
    );

    return (
        <ShellContext.Provider value={shell}>
            <div className="min-h-screen w-full bg-slate-100 font-poppins text-slate-800">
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

                <div className="lg:pl-32 lg:pr-8">
                    <main className="w-full max-w-6xl mx-auto p-4 sm:py-6 lg:px-0 lg:py-8 space-y-5 sm:space-y-6 pb-16">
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
