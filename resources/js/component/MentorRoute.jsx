import { Navigate, Outlet, useLocation } from "../utils/router";
import { homePath, isLoggedIn } from "../utils/auth";
import { getCurrentMentor, getRole } from "../utils/mentorAuth";

// Penjaga halaman mentor: wajib login dengan role "mentor".
// Jika belum login -> /login. Jika sudah login sebagai role lain -> dashboard perannya sendiri.
export default function MentorRoute() {
  const location = useLocation();

  if (!isLoggedIn()) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  if (getRole() !== "mentor" || !getCurrentMentor()) {
    return <Navigate to={homePath()} replace />;
  }

  return <Outlet />;
}
