import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function ProtectedRoute({ role }) {
  const { user } = useAuth();

  if (!user) return <Navigate to="/login" replace />;

  // Logged in, but this page belongs to the other role
  if (role && user.role !== role) {
    return <Navigate to={user.role === "Admin" ? "/admin" : "/me"} replace />;
  }

  return <Outlet />;
}