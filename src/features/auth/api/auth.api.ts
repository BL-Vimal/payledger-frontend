import axios from "axios";
import axiosInstance from "../../../infrastructure/api/axiosInstance";
import type { AuthUser } from "../../../shared/types/auth";
import { handleApiError } from "../../../shared/utils/handleApiError";
import type {
  AuthResponse,
  LoginPayload,
  RegisterPayload,
  RegisterResponse,
} from "../types/auth.types";

const USE_MOCK_DATA = import.meta.env.VITE_USE_MOCKS === "true";
const STORAGE_USERS_KEY = "payledger-mock-auth-users";

interface StoredMockUser extends AuthUser {
  mobile: string;
  password: string;
}

const DEFAULT_MOCK_USERS: StoredMockUser[] = [
  {
    id: "USR-1001",
    name: "Rohan Sharma",
    email: "rohan@payledger.in",
    mobile: "9876543210",
    password: "password123",
    role: "CUSTOMER",
  },
  {
    id: "USR-2001",
    name: "Neha Iyer",
    email: "neha@payledger.in",
    mobile: "9876500001",
    password: "password123",
    role: "OPERATIONS",
  },
];

function isOfflineNetworkError(error: unknown): boolean {
  if (!axios.isAxiosError(error)) {
    return false;
  }
  return !error.response;
}

function getStoredMockUsers(): StoredMockUser[] {
  if (typeof window !== "undefined") {
    const raw = localStorage.getItem(STORAGE_USERS_KEY);
    if (raw) {
      try {
        const parsed = JSON.parse(raw) as unknown;
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed as StoredMockUser[];
        }
      } catch {
        // Fallback to seed users
      }
    }
    localStorage.setItem(STORAGE_USERS_KEY, JSON.stringify(DEFAULT_MOCK_USERS));
  }
  return DEFAULT_MOCK_USERS;
}

function saveMockUsers(users: StoredMockUser[]): void {
  if (typeof window !== "undefined") {
    localStorage.setItem(STORAGE_USERS_KEY, JSON.stringify(users));
  }
}

function toPublicUser(user: StoredMockUser): AuthUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
  };
}

export async function loginUser(payload: LoginPayload): Promise<AuthResponse> {
  if (!USE_MOCK_DATA) {
    try {
      const response = await axiosInstance.post<AuthResponse>(
        "/auth/login",
        payload
      );
      return response.data;
    } catch (error) {
      if (!isOfflineNetworkError(error)) {
        throw handleApiError(error);
      }
    }
  }

  const normalizedEmail = payload.email.trim().toLowerCase();
  const users = getStoredMockUsers();
  const matched = users.find(
    (u) => u.email.toLowerCase() === normalizedEmail
  );

  if (!matched || matched.password !== payload.password) {
    throw {
      message: "Invalid email or password.",
      statusCode: 401,
    };
  }

  return {
    user: toPublicUser(matched),
    token: `mock-jwt-${matched.id}-${Date.now()}`,
  };
}

export async function registerUser(
  payload: RegisterPayload
): Promise<RegisterResponse> {
  if (!USE_MOCK_DATA) {
    try {
      const response = await axiosInstance.post<RegisterResponse>(
        "/auth/register",
        payload
      );
      return response.data;
    } catch (error) {
      if (!isOfflineNetworkError(error)) {
        throw handleApiError(error);
      }
    }
  }

  const normalizedEmail = payload.email.trim().toLowerCase();
  const users = getStoredMockUsers();

  if (users.some((u) => u.email.toLowerCase() === normalizedEmail)) {
    throw {
      message: "An account with this email already exists.",
      statusCode: 409,
    };
  }

  const newUser: StoredMockUser = {
    id: `USR-${Math.floor(1000 + Math.random() * 9000)}`,
    name: payload.name.trim(),
    email: normalizedEmail,
    mobile: payload.mobile.trim(),
    password: payload.password,
    role: payload.role,
  };

  saveMockUsers([...users, newUser]);

  return {
    user: toPublicUser(newUser),
    message: "Account registered successfully. Please sign in.",
  };
}
