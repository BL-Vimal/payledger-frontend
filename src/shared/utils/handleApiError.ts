import axios from "axios";
import type { ApiError } from "../types/api";

export function handleApiError(error: unknown): ApiError {
  if (axios.isAxiosError(error)) {
    return {
      message:
        error.response?.data?.message ||
        error.message ||
        "Something went wrong",
      statusCode: error.response?.status,
      errors: error.response?.data?.errors,
    };
  }

  return {
    message:
      error instanceof Error
        ? error.message
        : "Something went wrong",
  };
}