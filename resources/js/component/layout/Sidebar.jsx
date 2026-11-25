import { Link, usePage, router } from '@inertiajs/react';
import { House, Calendar, FileText, BarChart3, Info, LogOut, X } from 'lucide-react';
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
      className={`relative group flex items-center md:justify-center w-full px-4 md:px-0 py-3 md:py-2.5 transition-colors outline-none rounded-xl md:rounded-none min-h-[44px] ${
        isActive
          ? 'text-emerald-700 md:text-emerald-600 bg-emerald-50 md:bg-transparent font-bold md:font-normal'
          : 'text-slate-600 hover:text-emerald-600 hover:bg-slate-50 md:hover:bg-transparent focus-visible:text-emerald-600'
      }`}
    >
      {isActive && (
        <span className="hidden md:block absolute left-0 w-1.5 h-8 bg-emerald-600 rounded-r-full" />
      )}

      <div className="relative shrink-0 flex items-center justify-center">
        <Icon className="w-5 h-5 sm:w-6 sm:h-6 md:w-7 md:h-7" />
        {badge > 0 && (
          <span className="absolute -top-1.5 -right-2 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-600 text-white text-[10px] font-bold flex items-center justify-center">
            {badge > 99 ? '99+' : badge}
          </span>
        )}
      </div>

      {/* Label di mobile drawer */}
      <span className="md:hidden ml-3.5 text-xs sm:text-sm font-semibold truncate">
        {label}
      </span>

      <span
        role="tooltip"
        className="absolute left-full ml-3 top-1/2 -translate-y-1/2 hidden md:group-hover:flex md:group-focus-visible:flex items-center px-3 py-1.5 bg-emerald-900 text-white text-xs font-semibold rounded-lg whitespace-nowrap shadow-md pointer-events-none z-50"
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
      {/* Backdrop mobile */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/60 md:hidden transition-opacity"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        aria-label="Sidebar Navigasi"
        className={`fixed inset-y-0 left-0 z-50 w-64 md:w-24 bg-white py-5 md:py-6 flex flex-col justify-between
          rounded-r-2xl shadow-2xl md:shadow-[4px_0_20px_rgba(0,0,0,0.08)] transition-transform duration-300 ease-in-out
          ${isOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}`}
      >
        <div className="flex flex-col items-center w-full">
          <div className="w-full flex items-center justify-between px-4 md:justify-center md:px-0 mb-6 md:mb-8">
            <div className="flex items-center gap-3">
              <div className="w-9 h-12 md:w-10 md:h-14 flex items-center justify-center shrink-0">
                <img src={Logo} alt="Logo SMKN 2 Pekanbaru" className="w-full h-full object-contain" />
              </div>
              <div className="md:hidden">
                <h2 className="text-sm font-bold text-slate-900 leading-tight">SIPKL</h2>
                <p className="text-[10px] text-slate-500 font-medium">SMKN 2 Pekanbaru</p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup menu"
              className="md:hidden p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 min-h-[44px] min-w-[44px] flex items-center justify-center cursor-pointer transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <nav className="flex flex-col items-stretch md:items-center gap-1.5 md:gap-4 w-full px-3 md:px-0">
            {items.map((item) => (
              <NavItem key={item.path || item.label} {...item} onClick={onClose} />
            ))}
          </nav>
        </div>

        <div className="flex flex-col items-stretch md:items-center w-full gap-2 px-3 md:px-0 pt-4 border-t border-slate-100 md:border-none">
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
                  className="relative group flex items-center md:justify-center w-full px-4 md:px-0 py-3 md:py-2 text-slate-600 hover:text-rose-600 hover:bg-rose-50 md:hover:bg-transparent outline-none transition-colors rounded-xl md:rounded-none min-h-[44px] cursor-pointer"
                >
                  <Icon className="w-5 h-5 sm:w-6 sm:h-6 md:w-7 md:h-7 shrink-0" />
                  <span className="md:hidden ml-3.5 text-xs sm:text-sm font-semibold truncate">
                    {label}
                  </span>
                  <span
                    role="tooltip"
                    className="absolute left-full ml-3 top-1/2 -translate-y-1/2 hidden md:group-hover:flex md:group-focus-visible:flex items-center px-3 py-1.5 bg-rose-700 text-white text-xs font-semibold rounded-lg whitespace-nowrap shadow-md pointer-events-none z-50"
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
              className="relative group flex items-center md:justify-center w-full px-4 md:px-0 py-3 md:py-2 text-slate-600 hover:text-rose-600 hover:bg-rose-50 md:hover:bg-transparent outline-none transition-colors rounded-xl md:rounded-none min-h-[44px] cursor-pointer"
            >
              <LogOut className="w-5 h-5 sm:w-6 sm:h-6 md:w-7 md:h-7 shrink-0" />
              <span className="md:hidden ml-3.5 text-xs sm:text-sm font-semibold text-rose-600">
                Keluar
              </span>
              <span
                role="tooltip"
                className="absolute left-full ml-3 top-1/2 -translate-y-1/2 hidden md:group-hover:flex md:group-focus-visible:flex items-center px-3 py-1.5 bg-rose-700 text-white text-xs font-semibold rounded-lg whitespace-nowrap shadow-md pointer-events-none z-50"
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
