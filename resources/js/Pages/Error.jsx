import { Head, Link } from "@inertiajs/react";

const ISI = {
    403: { judul: "Akses ditolak", pesan: "Kamu tidak punya izin untuk membuka halaman ini." },
    404: { judul: "Halaman tidak ditemukan", pesan: "Alamat yang kamu buka tidak ada atau sudah dipindahkan." },
    500: { judul: "Terjadi kesalahan", pesan: "Ada masalah di server. Coba lagi beberapa saat lagi." },
    503: { judul: "Sedang dalam pemeliharaan", pesan: "Sistem sedang diperbarui. Coba lagi nanti." },
};

export default function HalamanError({ status = 404 }) {
    const isi = ISI[status] ?? ISI[404];
    return (
        <div className="min-h-screen w-full flex items-center justify-center bg-gray-50 p-4 font-poppins overflow-x-hidden">
            <Head title={isi.judul} />
            <div className="w-full max-w-md bg-white p-6 sm:p-8 rounded-3xl shadow-md border border-slate-100 text-center space-y-3">
                <p className="text-4xl sm:text-5xl font-extrabold text-emerald-700">{status}</p>
                <h1 className="text-lg sm:text-xl font-bold text-slate-900">{isi.judul}</h1>
                <p className="text-xs sm:text-sm text-slate-500">{isi.pesan}</p>
                <Link
                    href="/"
                    className="inline-flex items-center justify-center mt-2 px-5 py-2.5 min-h-[44px] bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold rounded-xl transition-all active:scale-95"
                >
                    Kembali ke beranda
                </Link>
            </div>
        </div>
    );
}
