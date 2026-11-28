import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../../../features/auth/context/AuthContext";
import type { UserRole } from "../../../shared/types/auth";
import { ROUTES } from "../routes";

interface RoleGuardProps {
  allowedRole: UserRole;
}

function RoleGuard({ allowedRole }: RoleGuardProps) {
  const { user, isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return <div>Loading...</div>;
  }

  if (!isAuthenticated || !user) {
    return <Navigate to={ROUTES.AUTH.LOGIN} replace />;
  }

  if (user.role !== allowedRole) {
    const redirectPath =
      user.role === "CUSTOMER"
        ? ROUTES.CUSTOMER.WALLET
        : ROUTES.OPERATIONS.DASHBOARD;

    return <Navigate to={redirectPath} replace />;
  }

  return <Outlet />;
}

export default RoleGuard;
