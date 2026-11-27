import { NavLink } from "../../utils/router";
import Logo from "../../assets/logo smkn2 hd.png";

const linkBase =
  "relative group flex items-center justify-start gap-3 px-5 py-2.5 lg:justify-center lg:gap-0 lg:px-0 lg:py-2 w-full transition-colors outline-none";

const linkTone = (aktif) =>
  aktif
    ? "text-emerald-700 bg-emerald-50 lg:bg-transparent lg:text-emerald-600"
    : "text-slate-600 hover:text-emerald-600 hover:bg-slate-50 lg:hover:bg-transparent focus-visible:text-emerald-600";

function Isi({ icon: Icon, label, badge = 0, isActive = false }) {
  return (
    <>
      {isActive && (
        <span className="absolute left-0 w-1.5 h-8 bg-emerald-600 rounded-r-full" />
      )}

      <span className="relative shrink-0">
        <Icon className="w-6 h-6 lg:w-7 lg:h-7" />
        {badge > 0 && (
          <span className="absolute -right-2 -top-2 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-bold text-white">
            {badge}
          </span>
        )}
      </span>

      <span className="font-semibold text-sm lg:hidden truncate">{label}</span>

      <span
        role="tooltip"
        className="absolute left-full ml-3 top-1/2 -translate-y-1/2 hidden lg:group-hover:flex lg:group-focus-visible:flex items-center px-3 py-1.5 bg-emerald-900 text-white font-poppins text-sm font-bold rounded-lg whitespace-nowrap shadow-md pointer-events-none"
      >
        {label}
      </span>
    </>
  );
}

function Item({ item, onClose, isLogout = false }) {
  const { icon, label, path, badge, onClick, end } = item;

  if (!path) {
    return (
      <button
        type="button"
        aria-label={label}
        onClick={() => {
          onClose();
          onClick?.();
        }}
        className={`${linkBase} ${
          isLogout
            ? "text-slate-600 hover:text-rose-600 hover:bg-rose-50 lg:hover:bg-transparent focus-visible:text-rose-600"
            : linkTone(false)
        } cursor-pointer`}
      >
        <Isi icon={icon} label={label} badge={badge} />
      </button>
    );
  }

  return (
    <NavLink
      to={path}
      end={end}
      onClick={onClose}
      aria-label={label}
      className={({ isActive }) => `${linkBase} ${linkTone(isActive)}`}
    >
      {({ isActive }) => (
        <Isi icon={icon} label={label} badge={badge} isActive={isActive} />
      )}
    </NavLink>
  );
}

export default function GuruSidebar({
  isOpen = false,
  onClose = () => {},
  menu = [],
  bottom = [],
}) {
  return (
    <aside
      className={`fixed inset-y-0 left-0 z-40 w-64 lg:w-24 bg-white py-6 flex flex-col justify-between font-poppins
        rounded-r-2xl shadow-[4px_0_20px_rgba(0,0,0,0.08)] transition-transform duration-300 overflow-y-auto lg:overflow-visible
        ${isOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"}`}
    >
      <div className="flex flex-col w-full space-y-8">
        <div className="px-5 lg:px-0 w-full flex items-center gap-3 lg:justify-center">
          <div className="w-10 h-14 flex items-center justify-center shrink-0">
            <img
              src={Logo}
              alt="Logo SMKN 2 Pekanbaru"
              className="w-full h-full object-contain"
            />
          </div>
          <div className="lg:hidden min-w-0">
            <p className="text-base font-bold text-slate-900 leading-tight">
              SIPKL
            </p>
            <p className="text-[11px] font-semibold text-slate-400">
              Portal Guru
            </p>
          </div>
        </div>

        <nav className="flex flex-col gap-1 lg:gap-4 w-full">
          {menu.map((item) => (
            <Item key={item.label} item={item} onClose={onClose} />
          ))}
        </nav>
      </div>

      <div className="flex flex-col gap-1 lg:gap-4 w-full pt-4">
        {bottom.map((item) => (
          <Item
            key={item.label}
            item={item}
            onClose={onClose}
            isLogout={item.label === "Keluar"}
          />
        ))}
      </div>
    </aside>
  );
}
