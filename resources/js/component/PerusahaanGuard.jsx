import { Navigate } from "../utils/router";
import { getPerusahaanSession } from "../utils/perusahaanAuth";

export default function PerusahaanGuard({ children }) {
  const akun = getPerusahaanSession();
  if (!akun) return <Navigate to="/login" replace />;
  return children;
}
