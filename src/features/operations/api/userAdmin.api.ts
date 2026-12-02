import axios from "axios";
import axiosInstance from "../../../infrastructure/api/axiosInstance";
import { handleApiError } from "../../../shared/utils/handleApiError";
import type {
  DisableUserRequest,
  UserStatusResponse,
} from "../types/userAdmin.types";

const USE_MOCK_DATA = import.meta.env.VITE_USE_MOCKS === "true";

function isOfflineNetworkError(error: unknown): boolean {
  if (!axios.isAxiosError(error)) {
    return false;
  }
  return !error.response;
}

/**
 * Calls {@code POST /api/v1/admin/users/{id}/disable} (PLATFORM_ADMIN only).
 * Falls back to a simulated status update if the backend is offline.
 */
export async function disableUserAccount(
  userId: string,
  request?: DisableUserRequest
): Promise<UserStatusResponse> {
  const trimmedId = userId.trim();

  if (!USE_MOCK_DATA) {
    try {
      const body = request?.status ? { status: request.status } : undefined;
      const response = await axiosInstance.post<UserStatusResponse>(
        `/admin/users/${encodeURIComponent(trimmedId)}/disable`,
        body
      );
      return response.data;
    } catch (error) {
      if (!isOfflineNetworkError(error)) {
        throw handleApiError(error);
      }
    }
  }

  const nextStatus = request?.status ?? "FROZEN";
  return {
    id: Number.parseInt(trimmedId, 10) || 0,
    keycloakUserId: trimmedId,
    username: trimmedId,
    realm: "payledger-customer",
    role: "CUSTOMER",
    status: nextStatus,
    keycloakEnabled: false,
    updatedAt: new Date().toISOString(),
    message: `User ${trimmedId} marked ${nextStatus} (offline mock mode).`,
  };
}
