import { Navigate } from "../utils/router";
import { getAdminSession } from "../utils/adminAuth";

export default function AdminGuard({ children }) {
  const admin = getAdminSession();
  if (!admin) return <Navigate to="/admin/login" replace />;
  return children;
}
