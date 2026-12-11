import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { ROUTES } from "../../../app/router/routes";
import type { CustomerSignupRole } from "../../../shared/types/auth";
import { signupUser } from "../api/auth.api";

export interface UseRegisterReturn {
  firstName: string;
  setFirstName: (value: string) => void;
  lastName: string;
  setLastName: (value: string) => void;
  username: string;
  setUsername: (value: string) => void;
  email: string;
  setEmail: (value: string) => void;
  mobile: string;
  setMobile: (value: string) => void;
  password: string;
  setPassword: (value: string) => void;
  confirmPassword: string;
  setConfirmPassword: (value: string) => void;
  role: CustomerSignupRole;
  setRole: (role: CustomerSignupRole) => void;
  errorMsg: string | null;
  isSubmitting: boolean;
  handleSubmit: (e: FormEvent) => Promise<void>;
  clearError: () => void;
}

const MOBILE_REGEX = /^[6-9][0-9]{9}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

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
 * Custom hook managing customer/merchant signup validation matching
 * backend {@code SignupRequest} constraints and automatic redirect to Sign In.
 */
export function useRegister(): UseRegisterReturn {
  const navigate = useNavigate();

  const [firstName, setFirstName] = useState<string>("");
  const [lastName, setLastName] = useState<string>("");
  const [username, setUsername] = useState<string>("");
  const [email, setEmail] = useState<string>("");
  const [mobile, setMobile] = useState<string>("");
  const [password, setPassword] = useState<string>("");
  const [confirmPassword, setConfirmPassword] = useState<string>("");
  const [role, setRole] = useState<CustomerSignupRole>("CUSTOMER");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  const clearError = () => {
    setErrorMsg(null);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    const cleanFirst = firstName.trim();
    const cleanLast = lastName.trim();
    const cleanUsername = username.trim();
    const cleanEmail = email.trim().toLowerCase();
    const cleanMobile = mobile.trim();

    if (!cleanFirst || cleanFirst.length > 100) {
      setErrorMsg("First name is required (max 100 characters).");
      return;
    }

    if (!cleanLast || cleanLast.length > 100) {
      setErrorMsg("Last name is required (max 100 characters).");
      return;
    }

    if (cleanUsername.length < 3 || cleanUsername.length > 64) {
      setErrorMsg("Username must be between 3 and 64 characters.");
      return;
    }

    if (!EMAIL_REGEX.test(cleanEmail)) {
      setErrorMsg("Please enter a valid email address.");
      return;
    }

    if (!MOBILE_REGEX.test(cleanMobile)) {
      setErrorMsg("Mobile must be 10 digits and start with 6, 7, 8 or 9.");
      return;
    }

    if (password.length < 8 || password.length > 128) {
      setErrorMsg("Password must be between 8 and 128 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setErrorMsg("Passwords do not match.");
      return;
    }

    setIsSubmitting(true);
    setErrorMsg(null);

    try {
      const result = await signupUser({
        firstName: cleanFirst,
        lastName: cleanLast,
        username: cleanUsername,
        email: cleanEmail,
        mobile: cleanMobile,
        password,
        role,
      });

      navigate(ROUTES.AUTH.LOGIN, {
        replace: true,
        state: {
          registeredUsername: result.username,
          successMessage:
            "Account created! Sign in with your username and password.",
        },
      });
    } catch (err) {
      setErrorMsg(extractErrorMessage(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  return {
    firstName,
    setFirstName,
    lastName,
    setLastName,
    username,
    setUsername,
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
