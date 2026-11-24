import React from "react";
import { NavLink, useNavigate } from '../../utils/router';
import {
  House,
  Calendar,
  FileText,
  BarChart3,
  Info,
  LogOut,
} from "lucide-react";
import Logo from "../../assets/logo smkn2 hd.png";
import { clearSession } from "../../utils/auth";

// Menu bawaan = menu siswa, jadi pemakaian <Sidebar isOpen onClose /> di halaman siswa tidak berubah.
export const MENU_SISWA = [
  { icon: House, label: "Home", path: "/dashboard" },
  { icon: Calendar, label: "Absensi", path: "/absensi" },
  { icon: FileText, label: "Jurnal", path: "/jurnal" },
  { icon: BarChart3, label: "Nilai", path: "/nilai" },
  { icon: Info, label: "Info", path: "/info" },
];

const baseCls =
  "relative group flex items-center justify-center w-full py-2 transition-colors outline-none";
const warna = (aktif) =>
  aktif
    ? "text-emerald-600"
    : "text-slate-600 hover:text-emerald-600 focus-visible:text-emerald-600";

// Isi satu item: indikator aktif, ikon (+ badge angka opsional), dan tooltip.
function Isi({ icon: Icon, label, badge = 0, isActive = false }) {
  return (
    <>
      {/* Indikator menu aktif */}
      {isActive && (
        <span className="absolute left-0 w-1.5 h-8 bg-emerald-600 rounded-r-full" />
      )}

      <span className="relative">
        <Icon className="w-6 h-6 sm:w-7 sm:h-7" />
        {badge > 0 && (
          <span className="absolute -right-2 -top-2 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-bold text-white">
            {badge}
          </span>
        )}
      </span>

      {/* Tooltip: hanya di desktop (lg). Font dipatok di sini supaya sama di semua role. */}
      <span
        role="tooltip"
        className="absolute left-full ml-3 top-1/2 -translate-y-1/2 hidden lg:group-hover:flex lg:group-focus-visible:flex items-center px-3 py-1.5 bg-emerald-900 text-white font-poppins text-sm font-bold rounded-lg whitespace-nowrap shadow-md pointer-events-none"
      >
        {label}
      </span>
    </>
  );
}

// Item bisa berupa link (punya `path`) atau tombol aksi (punya `onClick`, mis. Keluar).
function Item({ item, onClose }) {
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
        className={`${baseCls} ${warna(false)} cursor-pointer`}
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
      className={({ isActive }) => `${baseCls} ${warna(isActive)}`}
    >
      {({ isActive }) => (
        <Isi icon={icon} label={label} badge={badge} isActive={isActive} />
      )}
    </NavLink>
  );
}

function Sidebar({
  isOpen = false,
  onClose = () => {},
  menu = MENU_SISWA,
  bottom,
}) {
  const navigate = useNavigate();

  // Bawaan (siswa): hanya tombol Keluar. Guru dan mentor mengirim `bottom` sendiri (juga Keluar).
  const bawah = bottom ?? [
    {
      icon: LogOut,
      label: "Keluar",
      onClick: () => {
        clearSession();
        navigate("/login", { replace: true });
      },
    },
  ];

  return (
    <aside
      className={`fixed inset-y-0 left-0 z-40 w-24 bg-white py-6 flex flex-col justify-between font-poppins
        rounded-r-2xl shadow-[4px_0_20px_rgba(0,0,0,0.08)] transition-transform duration-300
        ${isOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"}`}
    >
      {/* Atas: logo & menu */}
      <div className="flex flex-col items-center w-full space-y-8">
        <div className="w-10 h-14 flex items-center justify-center">
          <img
            src={Logo}
            alt="Logo SMKN 2 Pekanbaru"
            className="w-full h-full object-contain"
          />
        </div>

        <nav className="flex flex-col items-center gap-4 w-full">
          {menu.map((item) => (
            <Item key={item.label} item={item} onClose={onClose} />
          ))}
        </nav>
      </div>

      {/* Bawah: keluar */}
      <div className="flex flex-col items-center gap-4 w-full">
        {bawah.map((item) => (
          <Item key={item.label} item={item} onClose={onClose} />
        ))}
      </div>
    </aside>
  );
}

export default Sidebar;
