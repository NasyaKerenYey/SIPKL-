import React from "react";
import { Link, router } from "@inertiajs/react";
import { clearSession } from "../utils/auth";

// Pengganti sementara untuk halaman yang belum dibuat.
// `pesan` dan `kembali` opsional; ganti elemennya di App.jsx kalau halaman aslinya sudah ada.
function HalamanSementara({
  peran,
  pesan = "Login kamu berhasil, tapi halaman ini masih dalam pengerjaan.",
  kembali,
}) {
  const keluar = () => {
    clearSession();
    router.visit("/login", { replace: true });
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-gray-50 p-4 font-poppins">
      <div className="w-full max-w-md bg-white p-8 rounded-3xl shadow-md border border-slate-100 text-center space-y-3">
        <h1 className="text-xl font-bold text-slate-900">Halaman {peran}</h1>
        <p className="text-sm text-slate-500">{pesan}</p>
        <div className="flex items-center justify-center gap-3 pt-2">
          {kembali && (
            <Link
              href={kembali}
              className="px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-xl transition-all active:scale-95"
            >
              Kembali
            </Link>
          )}
          <button
            type="button"
            onClick={keluar}
            className="px-5 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold rounded-xl transition-all active:scale-95 cursor-pointer"
          >
            Keluar
          </button>
        </div>
      </div>
    </div>
  );
}

export default HalamanSementara;