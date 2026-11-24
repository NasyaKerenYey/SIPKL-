import { useEffect, useMemo, useState } from "react";
import { Outlet, useNavigate } from '../../utils/router';
import { Flag, House, LogOut, Menu, User, Users } from "lucide-react";
import { getGuruSession, logoutGuru } from "../../utils/guruAuth";
import { ringkasanGuru } from "../../utils/guruData";
import Sidebar from "./Sidebar";

export default function GuruLayout() {
  const nav = useNavigate();
  const [akun] = useState(() => getGuruSession());
  const [baru, setBaru] = useState(0);
  const [buka, setBuka] = useState(false); // sidebar di layar kecil

  useEffect(() => {
    if (!akun) return undefined;
    const hitung = () => setBaru(ringkasanGuru(akun.id).laporanBaru);
    hitung();
    window.addEventListener("guru-data-changed", hitung);
    return () => window.removeEventListener("guru-data-changed", hitung);
  }, [akun]);

  const keluar = () => {
    logoutGuru();
    nav("/login", { replace: true });
  };

  const menu = useMemo(
    () => [
      { icon: House, label: "Dashboard", path: "/guru/dashboard" },
      { icon: Users, label: "Siswa", path: "/guru/siswa" },
      { icon: Flag, label: "Laporan", path: "/guru/laporan", badge: baru },
      { icon: User, label: "Profil", path: "/guru/profil" },
    ],
    [baru],
  );
  const bawah = useMemo(
    () => [{ icon: LogOut, label: "Keluar", onClick: keluar }],
    [],
  ); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="min-h-screen bg-slate-100">
      <Sidebar
        isOpen={buka}
        onClose={() => setBuka(false)}
        menu={menu}
        bottom={bawah}
      />

      {/* Layar kecil: tombol buka sidebar + latar gelap */}
      <button
        type="button"
        onClick={() => setBuka(true)}
        aria-label="Buka menu"
        className="fixed left-4 top-4 z-30 rounded-xl bg-white p-2.5 text-slate-700 shadow-md lg:hidden"
      >
        <Menu className="h-5 w-5" />
      </button>
      {buka && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/40 lg:hidden"
          onClick={() => setBuka(false)}
        />
      )}

      <main className="px-4 pb-10 pt-20 lg:pb-10 lg:pl-32 lg:pr-8 lg:pt-8">
        <div className="mx-auto max-w-6xl">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
