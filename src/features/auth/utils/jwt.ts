import type { AuthUser, UserRole } from "../../../shared/types/auth";

interface KeycloakJwtClaims {
  sub?: string;
  preferred_username?: string;
  name?: string;
  given_name?: string;
  family_name?: string;
  email?: string;
  exp?: number;
  iss?: string;
  realm_access?: {
    roles?: string[];
  };
}

const STAFF_ROLES = new Set([
  "PLATFORM_ADMIN",
  "OPERATIONS_MAKER",
  "OPERATIONS_CHECKER",
  "COMPLIANCE_OFFICER",
  "FINANCE_OFFICER",
  "AUDITOR",
  "STAFF",
]);

const KNOWN_ROLES = new Set([
  "CUSTOMER",
  "MERCHANT",
  ...STAFF_ROLES,
]);

/**
 * Decodes the payload segment of a JWT without external dependencies.
 * Signature verification is performed server-side by the resource server.
 */
export function decodeJwtClaims(token: string): KeycloakJwtClaims | null {
  try {
    const parts = token.split(".");
    if (parts.length !== 3) {
      return null;
    }
    const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64.padEnd(
      base64.length + ((4 - (base64.length % 4)) % 4),
      "="
    );
    const decoded = atob(padded);
    return JSON.parse(decoded) as KeycloakJwtClaims;
  } catch {
    return null;
  }
}

export function isJwtExpired(token: string): boolean {
  const claims = decodeJwtClaims(token);
  if (!claims?.exp) {
    return false;
  }
  return claims.exp * 1000 <= Date.now();
}

export function buildAuthUserFromSignin(
  accessToken: string,
  fallbackUsername: string,
  realm: string
): AuthUser {
  const claims = decodeJwtClaims(accessToken);
  const roles = claims?.realm_access?.roles ?? [];

  const isStaffRealm =
    realm.toLowerCase().includes("staff") ||
    roles.some((r) => STAFF_ROLES.has(r.toUpperCase()));

  const appRole: UserRole = isStaffRealm ? "OPERATIONS" : "CUSTOMER";
  const matchedRealmRole =
    roles.find((r) => KNOWN_ROLES.has(r.toUpperCase())) ??
    (isStaffRealm ? "OPERATIONS_MAKER" : "CUSTOMER");

  const fullName =
    claims?.name?.trim() ||
    [claims?.given_name, claims?.family_name]
      .filter(Boolean)
      .join(" ")
      .trim() ||
    claims?.preferred_username ||
    fallbackUsername;

  return {
    id: claims?.sub || fallbackUsername,
    username: claims?.preferred_username || fallbackUsername,
    name: fullName,
    email: claims?.email || "",
    role: appRole,
    realmRole: matchedRealmRole,
    realm,
  };
}
