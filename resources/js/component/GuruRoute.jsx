import { Navigate, Route, Routes } from "react-router-dom";
import { getGuruSession } from "../utils/guruAuth";
import GuruLayout from "./layout/GuruLayout";
import GuruGantiPassword from "./pages/guru/GuruGantiPassword";
import GuruDashboard from "./pages/guru/GuruDashboard";
import GuruSiswa from "./pages/guru/GuruSiswa";
import GuruSiswaDetail from "./pages/guru/GuruSiswaDetail";
import GuruLapor from "./pages/guru/GuruLapor";
import GuruProfil from "./pages/guru/GuruProfil";

// Penjaga akses: harus login sebagai guru lewat halaman login bersama (/login).
// Password sementara wajib diganti dulu.
function GuruGuard({ children, allowTemp = false }) {
  const akun = getGuruSession();
  if (!akun) return <Navigate to="/login" replace />;
  if (akun.passwordSementara && !allowTemp)
    return <Navigate to="/guru/ganti-password" replace />;
  return children;
}

// Dipasang di App.jsx:  <Route path="/guru/*" element={<GuruRoute />} />
export default function GuruRoute() {
  return (
    <Routes>
      <Route
        path="ganti-password"
        element={
          <GuruGuard allowTemp>
            <GuruGantiPassword />
          </GuruGuard>
        }
      />
      <Route
        element={
          <GuruGuard>
            <GuruLayout />
          </GuruGuard>
        }
      >
        <Route index element={<Navigate to="/guru/dashboard" replace />} />
        <Route path="dashboard" element={<GuruDashboard />} />
        <Route path="siswa" element={<GuruSiswa />} />
        <Route path="siswa/:id" element={<GuruSiswaDetail />} />
        <Route path="laporan" element={<GuruLapor />} />
        <Route path="profil" element={<GuruProfil />} />
      </Route>
      <Route path="*" element={<Navigate to="/guru" replace />} />
    </Routes>
  );
}
