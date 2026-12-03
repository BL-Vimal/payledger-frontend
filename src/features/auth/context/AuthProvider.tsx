import { useState, type ReactNode } from "react";
import type { AuthUser } from "../../../shared/types/auth";
import { isJwtExpired } from "../utils/jwt";
import { AuthContext } from "./AuthContext";

const STORAGE_AUTH_USER_KEY = "payledger-auth-user";
const STORAGE_AUTH_TOKEN_KEY = "payledger-auth-token";
const STORAGE_REFRESH_TOKEN_KEY = "payledger-refresh-token";

interface AuthProviderProps {
  children: ReactNode;
}

function getInitialUser(): AuthUser | null {
  if (typeof window === "undefined") {
    return null;
  }

  const rawUser = localStorage.getItem(STORAGE_AUTH_USER_KEY);
  const token = localStorage.getItem(STORAGE_AUTH_TOKEN_KEY);
  if (!rawUser || !token) {
    localStorage.removeItem(STORAGE_AUTH_USER_KEY);
    localStorage.removeItem(STORAGE_AUTH_TOKEN_KEY);
    localStorage.removeItem(STORAGE_REFRESH_TOKEN_KEY);
    return null;
  }

  if (isJwtExpired(token)) {
    localStorage.removeItem(STORAGE_AUTH_USER_KEY);
    localStorage.removeItem(STORAGE_AUTH_TOKEN_KEY);
    localStorage.removeItem(STORAGE_REFRESH_TOKEN_KEY);
    return null;
  }

  try {
    return JSON.parse(rawUser) as AuthUser;
  } catch {
    localStorage.removeItem(STORAGE_AUTH_USER_KEY);
    localStorage.removeItem(STORAGE_AUTH_TOKEN_KEY);
    localStorage.removeItem(STORAGE_REFRESH_TOKEN_KEY);
    return null;
  }
}

function AuthProvider({ children }: AuthProviderProps) {
  const [user, setUserState] = useState<AuthUser | null>(getInitialUser);
  const [isLoading] = useState(false);

  const isAuthenticated = user !== null;

  const setUser = (nextUser: AuthUser | null) => {
    setUserState(nextUser);
    if (typeof window !== "undefined") {
      if (nextUser) {
        localStorage.setItem(STORAGE_AUTH_USER_KEY, JSON.stringify(nextUser));
      } else {
        localStorage.removeItem(STORAGE_AUTH_USER_KEY);
        localStorage.removeItem(STORAGE_AUTH_TOKEN_KEY);
        localStorage.removeItem(STORAGE_REFRESH_TOKEN_KEY);
      }
    }
  };

  const logout = () => {
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated,
        isLoading,
        setUser,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export default AuthProvider;
