import { Link, usePage, router } from '@inertiajs/react';
import { House, Calendar, FileText, BarChart3, Info, Settings, LogOut } from 'lucide-react';
import { clearSession } from '../../utils/auth';
import Logo from '../../assets/logo smkn2 hd.png';

const menuItems = [
  { icon: House, label: 'Home', path: '/dashboard' },
  { icon: Calendar, label: 'Absensi', path: '/absensi' },
  { icon: FileText, label: 'Jurnal', path: '/jurnal' },
  { icon: BarChart3, label: 'Nilai', path: '/nilai' },
  { icon: Info, label: 'Info', path: '/info' },
];

function NavItem({ icon: Icon, label, path, onClick }) {
  const { url } = usePage();
  const isActive = url === path || (path !== '/' && url.startsWith(path));

  return (
    <Link
      href={path}
      onClick={onClick}
      aria-label={label}
      className={`relative group flex items-center justify-center w-full py-2 transition-colors outline-none space-y-6 ${
        isActive ? 'text-emerald-600' : 'text-slate-600 hover:text-emerald-600 focus-visible:text-emerald-600'
      }`}
    >
      {/* Indikator menu aktif */}
      {isActive && (
        <span className="absolute left-0 w-1.5 h-8 bg-emerald-600 rounded-r-full" />
      )}

      <Icon className="w-6 h-6 sm:w-7 sm:h-7 " />

      {/* Tooltip: hanya di desktop (lg) supaya tidak nyangkut di layar sentuh */}
      <span
        role="tooltip"
        className="absolute left-full ml-3 top-1/2.5 -translate-y-1/2 hidden lg:group-hover:flex lg:group-focus-visible:flex items-center px-3 py-1.5 bg-emerald-900 text-white text-xs font-semibold rounded-lg whitespace-nowrap shadow-md pointer-events-none"
      >
        {label}
      </span>
    </Link>
  );
}

function Sidebar({ isOpen = false, onClose = () => {} }) {
  const keluar = () => {
    onClose();
    clearSession();
    router.visit('/login', { replace: true });
  };

  return (
    <aside
      className={`fixed inset-y-0 left-0 z-40 w-24 bg-white py-6 flex flex-col justify-between
        rounded-r-2xl shadow-[4px_0_20px_rgba(0,0,0,0.08)] transition-transform duration-300
        ${isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}
    >
      {/* Atas: logo & menu */}
      <div className="flex flex-col items-center w-full space-y-8">
        <div className="w-10 h-14 flex items-center justify-center">
          <img src={Logo} alt="Logo SMKN 2 Pekanbaru" className="w-full h-full object-contain" />
        </div>

        <nav className="flex flex-col items-center gap-4 w-full">
          {menuItems.map((item) => (
            <NavItem key={item.label} {...item} onClick={onClose} />
          ))}
        </nav>
      </div>

           {/* Bawah: settings & keluar */}
      <div className="flex flex-col items-center w-full gap-2">
        <NavItem icon={Settings} label="Settings" path="/settings" onClick={onClose} />
        <button
          type="button"
          onClick={keluar}
          aria-label="Keluar"
          className="relative group flex items-center justify-center w-full py-2 text-slate-600 hover:text-rose-600 focus-visible:text-rose-600 outline-none transition-colors cursor-pointer"
        >
          <LogOut className="w-6 h-6 sm:w-7 sm:h-7" />
          <span
            role="tooltip"
            className="absolute left-full ml-3 top-1/2 -translate-y-1/2 hidden lg:group-hover:flex lg:group-focus-visible:flex items-center px-3 py-1.5 bg-rose-700 text-white text-xs font-semibold rounded-lg whitespace-nowrap shadow-md pointer-events-none"
          >
            Keluar
          </span>
        </button>
      </div>
    </aside>
  );
}

export default Sidebar;