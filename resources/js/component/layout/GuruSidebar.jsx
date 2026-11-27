import { Link, NavLink } from "../../utils/router";
import Logo from "../../assets/logo smkn2 hd.png";

const inisial = (nama) =>
  String(nama || "")
    .split(" ")
    .filter((k) => k && !/\.$|^(Ibu|Bpk|Bapak)$/i.test(k))
    .slice(0, 2)
    .map((k) => k[0])
    .join("")
    .toUpperCase() || "GB";

const linkBase =
  "group flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-sm transition-colors outline-none";

const linkTone = (aktif) =>
  aktif
    ? "border-emerald-200/80 bg-emerald-50/90 font-semibold text-emerald-800"
    : "border-transparent font-medium text-slate-600 hover:bg-slate-50 hover:text-emerald-800 focus-visible:border-emerald-200 focus-visible:text-emerald-800";

function Item({ item, onClose, isLogout = false }) {
  const { icon: Icon, label, path, badge = 0, onClick, end } = item;

  if (!path) {
    return (
      <button
        type="button"
        aria-label={label}
        onClick={() => {
          onClose();
          onClick?.();
        }}
        className={`${linkBase} w-full cursor-pointer ${
          isLogout
            ? "border-transparent font-medium text-slate-600 hover:bg-rose-50 hover:text-rose-700 focus-visible:text-rose-700"
            : linkTone(false)
        }`}
      >
        <span className="flex min-w-0 items-center gap-3">
          <Icon className="h-[18px] w-[18px] shrink-0" />
          <span className="truncate">{label}</span>
        </span>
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
        <>
          <span className="flex min-w-0 items-center gap-3">
            <Icon
              className={`h-[18px] w-[18px] shrink-0 ${
                isActive
                  ? "text-emerald-800"
                  : "text-slate-500 group-hover:text-emerald-700"
              }`}
            />
            <span className="truncate">{label}</span>
          </span>
          {badge > 0 && (
            <span className="flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-rose-600 px-1.5 text-[11px] font-bold text-white">
              {badge}
            </span>
          )}
        </>
      )}
    </NavLink>
  );
}

export default function GuruSidebar({
  isOpen = false,
  onClose = () => {},
  menu = [],
  bottom = [],
  akun = null,
}) {
  return (
    <aside
      className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col justify-between border-r border-slate-200/80 bg-white px-4 py-5 font-poppins transition-transform duration-300 overflow-y-auto
        ${isOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"}`}
    >
      <div className="space-y-6">
        {/* Brand Header */}
        <div className="flex items-center gap-3 px-1.5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-emerald-200/80 bg-emerald-50 p-1.5">
            <img
              src={Logo}
              alt="Logo SMKN 2 Pekanbaru"
              className="h-full w-full object-contain"
            />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-bold leading-tight text-slate-900">
              SIPKL
            </p>
            <p className="mt-0.5 truncate text-[11px] font-medium text-slate-500">
              Pokja PKL Sekolah
            </p>
          </div>
        </div>

        {/* Menu Section */}
        <div>
          <p className="mb-2 px-3 text-[10px] font-bold uppercase tracking-wider text-slate-400">
            MENU
          </p>
          <nav className="flex flex-col gap-1">
            {menu.map((item) => (
              <Item key={item.label} item={item} onClose={onClose} />
            ))}
          </nav>
        </div>
      </div>

      {/* Bottom Profile Card & Logout */}
      <div className="space-y-2.5 pt-6">
        {akun && (
          <Link
            to="/guru/profil"
            onClick={onClose}
            className="flex items-center gap-2.5 rounded-2xl border border-slate-200/90 bg-white p-2.5 shadow-2xs transition hover:border-emerald-300 hover:bg-emerald-50/40"
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-emerald-800 text-xs font-bold text-white">
              {akun.foto ? (
                <img
                  src={akun.foto}
                  alt={akun.nama}
                  className="h-full w-full object-cover"
                />
              ) : (
                inisial(akun.nama)
              )}
            </div>
            <div className="min-w-0 flex-1 text-left">
              <p className="truncate text-xs font-bold leading-tight text-slate-900">
                {String(akun.nama || "Guru Pembimbing").split(",")[0]}
              </p>
              <p className="mt-0.5 truncate text-[11px] font-medium text-slate-500">
                Guru Pembimbing
              </p>
            </div>
          </Link>
        )}

        <div className="flex flex-col gap-1">
          {bottom.map((item) => (
            <Item
              key={item.label}
              item={item}
              onClose={onClose}
              isLogout={item.label === "Keluar"}
            />
          ))}
        </div>
      </div>
    </aside>
  );
}
