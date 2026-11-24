import { Navigate, Outlet, useLocation } from '../utils/router';
import { isLoggedIn } from "../utils/auth";
import { getCurrentMentor, getRole } from "../utils/mentorAuth";

// Pengganti ProtectedRoute untuk halaman mentor: selain sudah login, perannya harus "mentor".
// Siswa yang mengetik alamat /mentor tidak akan bisa masuk.
export default function MentorRoute() {
  const location = useLocation();
  const allowed = isLoggedIn() && getRole() === "mentor" && getCurrentMentor();
  return allowed ? (
    <Outlet />
  ) : (
    <Navigate to="/login" replace state={{ from: location }} />
  );
}
