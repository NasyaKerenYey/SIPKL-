import { Navigate, Outlet, useLocation } from "../utils/router";
import { getRole, homePath, isLoggedIn } from "../utils/auth";

export default function ProtectedRoute() {
  const location = useLocation();

  if (!isLoggedIn()) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  if (getRole() !== "siswa") {
    return <Navigate to={homePath()} replace />;
  }

  return <Outlet />;
}
