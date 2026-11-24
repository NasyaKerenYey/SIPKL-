import { Navigate } from "../utils/router";
import { getGuruSession } from "../utils/guruAuth";

// Penjaga akses: harus login sebagai guru lewat halaman login bersama (/login).
// Password sementara wajib diganti dulu.
export default function GuruGuard({ children, allowTemp = false }) {
    const akun = getGuruSession();
    if (!akun) return <Navigate to="/login" replace />;
    if (akun.passwordSementara && !allowTemp)
        return <Navigate to="/guru/ganti-password" replace />;
    return children;
}
