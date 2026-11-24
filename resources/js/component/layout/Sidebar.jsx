import { Link, usePage, router } from '@inertiajs/react';
import { House, Calendar, FileText, BarChart3, Info, LogOut } from 'lucide-react';
import { clearSession } from '../../utils/auth';
import { api } from '../../utils/api';
import Logo from '../../assets/logo smkn2 hd.png';

const defaultMenuItems = [
  { icon: House, label: 'Home', path: '/dashboard' },
  { icon: Calendar, label: 'Absensi', path: '/absensi' },
  { icon: FileText, label: 'Jurnal', path: '/jurnal' },
  { icon: BarChart3, label: 'Nilai', path: '/nilai' },
  { icon: Info, label: 'Info', path: '/info' },
];

function NavItem({ icon: Icon, label, path, end = false, badge = 0, onClick }) {
  const { url } = usePage();
  const pathname = url.split('?')[0];
  const isActive = end
    ? pathname === path
    : pathname === path || (path !== '/' && pathname.startsWith(path + '/'));

  return (
    <Link
      href={path}
      onClick={onClick}
      aria-label={label}
      className={`relative group flex items-center justify-center w-full py-2 transition-colors outline-none space-y-6 ${
        isActive ? 'text-emerald-600' : 'text-slate-600 hover:text-emerald-600 focus-visible:text-emerald-600'
      }`}
    >
      {isActive && (
        <span className="absolute left-0 w-1.5 h-8 bg-emerald-600 rounded-r-full" />
      )}

      <div className="relative">
        <Icon className="w-6 h-6 sm:w-7 sm:h-7" />
        {badge > 0 && (
          <span className="absolute -top-1.5 -right-2 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-600 text-white text-[10px] font-bold flex items-center justify-center">
            {badge > 99 ? '99+' : badge}
          </span>
        )}
      </div>

      <span
        role="tooltip"
        className="absolute left-full ml-3 top-1/2.5 -translate-y-1/2 hidden lg:group-hover:flex lg:group-focus-visible:flex items-center px-3 py-1.5 bg-emerald-900 text-white text-xs font-semibold rounded-lg whitespace-nowrap shadow-md pointer-events-none"
      >
        {label}
      </span>
    </Link>
  );
}

function Sidebar({ isOpen = false, onClose = () => {}, menu, bottom }) {
  const items = menu ?? defaultMenuItems;

  const keluar = async () => {
    onClose();
    await api('/api/v1/logout', { method: 'POST' });
    clearSession();
    router.visit('/login', { replace: true });
  };

  return (
    <aside
      className={`fixed inset-y-0 left-0 z-40 w-24 bg-white py-6 flex flex-col justify-between
        rounded-r-2xl shadow-[4px_0_20px_rgba(0,0,0,0.08)] transition-transform duration-300
        ${isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}
    >
      <div className="flex flex-col items-center w-full space-y-8">
        <div className="w-10 h-14 flex items-center justify-center">
          <img src={Logo} alt="Logo SMKN 2 Pekanbaru" className="w-full h-full object-contain" />
        </div>

        <nav className="flex flex-col items-center gap-4 w-full">
          {items.map((item) => (
            <NavItem key={item.path || item.label} {...item} onClick={onClose} />
          ))}
        </nav>
      </div>

      <div className="flex flex-col items-center w-full gap-2">
        {bottom && bottom.length > 0 ? (
          bottom.map(({ icon: Icon, label, onClick, path }) =>
            path ? (
              <NavItem key={path} icon={Icon} label={label} path={path} onClick={onClose} />
            ) : (
              <button
                key={label}
                type="button"
                onClick={() => {
                  onClose();
                  onClick?.();
                }}
                aria-label={label}
                className="relative group flex items-center justify-center w-full py-2 text-slate-600 hover:text-rose-600 focus-visible:text-rose-600 outline-none transition-colors cursor-pointer"
              >
                <Icon className="w-6 h-6 sm:w-7 sm:h-7" />
                <span
                  role="tooltip"
                  className="absolute left-full ml-3 top-1/2 -translate-y-1/2 hidden lg:group-hover:flex lg:group-focus-visible:flex items-center px-3 py-1.5 bg-rose-700 text-white text-xs font-semibold rounded-lg whitespace-nowrap shadow-md pointer-events-none"
                >
                  {label}
                </span>
              </button>
            )
          )
        ) : (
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
        )}
      </div>
    </aside>
  );
}

export default Sidebar;
