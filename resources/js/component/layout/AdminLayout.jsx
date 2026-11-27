import { useEffect, useMemo, useState } from "react";
import { Link, router, usePage } from "@inertiajs/react";
import {
  Building2,
  ClipboardCheck,
  GitBranch,
  House,
  LogOut,
  Menu,
  ShieldCheck,
  UserCircle,
  Users,
  X,
} from "lucide-react";
import { Outlet } from "../../utils/router";
import { getAdminSession, logoutAdmin } from "../../utils/adminAuth";
import { syncAdminFromApi } from "../../utils/adminData";
import Logo from "../../assets/logo smkn2 hd.png";

const MENU_ADMIN = [
  { icon: House, label: "Dashboard", path: "/admin/dashboard" },
  { icon: Users, label: "Akun Pengguna", path: "/admin/akun" },
  { icon: Building2, label: "Perusahaan (DUDI)", path: "/admin/perusahaan" },
  { icon: GitBranch, label: "Penempatan PKL", path: "/admin/penempatan" },
  { icon: ClipboardCheck, label: "Monitoring & Nilai", path: "/admin/monitoring" },
  { icon: UserCircle, label: "Profil Admin", path: "/admin/profil" },
];

export default function AdminLayout() {
  const { url } = usePage();
  const [admin] = useState(() => getAdminSession());
  const [buka, setBuka] = useState(false);

  const menu = useMemo(() => MENU_ADMIN, []);

  useEffect(() => {
    syncAdminFromApi();
  }, []);

  const keluar = async () => {
    setBuka(false);
    await logoutAdmin();
    router.visit("/login", { replace: true });
  };

  return (
    <div className="min-h-screen bg-slate-100 text-slate-800">
      {/* Sidebar Desktop (Rail Ikon + Tooltip) & Drawer Mobile */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col justify-between bg-white py-6 shadow-[4px_0_20px_rgba(0,0,0,0.08)] transition-transform duration-300 lg:w-24 lg:rounded-r-2xl ${
          buka ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        }`}
      >
        <div className="flex flex-col items-stretch lg:items-center">
          {/* Header Logo */}
          <div className="flex items-center justify-between px-5 pb-6 lg:justify-center lg:px-0">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-10 items-center justify-center">
                <img
                  src={Logo}
                  alt="Logo SMKN 2 Pekanbaru"
                  className="h-full w-full object-contain"
                />
              </div>
              <div className="lg:hidden">
                <p className="text-sm font-bold text-slate-900">SIPKL Admin</p>
                <p className="text-[11px] font-medium text-emerald-700">Pokja PKL Sekolah</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setBuka(false)}
              aria-label="Tutup menu"
              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 lg:hidden"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Menu Navigasi */}
          <nav className="mt-2 flex flex-col gap-2 px-3 lg:w-full lg:items-center lg:gap-5 lg:px-0">
            {menu.map(({ icon: Icon, label, path }) => {
              const aktif = url === path || (path !== "/admin/dashboard" && url.startsWith(path));
              return (
                <Link
                  key={path}
                  href={path}
                  onClick={() => setBuka(false)}
                  aria-label={label}
                  className={`group relative flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-xs font-semibold transition-colors lg:w-full lg:justify-center lg:rounded-none lg:px-0 lg:py-2.5 ${
                    aktif
                      ? "bg-emerald-50 text-emerald-700 lg:bg-transparent"
                      : "text-slate-600 hover:bg-slate-50 hover:text-emerald-700 lg:hover:bg-transparent"
                  }`}
                >
                  {aktif && (
                    <span className="hidden lg:block absolute left-0 h-8 w-1.5 rounded-r-full bg-emerald-600" />
                  )}
                  <Icon className="h-5 w-5 shrink-0 sm:h-6 sm:w-6" />
                  <span className="lg:hidden">{label}</span>
                  <span
                    role="tooltip"
                    className="pointer-events-none absolute left-full top-1/2 ml-3 hidden -translate-y-1/2 items-center whitespace-nowrap rounded-lg bg-emerald-900 px-3 py-1.5 text-xs font-semibold text-white shadow-md lg:group-hover:flex"
                  >
                    {label}
                  </span>
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Tombol Keluar */}
        <div className="border-t border-slate-100 px-3 pt-4 lg:border-none lg:px-0 lg:pt-0">
          <button
            type="button"
            onClick={keluar}
            aria-label="Keluar"
            className="group relative flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-xs font-semibold text-rose-600 transition-colors hover:bg-rose-50 lg:justify-center lg:rounded-none lg:px-0 lg:py-2.5 lg:text-slate-600 lg:hover:bg-transparent lg:hover:text-rose-600 cursor-pointer"
          >
            <LogOut className="h-5 w-5 shrink-0 sm:h-6 sm:w-6" />
            <span className="lg:hidden">Keluar</span>
            <span
              role="tooltip"
              className="pointer-events-none absolute left-full top-1/2 ml-3 hidden -translate-y-1/2 items-center whitespace-nowrap rounded-lg bg-rose-700 px-3 py-1.5 text-xs font-semibold text-white shadow-md lg:group-hover:flex"
            >
              Keluar
            </span>
          </button>
        </div>
      </aside>

      {/* Topbar Mobile */}
      <header className="fixed inset-x-0 top-0 z-30 flex items-center justify-between border-b border-slate-200/80 bg-white px-4 py-3 shadow-xs lg:hidden">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setBuka(true)}
            aria-label="Buka menu"
            className="rounded-xl bg-slate-100 p-2 text-slate-700 hover:bg-slate-200"
          >
            <Menu className="h-5 w-5" />
          </button>
          <div>
            <p className="text-xs font-bold text-slate-900">Panel Admin PKL</p>
            <p className="text-[11px] text-slate-500">{admin?.name || "Pokja PKL"}</p>
          </div>
        </div>
        <Link href="/admin/profil" className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 hover:bg-emerald-100">
          <ShieldCheck className="h-3.5 w-3.5" /> Admin
        </Link>
      </header>

      {/* Overlay Solid Mobile (Tanpa backdrop-blur) */}
      {buka && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/40 lg:hidden"
          onClick={() => setBuka(false)}
        />
      )}

      {/* Konten Utama */}
      <main className="px-4 pb-12 pt-20 lg:pb-12 lg:pl-32 lg:pr-8 lg:pt-8">
        <div className="mx-auto max-w-6xl">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
