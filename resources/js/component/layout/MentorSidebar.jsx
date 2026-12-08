import { X } from "lucide-react";
import { Link, NavLink } from "../../utils/router";

const inisial = (nama) => {
  const parts = String(nama || "Mentor")
    .trim()
    .split(/\s+/)
    .filter((k) => k && !/\.$|^(Ibu|Bpk|Bapak)$/i.test(k));
  if (parts.length === 0) return "MT";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
};

const linkBase =
  "group flex items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 text-sm transition-all outline-none";

const linkTone = (aktif) =>
  aktif
    ? "bg-[#235D3A] font-semibold text-white shadow-2xs"
    : "font-medium text-emerald-100/80 hover:bg-white/10 hover:text-white focus-visible:bg-white/10 focus-visible:text-white";

function MenuRow({ item, onClose, isLogout = false }) {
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
            ? "font-medium text-emerald-100/80 hover:bg-rose-500/20 hover:text-rose-200 focus-visible:text-rose-200"
            : linkTone(false)
        }`}
      >
        <span className="flex min-w-0 items-center gap-3">
          {Icon && <Icon className="h-[18px] w-[18px] shrink-0" />}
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
            {Icon && (
              <Icon
                className={`h-[18px] w-[18px] shrink-0 ${
                  isActive
                    ? "text-[#F5E000]"
                    : "text-emerald-200/75 group-hover:text-white"
                }`}
              />
            )}
            <span className="truncate">{label}</span>
          </span>
          {badge > 0 && (
            <span className="flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-[#F5E000] px-1.5 text-[11px] font-extrabold text-[#0D3B22]">
              {badge}
            </span>
          )}
        </>
      )}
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
      className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col justify-between overflow-y-auto bg-[#0D3B22] px-4 py-6 text-white transition-transform duration-300 ${
        isOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
      }`}
    >
      <div className="space-y-6">
        <div className="flex items-start justify-between px-2">
          <Link
            to="/mentor/dashboard"
            onClick={onClose}
            className="block min-w-0"
          >
            <div className="inline-flex items-center gap-1.5 text-xl font-extrabold tracking-tight text-white">
              <span>SIPKL</span>
              <span className="h-2 w-2 rounded-full bg-[#F5E000]" />
            </div>
            <p className="mt-0.5 truncate text-xs font-medium text-emerald-300/80">
              Pembimbing Industri
            </p>
          </Link>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup menu"
            className="rounded-lg p-1.5 text-white/70 hover:bg-white/10 lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div>
          <p className="mb-2.5 px-3 text-[11px] font-bold uppercase tracking-wider text-emerald-300/55">
            MENU
          </p>
          <nav className="flex flex-col gap-1.5">
            {menu.map((item) => (
              <MenuRow key={item.label} item={item} onClose={onClose} />
            ))}
          </nav>
        </div>
      </div>

      <div className="space-y-2.5 pt-6">
        {mentor && (
          <Link
            to="/mentor/profil"
            onClick={onClose}
            className="flex items-center gap-2.5 rounded-2xl border border-white/12 bg-white/8 p-2.5 transition hover:border-white/25 hover:bg-white/12"
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#235D3A] text-xs font-extrabold text-[#F5E000]">
              {mentor?.foto ? (
                <img
                  src={mentor.foto}
                  alt={mentor?.nama || "Mentor"}
                  className="h-full w-full object-cover"
                />
              ) : (
                inisial(mentor?.nama)
              )}
            </div>
            <div className="min-w-0 flex-1 text-left">
              <p className="truncate text-xs font-bold leading-tight text-white">
                {mentor?.nama || "Mentor Industri"}
              </p>
              <p className="mt-0.5 truncate text-[11px] font-medium text-emerald-200/75">
                {namaPerusahaan}
              </p>
            </div>
          </Link>
        )}

        <div className="flex flex-col gap-1">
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
      </div>
    </aside>
  );
}
