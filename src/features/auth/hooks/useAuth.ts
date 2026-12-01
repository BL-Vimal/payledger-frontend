import { ROUTES } from "../../../app/router/routes";
import type { UserRole } from "../../../shared/types/auth";

export { useAuth } from "../context/AuthContext";

/**
 * Resolves the post-login landing route based on the user's role.
 */
export function getDashboardRouteForRole(role: UserRole): string {
  return role === "OPERATIONS"
    ? ROUTES.OPERATIONS.DASHBOARD
    : ROUTES.CUSTOMER.WALLET;
}
