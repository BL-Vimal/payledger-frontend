import { useState, type FormEvent } from "react";
import { disableUserAccount } from "../api/userAdmin.api";
import type {
  DisableUserStatus,
  UserStatusResponse,
} from "../types/userAdmin.types";

export interface UseDisableUserReturn {
  userIdInput: string;
  setUserIdInput: (value: string) => void;
  status: DisableUserStatus;
  setStatus: (value: DisableUserStatus) => void;
  isSubmitting: boolean;
  errorMsg: string | null;
  result: UserStatusResponse | null;
  handleSubmit: (e: FormEvent) => Promise<void>;
  clearFeedback: () => void;
}

function extractErrorMessage(err: unknown): string {
  if (typeof err === "object" && err !== null && "message" in err) {
    const msg = (err as { message?: unknown }).message;
    if (typeof msg === "string" && msg.trim().length > 0) {
      return msg;
    }
  }
  return "Could not disable user. Check your permissions and user ID.";
}

/**
 * Custom hook wrapping {@code POST /api/v1/admin/users/{id}/disable}.
 */
export function useDisableUser(): UseDisableUserReturn {
  const [userIdInput, setUserIdInput] = useState<string>("");
  const [status, setStatus] = useState<DisableUserStatus>("FROZEN");
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<UserStatusResponse | null>(null);

  const clearFeedback = () => {
    setErrorMsg(null);
    setResult(null);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    const trimmed = userIdInput.trim();
    if (!trimmed) {
      setErrorMsg("Enter a numeric user ID or Keycloak user ID.");
      return;
    }

    setIsSubmitting(true);
    setErrorMsg(null);
    setResult(null);

    try {
      const response = await disableUserAccount(trimmed, { status });
      setResult(response);
      setUserIdInput("");
    } catch (err) {
      setErrorMsg(extractErrorMessage(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  return {
    userIdInput,
    setUserIdInput,
    status,
    setStatus,
    isSubmitting,
    errorMsg,
    result,
    handleSubmit,
    clearFeedback,
  };
}
