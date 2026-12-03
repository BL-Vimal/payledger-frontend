import axiosInstance from "../../../infrastructure/api/axiosInstance";
import { handleApiError } from "../../../shared/utils/handleApiError";
import type {
  AuthSessionResult,
  SigninRequest,
  SigninResponse,
  SignupRequest,
  SignupResponse,
} from "../types/auth.types";
import { buildAuthUserFromSignin } from "../utils/jwt";

/**
 * Authenticates the user against {@code POST /api/v1/auth/signin} on the backend.
 */
export async function signinUser(
  payload: SigninRequest
): Promise<AuthSessionResult> {
  try {
    const response = await axiosInstance.post<SigninResponse>("/auth/signin", {
      username: payload.username.trim(),
      password: payload.password,
      realm: payload.realm,
    });

    const data = response.data;
    if (!data?.accessToken) {
      throw {
        message: "Sign in succeeded, but no access token was returned.",
        statusCode: 500,
      };
    }

    const user = buildAuthUserFromSignin(
      data.accessToken,
      data.username || payload.username.trim(),
      data.realm || payload.realm
    );

    return {
      user,
      accessToken: data.accessToken,
      refreshToken: data.refreshToken ?? null,
    };
  } catch (error) {
    throw handleApiError(error);
  }
}

/**
 * Registers a customer/merchant against {@code POST /api/v1/auth/signup} on the backend.
 */
export async function signupUser(
  payload: SignupRequest
): Promise<SignupResponse> {
  const cleanPayload: SignupRequest = {
    username: payload.username.trim(),
    email: payload.email.trim().toLowerCase(),
    mobile: payload.mobile.trim(),
    firstName: payload.firstName.trim(),
    lastName: payload.lastName.trim(),
    password: payload.password,
    role: payload.role,
  };

  try {
    const response = await axiosInstance.post<SignupResponse>(
      "/auth/signup",
      cleanPayload
    );
    return response.data;
  } catch (error) {
    throw handleApiError(error);
  }
}
