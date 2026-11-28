import { X } from "lucide-react";
import { Link, NavLink } from "../../utils/router";
import Logo from "../../assets/logo smkn2 hd.png";

const inisial = (nama) => {
  const parts = String(nama || "Mentor")
    .trim()
    .split(/\s+/)
    .filter((k) => k && !/\.$|^(Ibu|Bpk)$/.test(k));
  if (parts.length === 0) return "MT";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
};

function MenuRow({ item, onClose, isLogout = false }) {
  const { icon: Icon, label, path, badge, onClick, end } = item;

  const isi = (isActive = false) => (
    <>
      <span className="flex min-w-0 items-center gap-3">
        {Icon && (
          <Icon
            className={
              "h-4 w-4 shrink-0 " +
              (isLogout
                ? "text-slate-400 group-hover:text-rose-600"
                : isActive
                  ? "text-emerald-700"
                  : "text-slate-400 group-hover:text-slate-700")
            }
          />
        )}
        <span className="truncate">{label}</span>
      </span>
      {badge > 0 && (
        <span className="ml-2 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-500 px-1.5 text-[10px] font-bold text-white">
          {badge}
        </span>
      )}
    </>
  );

  if (!path) {
    return (
      <button
        type="button"
        onClick={() => {
          onClose();
          onClick?.();
        }}
        className={
          "group flex w-full cursor-pointer items-center justify-between rounded-xl px-3.5 py-2 text-xs font-semibold transition-all " +
          (isLogout
            ? "text-slate-600 hover:bg-rose-50 hover:text-rose-600"
            : "text-slate-600 hover:bg-slate-50 hover:text-slate-900")
        }
      >
        {isi(false)}
      </button>
    );
  }

  return (
    <NavLink
      to={path}
      end={end}
      onClick={onClose}
      className={({ isActive }) =>
        "group flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-[13px] font-semibold transition-all " +
        (isActive
          ? "bg-emerald-50 text-emerald-800 shadow-2xs ring-1 ring-emerald-200/80"
          : "text-slate-600 hover:bg-slate-50 hover:text-slate-900")
      }
    >
      {({ isActive }) => isi(isActive)}
    </NavLink>
  );
}

export default function MentorSidebar({
  isOpen = false,
  onClose = () => {},
  menu = [],
  bottom = [],
  mentor = null,
}) {
  const namaPerusahaan =
    typeof mentor?.perusahaan === "string"
      ? mentor.perusahaan
      : mentor?.perusahaan?.nama || "Pembimbing Industri";

  return (
    <aside
      className={
        "fixed inset-y-0 left-0 z-40 flex w-64 flex-col justify-between border-r border-slate-200/80 bg-white px-4 py-5 transition-transform duration-300 " +
        (isOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0")
      }
    >
      <div>
        <div className="flex items-center justify-between px-2 pb-5">
          <Link
            to="/mentor/dashboard"
            onClick={onClose}
            className="flex items-center gap-3"
          >
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-emerald-200/80 bg-emerald-50/80 p-1.5">
              <img
                src={Logo}
                alt="Logo SMKN 2 Pekanbaru"
                className="h-full w-full object-contain"
              />
            </div>
            <div className="min-w-0">
              <p className="truncate text-base font-extrabold tracking-tight text-slate-900">
                SIPKL
              </p>
              <p className="truncate text-[11px] font-medium text-slate-500">
                Pembimbing Industri
              </p>
            </div>
          </Link>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup menu"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <p className="mt-2 px-3 text-[10px] font-bold uppercase tracking-wider text-slate-400">
          Menu
        </p>

        <nav className="mt-2 flex flex-col gap-1">
          {menu.map((item) => (
            <MenuRow key={item.label} item={item} onClose={onClose} />
          ))}
        </nav>
      </div>

      <div className="space-y-2 border-t border-slate-100 pt-4">
        {mentor && (
          <Link
            to="/mentor/profil"
            onClick={onClose}
            className="flex items-center gap-3 rounded-2xl border border-slate-200/80 bg-slate-50/80 p-3 transition hover:border-emerald-200 hover:bg-emerald-50/40"
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-emerald-700 text-xs font-bold text-white">
              {mentor?.foto ? (
                <img src={mentor.foto} alt={mentor?.nama || "Mentor"} className="h-full w-full object-cover" />
              ) : (
                inisial(mentor?.nama)
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-bold text-slate-900">
                {mentor?.nama || "Mentor Industri"}
              </p>
              <p className="truncate text-[11px] text-slate-500">
                {namaPerusahaan}
              </p>
            </div>
          </Link>
        )}

        {bottom.map((item) => {
          const isLogout =
            /keluar|logout/i.test(String(item.label || "")) || !item.path;
          return (
            <MenuRow
              key={item.label}
              item={item}
              onClose={onClose}
              isLogout={isLogout}
            />
          );
        })}
      </div>
    </aside>
  );
}
