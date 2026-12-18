import axios from "axios";
import axiosInstance from "../../../infrastructure/api/axiosInstance";
import { handleApiError } from "../../../shared/utils/handleApiError";
import type {
  DisableUserRequest,
  UserStatusResponse,
} from "../types/userAdmin.types";

/**
 * Calls {@code POST /api/v1/admin/users/{id}/disable} (PLATFORM_ADMIN only).
 */
export async function disableUserAccount(
  userId: string,
  request?: DisableUserRequest
): Promise<UserStatusResponse> {
  const trimmedId = userId.trim();

  try {
    const body = request?.status ? { status: request.status } : undefined;
    const response = await axiosInstance.post<UserStatusResponse>(
      `/admin/users/${encodeURIComponent(trimmedId)}/disable`,
      body
    );
    return response.data;
  } catch (error) {
    if (axios.isAxiosError(error) && !error.response) {
      throw {
        message:
          "Backend server is unavailable. Unable to update user status.",
        statusCode: 503,
      };
    }
    throw handleApiError(error);
  }
}
