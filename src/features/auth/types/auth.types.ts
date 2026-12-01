import type { AuthUser, UserRole } from "../../../shared/types/auth";

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload {
  name: string;
  email: string;
  mobile: string;
  password: string;
  role: UserRole;
}

export interface AuthResponse {
  user: AuthUser;
  token: string;
}

export interface RegisterResponse {
  user: AuthUser;
  message: string;
}

export interface LoginLocationState {
  registeredEmail?: string;
  successMessage?: string;
  from?: { pathname: string };
}
