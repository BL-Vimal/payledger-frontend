import { useState, type FormEvent } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import type { AuthRealmSelector } from "../../../shared/types/auth";
import { signinUser } from "../api/auth.api";
import type { LoginLocationState } from "../types/auth.types";
import { getDashboardRouteForRole, useAuth } from "./useAuth";

const STORAGE_AUTH_TOKEN_KEY = "payledger-auth-token";
const STORAGE_REFRESH_TOKEN_KEY = "payledger-refresh-token";

export interface UseLoginReturn {
  username: string;
  setUsername: (value: string) => void;
  password: string;
  setPassword: (value: string) => void;
  realm: AuthRealmSelector;
  setRealm: (realm: AuthRealmSelector) => void;
  errorMsg: string | null;
  successBanner: string | null;
  isSubmitting: boolean;
  handleSubmit: (e: FormEvent) => Promise<void>;
  clearMessages: () => void;
}

function extractErrorMessage(err: unknown): string {
  if (typeof err === "object" && err !== null && "message" in err) {
    const msg = (err as { message?: unknown }).message;
    if (typeof msg === "string" && msg.trim().length > 0) {
      return msg;
    }
  }
  return "Unable to sign in. Please check your credentials and try again.";
}

/**
 * Custom hook managing Keycloak-backed Sign In state, realm selection
 * (`customer` vs `staff`), and role-based post-login redirection.
 */
export function useLogin(): UseLoginReturn {
  const navigate = useNavigate();
  const location = useLocation();
  const { setUser } = useAuth();

  const locationState = (location.state as LoginLocationState | null) ?? null;

  const [username, setUsername] = useState<string>(
    locationState?.registeredUsername ?? ""
  );
  const [password, setPassword] = useState<string>("");
  const [realm, setRealm] = useState<AuthRealmSelector>("customer");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successBanner, setSuccessBanner] = useState<string | null>(
    locationState?.successMessage ?? null
  );
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  const clearMessages = () => {
    setErrorMsg(null);
  };

  const performSignin = async (
    loginUsername: string,
    loginPassword: string,
    targetRealm: AuthRealmSelector
  ) => {
    setIsSubmitting(true);
    setErrorMsg(null);

    try {
      const session = await signinUser({
        username: loginUsername,
        password: loginPassword,
        realm: targetRealm,
      });

      if (typeof window !== "undefined") {
        localStorage.setItem(STORAGE_AUTH_TOKEN_KEY, session.accessToken);
        if (session.refreshToken) {
          localStorage.setItem(STORAGE_REFRESH_TOKEN_KEY, session.refreshToken);
        } else {
          localStorage.removeItem(STORAGE_REFRESH_TOKEN_KEY);
        }
      }
      setUser(session.user);

      const targetRoute = getDashboardRouteForRole(session.user.role);
      navigate(targetRoute, { replace: true });
    } catch (err) {
      setSuccessBanner(null);
      setErrorMsg(extractErrorMessage(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    const trimmedUsername = username.trim();
    if (!trimmedUsername) {
      setErrorMsg("Username is required.");
      return;
    }

    if (!password) {
      setErrorMsg("Password is required.");
      return;
    }

    await performSignin(trimmedUsername, password, realm);
  };

  return {
    username,
    setUsername,
    password,
    setPassword,
    realm,
    setRealm,
    errorMsg,
    successBanner,
    isSubmitting,
    handleSubmit,
    clearMessages,
  };
}
