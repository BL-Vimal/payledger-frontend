import { Navigate, Outlet, useLocation } from "react-router-dom";
import { getDashboardRouteForRole, useAuth } from "../../features/auth/hooks/useAuth";
import Loader from "../../shared/components/Loader/Loader";
import type { UserRole } from "../../shared/types/auth";
import { ROUTES } from "./routes";

interface PrivateRouteProps {
  allowedRoles?: UserRole[];
}

/**
 * Guards authenticated routes and optionally restricts access by user role.
 * Redirects unauthenticated visitors to /login and mismatched roles to their
 * own dashboard (/wallet or /ops/dashboard).
 */
export function PrivateRoute({ allowedRoles }: PrivateRouteProps) {
  const { user, isAuthenticated, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader />
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    return (
      <Navigate
        to={ROUTES.AUTH.LOGIN}
        state={{ from: location }}
        replace
      />
    );
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to={getDashboardRouteForRole(user.role)} replace />;
  }

  return <Outlet />;
}

/**
 * Prevents already signed-in users from seeing /login or /register by sending
 * them directly to their role-appropriate dashboard.
 */
export function GuestRoute() {
  const { user, isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader />
      </div>
    );
  }

  if (isAuthenticated && user) {
    return <Navigate to={getDashboardRouteForRole(user.role)} replace />;
  }

  return <Outlet />;
}

/**
 * Entry redirect at "/": sends authenticated users to their role dashboard
 * and unauthenticated users to /login.
 */
export function RootRedirect() {
  const { user, isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader />
      </div>
    );
  }

  if (isAuthenticated && user) {
    return <Navigate to={getDashboardRouteForRole(user.role)} replace />;
  }

  return <Navigate to={ROUTES.AUTH.LOGIN} replace />;
}
