import { Link, usePage, router } from '@inertiajs/react';
import { House, Calendar, FileText, BarChart3, Info, LogOut, X } from 'lucide-react';
import { clearSession } from '../../utils/auth';
import { api } from '../../utils/api';
import Logo from '../../assets/logo smkn2 hd.png';

const defaultMenuItems = [
  { icon: House, label: 'Dashboard', path: '/dashboard' },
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
      className={`relative group flex items-center lg:justify-center w-full px-3.5 lg:px-0 py-2.5 transition-colors outline-none rounded-xl lg:rounded-none min-h-[44px] ${
        isActive
          ? 'text-emerald-700 bg-emerald-50 lg:bg-transparent font-bold'
          : 'text-slate-600 hover:text-emerald-700 hover:bg-slate-50 lg:hover:bg-transparent focus-visible:text-emerald-700'
      }`}
    >
      {isActive && (
        <span className="hidden lg:block absolute left-0 w-1.5 h-8 bg-emerald-600 rounded-r-full" />
      )}

      <div className="relative shrink-0 flex items-center justify-center">
        <Icon className="w-5 h-5 sm:w-6 sm:h-6 shrink-0" />
        {badge > 0 && (
          <span className="absolute -top-1.5 -right-2 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-600 text-white text-[10px] font-bold flex items-center justify-center">
            {badge > 99 ? '99+' : badge}
          </span>
        )}
      </div>

      <span className="lg:hidden ml-3 text-xs font-semibold truncate">
        {label}
      </span>

      <span
        role="tooltip"
        className="absolute left-full ml-3 top-1/2 -translate-y-1/2 hidden lg:group-hover:flex lg:group-focus-visible:flex items-center px-3 py-1.5 bg-emerald-900 text-white text-xs font-semibold rounded-lg whitespace-nowrap shadow-md pointer-events-none z-50"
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
    <>
      {isOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/40 lg:hidden transition-opacity"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        aria-label="Sidebar Navigasi"
        className={`fixed inset-y-0 left-0 z-40 w-64 lg:w-24 bg-white py-6 flex flex-col justify-between
          lg:rounded-r-2xl shadow-[4px_0_20px_rgba(0,0,0,0.08)] transition-transform duration-300 ease-in-out print:hidden
          ${isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}
      >
        <div className="flex flex-col items-stretch lg:items-center w-full">
          <div className="w-full flex items-center justify-between px-5 pb-6 lg:justify-center lg:px-0">
            <div className="flex items-center gap-3">
              <div className="w-10 h-12 flex items-center justify-center shrink-0">
                <img src={Logo} alt="Logo SMKN 2 Pekanbaru" className="w-full h-full object-contain" />
              </div>
              <div className="lg:hidden">
                <h2 className="text-sm font-bold text-slate-900 leading-tight">SIPKL</h2>
                <p className="text-[11px] text-emerald-700 font-medium">SMKN 2 Pekanbaru</p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup menu"
              className="lg:hidden p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <nav className="mt-2 flex flex-col items-stretch lg:items-center gap-2 lg:gap-5 w-full px-3 lg:px-0">
            {items.map((item) => (
              <NavItem key={item.path || item.label} {...item} onClick={onClose} />
            ))}
          </nav>
        </div>

        <div className="flex flex-col items-stretch lg:items-center w-full gap-2 px-3 lg:px-0 pt-4 border-t border-slate-100 lg:border-none">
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
                  className="relative group flex items-center lg:justify-center w-full px-3.5 lg:px-0 py-2.5 text-rose-600 lg:text-slate-600 hover:text-rose-600 hover:bg-rose-50 lg:hover:bg-transparent outline-none transition-colors rounded-xl lg:rounded-none min-h-[44px] text-xs font-semibold cursor-pointer"
                >
                  <Icon className="w-5 h-5 sm:w-6 sm:h-6 shrink-0" />
                  <span className="lg:hidden ml-3 truncate">{label}</span>
                  <span
                    role="tooltip"
                    className="absolute left-full ml-3 top-1/2 -translate-y-1/2 hidden lg:group-hover:flex lg:group-focus-visible:flex items-center px-3 py-1.5 bg-rose-700 text-white text-xs font-semibold rounded-lg whitespace-nowrap shadow-md pointer-events-none z-50"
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
              className="relative group flex items-center lg:justify-center w-full px-3.5 lg:px-0 py-2.5 text-rose-600 lg:text-slate-600 hover:text-rose-600 hover:bg-rose-50 lg:hover:bg-transparent outline-none transition-colors rounded-xl lg:rounded-none min-h-[44px] text-xs font-semibold cursor-pointer"
            >
              <LogOut className="w-5 h-5 sm:w-6 sm:h-6 shrink-0" />
              <span className="lg:hidden ml-3">Keluar</span>
              <span
                role="tooltip"
                className="absolute left-full ml-3 top-1/2 -translate-y-1/2 hidden lg:group-hover:flex lg:group-focus-visible:flex items-center px-3 py-1.5 bg-rose-700 text-white text-xs font-semibold rounded-lg whitespace-nowrap shadow-md pointer-events-none z-50"
              >
                Keluar
              </span>
            </button>
          )}
        </div>
      </aside>
    </>
  );
}

export default Sidebar;
