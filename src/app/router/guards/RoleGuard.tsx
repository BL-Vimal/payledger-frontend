import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../../../features/auth/context/AuthContext";
import type { UserRole } from "../../../shared/types/auth";

interface RoleGuardProps {
  allowedRole: UserRole;
}

function RoleGuard({ allowedRole }: RoleGuardProps) {
  const { user, isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return <div>Loading...</div>;
  }

  if (!isAuthenticated || !user) {
    return <Navigate to="/login" replace />;
  }

  if (user.role !== allowedRole) {
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
}

export default RoleGuard;


