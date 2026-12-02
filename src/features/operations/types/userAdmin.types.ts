export type DisableUserStatus = "FROZEN" | "CLOSED";

/** Mirrors backend {@code com.bridgelabz.payledger.dto.DisableUserRequest}. */
export interface DisableUserRequest {
  status?: DisableUserStatus;
}

/** Mirrors backend {@code com.bridgelabz.payledger.dto.UserStatusResponse}. */
export interface UserStatusResponse {
  id: number;
  keycloakUserId: string;
  username: string;
  realm: string;
  role: string;
  status: string;
  keycloakEnabled: boolean;
  updatedAt: string;
  message: string;
}
