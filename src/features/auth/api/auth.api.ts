import axiosInstance from "../../../infrastructure/api/axiosInstance";
import { recordUserDeviceLogin } from "../../../shared/utils/deviceSessions";
import { handleApiError } from "../../../shared/utils/handleApiError";
import type {
  AuthSessionResult,
  SigninRequest,
  SigninResponse,
  SignupRequest,
  SignupResponse,
} from "../types/auth.types";
import { buildAuthUserFromSignin } from "../utils/jwt";

const KNOWN_CUSTOMERS_KEY = "payledger-known-users";

interface KnownCustomerRecord {
  id: string;
  username: string;
  name: string;
  email: string;
  mobile?: string;
  role: string;
}

function recordKnownCustomerUser(entry: KnownCustomerRecord): void {
  if (typeof window === "undefined") {
    return;
  }
  try {
    const raw = localStorage.getItem(KNOWN_CUSTOMERS_KEY);
    const existing = raw ? (JSON.parse(raw) as KnownCustomerRecord[]) : [];
    const list = Array.isArray(existing) ? existing : [];

    const idx = list.findIndex(
      (u) =>
        u.id === entry.id ||
        u.username.toLowerCase() === entry.username.toLowerCase()
    );

    if (idx >= 0) {
      list[idx] = {
        ...list[idx],
        ...entry,
        mobile: entry.mobile || list[idx].mobile,
      };
    } else {
      list.push(entry);
    }

    localStorage.setItem(KNOWN_CUSTOMERS_KEY, JSON.stringify(list));
  } catch {
    // Ignore storage quota / parse failures
  }
}

/**
 * Authenticates the user against {@code POST /api/v1/auth/signin} on the backend.
 */
export async function signinUser(
  payload: SigninRequest
): Promise<AuthSessionResult> {
  try {
    const response = await axiosInstance.post<SigninResponse>("/auth/signin", {
      username: payload.username.trim(),
      password: payload.password,
      realm: payload.realm,
    });

    const data = response.data;
    if (!data?.accessToken) {
      throw {
        message: "Sign in succeeded, but no access token was returned.",
        statusCode: 500,
      };
    }

    const user = buildAuthUserFromSignin(
      data.accessToken,
      data.username || payload.username.trim(),
      data.realm || payload.realm
    );

    recordUserDeviceLogin(user.id);

    if (user.role === "CUSTOMER") {
      recordKnownCustomerUser({
        id: user.id,
        username: user.username,
        name: user.name,
        email: user.email,
        role: user.realmRole ?? "CUSTOMER",
      });
    }

    return {
      user,
      accessToken: data.accessToken,
      refreshToken: data.refreshToken ?? null,
    };
  } catch (error) {
    throw handleApiError(error);
  }
}

/**
 * Registers a customer/merchant against {@code POST /api/v1/auth/signup} on the backend.
 */
export async function signupUser(
  payload: SignupRequest
): Promise<SignupResponse> {
  const cleanPayload: SignupRequest = {
    username: payload.username.trim(),
    email: payload.email.trim().toLowerCase(),
    mobile: payload.mobile.trim(),
    firstName: payload.firstName.trim(),
    lastName: payload.lastName.trim(),
    password: payload.password,
    role: payload.role,
  };

  try {
    const response = await axiosInstance.post<SignupResponse>(
      "/auth/signup",
      cleanPayload
    );
    const created = response.data;
    recordKnownCustomerUser({
      id: created.keycloakUserId || String(created.id),
      username: created.username || cleanPayload.username,
      name:
        created.name || `${cleanPayload.firstName} ${cleanPayload.lastName}`,
      email: created.email || cleanPayload.email,
      mobile: created.mobile || cleanPayload.mobile,
      role: created.role || cleanPayload.role,
    });
    return created;
  } catch (error) {
    throw handleApiError(error);
  }
}
