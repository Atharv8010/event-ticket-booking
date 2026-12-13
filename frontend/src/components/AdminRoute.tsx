import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

// Admins only. The backend still enforces this; this just hides the page.
export default function AdminRoute() {
  const { user } = useAuth();

  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== "admin") return <Navigate to="/" replace />;

  return <Outlet />;
}