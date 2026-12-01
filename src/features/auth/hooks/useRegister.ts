import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { ROUTES } from "../../../app/router/routes";
import type { UserRole } from "../../../shared/types/auth";
import { registerUser } from "../api/auth.api";

export interface UseRegisterReturn {
  name: string;
  setName: (value: string) => void;
  email: string;
  setEmail: (value: string) => void;
  mobile: string;
  setMobile: (value: string) => void;
  password: string;
  setPassword: (value: string) => void;
  confirmPassword: string;
  setConfirmPassword: (value: string) => void;
  role: UserRole;
  setRole: (role: UserRole) => void;
  errorMsg: string | null;
  isSubmitting: boolean;
  handleSubmit: (e: FormEvent) => Promise<void>;
  clearError: () => void;
}

function extractErrorMessage(err: unknown): string {
  if (typeof err === "object" && err !== null && "message" in err) {
    const msg = (err as { message?: unknown }).message;
    if (typeof msg === "string" && msg.trim().length > 0) {
      return msg;
    }
  }
  return "Registration failed. Please try again.";
}

/**
 * Custom hook managing user registration, validation, and automatic
 * redirection to the Login page upon successful signup.
 */
export function useRegister(): UseRegisterReturn {
  const navigate = useNavigate();

  const [name, setName] = useState<string>("");
  const [email, setEmail] = useState<string>("");
  const [mobile, setMobile] = useState<string>("");
  const [password, setPassword] = useState<string>("");
  const [confirmPassword, setConfirmPassword] = useState<string>("");
  const [role, setRole] = useState<UserRole>("CUSTOMER");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  const clearError = () => {
    setErrorMsg(null);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    const trimmedName = name.trim();
    const trimmedEmail = email.trim().toLowerCase();
    const trimmedMobile = mobile.trim();

    if (trimmedName.length < 2) {
      setErrorMsg("Please enter your full name.");
      return;
    }

    if (!trimmedEmail || !trimmedEmail.includes("@")) {
      setErrorMsg("Please enter a valid email address.");
      return;
    }

    if (!/^\d{10}$/.test(trimmedMobile)) {
      setErrorMsg("Please enter a valid 10-digit mobile number.");
      return;
    }

    if (password.length < 6) {
      setErrorMsg("Password must be at least 6 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setErrorMsg("Passwords do not match.");
      return;
    }

    setIsSubmitting(true);
    setErrorMsg(null);

    try {
      const result = await registerUser({
        name: trimmedName,
        email: trimmedEmail,
        mobile: trimmedMobile,
        password,
        role,
      });

      // Automatically redirect to the Login page after registration
      navigate(ROUTES.AUTH.LOGIN, {
        replace: true,
        state: {
          registeredEmail: result.user.email,
          successMessage: "Account created! Sign in with your email and password.",
        },
      });
    } catch (err) {
      setErrorMsg(extractErrorMessage(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  return {
    name,
    setName,
    email,
    setEmail,
    mobile,
    setMobile,
    password,
    setPassword,
    confirmPassword,
    setConfirmPassword,
    role,
    setRole,
    errorMsg,
    isSubmitting,
    handleSubmit,
    clearError,
  };
}
