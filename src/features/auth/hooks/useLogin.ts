import { useState, type FormEvent } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import type { UserRole } from "../../../shared/types/auth";
import { loginUser } from "../api/auth.api";
import type { LoginLocationState } from "../types/auth.types";
import { getDashboardRouteForRole, useAuth } from "./useAuth";

const STORAGE_AUTH_TOKEN_KEY = "payledger-auth-token";

export interface UseLoginReturn {
  email: string;
  setEmail: (value: string) => void;
  password: string;
  setPassword: (value: string) => void;
  errorMsg: string | null;
  successBanner: string | null;
  isSubmitting: boolean;
  handleSubmit: (e: FormEvent) => Promise<void>;
  handleDemoLogin: (role: UserRole) => Promise<void>;
  clearMessages: () => void;
}

function extractErrorMessage(err: unknown): string {
  if (typeof err === "object" && err !== null && "message" in err) {
    const msg = (err as { message?: unknown }).message;
    if (typeof msg === "string" && msg.trim().length > 0) {
      return msg;
    }
  }
  return "Unable to sign in. Please try again.";
}

/**
 * Custom hook managing customer and operations login state, validation,
 * and role-based post-login redirection.
 */
export function useLogin(): UseLoginReturn {
  const navigate = useNavigate();
  const location = useLocation();
  const { setUser } = useAuth();

  const locationState = (location.state as LoginLocationState | null) ?? null;

  const [email, setEmail] = useState<string>(
    locationState?.registeredEmail ?? ""
  );
  const [password, setPassword] = useState<string>("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successBanner, setSuccessBanner] = useState<string | null>(
    locationState?.successMessage ?? null
  );
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  const clearMessages = () => {
    setErrorMsg(null);
  };

  const performLogin = async (loginEmail: string, loginPassword: string) => {
    setIsSubmitting(true);
    setErrorMsg(null);

    try {
      const response = await loginUser({
        email: loginEmail,
        password: loginPassword,
      });

      if (typeof window !== "undefined") {
        localStorage.setItem(STORAGE_AUTH_TOKEN_KEY, response.token);
      }
      setUser(response.user);

      // Route based on whether the authenticated user is Customer or Operations
      const targetRoute = getDashboardRouteForRole(response.user.role);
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

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !trimmedEmail.includes("@")) {
      setErrorMsg("Please enter a valid email address.");
      return;
    }

    if (password.length < 6) {
      setErrorMsg("Password must be at least 6 characters.");
      return;
    }

    await performLogin(trimmedEmail, password);
  };

  const handleDemoLogin = async (role: UserRole) => {
    const demoEmail =
      role === "OPERATIONS" ? "neha@payledger.in" : "rohan@payledger.in";
    await performLogin(demoEmail, "password123");
  };

  return {
    email,
    setEmail,
    password,
    setPassword,
    errorMsg,
    successBanner,
    isSubmitting,
    handleSubmit,
    handleDemoLogin,
    clearMessages,
  };
}
