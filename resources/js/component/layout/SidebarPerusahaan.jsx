import { Link, usePage } from "@inertiajs/react";
import {
  BarChart3,
  ClipboardList,
  FileText,
  LayoutDashboard,
  Users,
} from "lucide-react";

const menuItems = [
  { icon: LayoutDashboard, label: "Dashboard", path: "/perusahaan/dashboard" },
  { icon: Users, label: "Siswa", path: "/perusahaan/siswa" },
  { icon: FileText, label: "Jurnal", path: "/perusahaan/jurnal", count: 3 },
  { icon: BarChart3, label: "Nilai", path: "/perusahaan/nilai" },
  { icon: ClipboardList, label: "Lapor", path: "/perusahaan/lapor" },
];

function SidebarLink({ item, compact = false, mobile = false }) {
  const { url } = usePage();
  const Icon = item.icon;
  const isActive = url === item.path || url.startsWith(`${item.path}/`);

  return (
    <Link
      href={item.path}
      aria-label={item.label}
      aria-current={isActive ? "page" : undefined}
      title={compact ? item.label : undefined}
      className={`group relative flex rounded-lg transition-colors ${
        mobile
          ? "h-12 w-full flex-col items-center justify-center gap-1"
          : `h-10 items-center ${compact ? "w-11 justify-center" : "w-full gap-3 px-3"}`
      } ${
        mobile
          ? isActive
            ? "text-[#14452F]"
            : "text-[#8B9891]"
          : isActive
            ? "bg-[#215B41] text-white"
            : "text-[#9BB8AA] hover:bg-[#215B41]/70 hover:text-white"
      }`}
    >
      <Icon
        className={`${mobile ? "h-[18px] w-[18px]" : "h-[17px] w-[17px]"} shrink-0`}
        aria-hidden="true"
      />
      {!compact && (
        <span className={mobile ? "text-[10px] leading-none" : "flex-1 text-[13px]"}>
          {item.label}
        </span>
      )}
      {!compact && !mobile && item.count && (
        <span className="rounded bg-[#F2C94C] px-1.5 py-0.5 text-[10px] font-bold text-[#14452F]">
          {item.count}
        </span>
      )}
      {compact && (
        <span className="pointer-events-none absolute left-full z-50 ml-3 hidden whitespace-nowrap rounded-md bg-[#131C18] px-2.5 py-1.5 text-xs text-white shadow-lg group-hover:block group-focus-visible:block">
          {item.label}
        </span>
      )}
    </Link>
  );
}

function SidebarPerusahaan() {
  return (
    <>
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[236px] flex-col bg-[#14452F] px-[14px] py-6 lg:flex">
        <div className="mb-6 px-[10px]">
          <div className="flex items-center text-lg font-semibold text-white">
            SIPKL<span className="ml-1.5 h-1.5 w-1.5 rounded-full bg-[#F2C94C]" />
          </div>
          <p className="mt-1 text-[11px] text-[#9BB8AA]">Perusahaan</p>
        </div>

        <p className="mb-2 px-3 text-[10px] font-semibold tracking-[0.12em] text-[#6F9483]">
          MENU
        </p>
        <nav className="flex flex-col gap-[3px]" aria-label="Navigasi Perusahaan">
          {menuItems.map((item) => (
            <SidebarLink key={item.path} item={item} />
          ))}
        </nav>
      </aside>

      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[68px] flex-col items-center bg-[#14452F] py-5 md:flex lg:hidden">
        <Link
          href="/perusahaan/dashboard"
          aria-label="Dashboard Perusahaan"
          className="relative mb-5 flex h-11 w-11 items-center justify-center rounded-lg text-lg font-semibold text-white"
        >
          S<span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-[#F2C94C]" />
        </Link>
        <nav className="flex w-full flex-col items-center gap-1" aria-label="Navigasi Perusahaan">
          {menuItems.map((item) => (
            <SidebarLink key={item.path} item={item} compact />
          ))}
        </nav>
      </aside>

      <nav
        className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-[#DCE3DF] bg-white px-2 pb-[env(safe-area-inset-bottom)] pt-2 md:hidden"
        aria-label="Navigasi Perusahaan"
      >
        {menuItems.map((item) => (
          <SidebarLink key={item.path} item={item} mobile />
        ))}
      </nav>
    </>
  );
}

export default SidebarPerusahaan;
