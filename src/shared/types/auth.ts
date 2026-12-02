export type UserRole = "CUSTOMER" | "OPERATIONS";

export type CustomerSignupRole = "CUSTOMER" | "MERCHANT";

export type AuthRealmSelector = "customer" | "staff";

export interface AuthUser {
  id: string;
  username: string;
  name: string;
  email: string;
  role: UserRole;
  realmRole?: string;
  realm?: string;
}

export interface AuthState {
  user: AuthUser | null;
  isAuthenticated: boolean;
  isLoading: boolean;
}
