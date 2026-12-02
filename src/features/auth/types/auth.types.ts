import type {
  AuthRealmSelector,
  AuthUser,
  CustomerSignupRole,
} from "../../../shared/types/auth";

/** Mirrors backend {@code com.bridgelabz.payledger.dto.SigninRequest}. */
export interface SigninRequest {
  username: string;
  password: string;
  realm: AuthRealmSelector;
}

/** Mirrors backend {@code com.bridgelabz.payledger.dto.SigninResponse}. */
export interface SigninResponse {
  accessToken: string;
  refreshToken: string | null;
  tokenType: string;
  expiresIn: number;
  realm: string;
  username: string;
}

/** Mirrors backend {@code com.bridgelabz.payledger.dto.SignupRequest}. */
export interface SignupRequest {
  username: string;
  email: string;
  mobile: string;
  firstName: string;
  lastName: string;
  password: string;
  role: CustomerSignupRole;
}

/** Mirrors backend {@code com.bridgelabz.payledger.dto.SignupResponse}. */
export interface SignupResponse {
  id: number;
  keycloakUserId: string;
  username: string;
  name: string;
  email: string;
  mobile: string;
  tierCode: string;
  kycStatus: string;
  status: string;
  realm: string;
  role: string;
}

export interface AuthSessionResult {
  user: AuthUser;
  accessToken: string;
  refreshToken: string | null;
}

export interface LoginLocationState {
  registeredUsername?: string;
  successMessage?: string;
  from?: { pathname: string };
}
