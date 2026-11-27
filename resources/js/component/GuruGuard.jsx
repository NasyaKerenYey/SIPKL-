import { Navigate } from "../utils/router";
import { getGuruSession } from "../utils/guruAuth";

// Penjaga akses: harus login sebagai guru lewat halaman login bersama (/login).
export default function GuruGuard({ children }) {
    const akun = getGuruSession();
    if (!akun) return <Navigate to="/login" replace />;
    return children;
}
