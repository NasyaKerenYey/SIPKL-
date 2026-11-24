import { Navigate, Outlet, useLocation } from '../utils/router';
import { isLoggedIn } from "../utils/auth";

export default function ProtectedRoute() {
  const location = useLocation();
  return isLoggedIn() ? <Outlet /> : <Navigate to="/" replace state={{ from: location }} />;
}