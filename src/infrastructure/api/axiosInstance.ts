import axios from "axios";
import env from "../../app/config/env";

const axiosInstance = axios.create({
  baseURL: env.apiBaseUrl,
  timeout: 10000,
  headers: {
    "Content-Type": "application/json",
  },
});

const PUBLIC_AUTH_PATHS = [
  "/auth/signin",
  "/auth/signup",
  "/auth/login",
  "/auth/register",
];

axiosInstance.interceptors.request.use((config) => {
  const requestUrl = config.url ?? "";
  const isPublicAuth = PUBLIC_AUTH_PATHS.some((path) =>
    requestUrl.startsWith(path)
  );

  if (!isPublicAuth && typeof window !== "undefined") {
    const token = localStorage.getItem("payledger-auth-token");
    if (token && token !== "undefined" && token !== "null") {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
});

export default axiosInstance;