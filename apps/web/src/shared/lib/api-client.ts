import { create, isAxiosError } from "axios";
import type { AxiosError, InternalAxiosRequestConfig } from "axios";
import {
  type AuthSession,
  clearAccessToken,
  emitAuthCleared,
  getAccessToken,
  setAccessToken,
} from "./auth-storage";

declare module "axios" {
  export interface AxiosRequestConfig {
    retried?: boolean;
    skipAuthRefresh?: boolean;
  }
}

const API_BASE_URL = import.meta.env.VITE_API_URL || "/api";

export const rawClient = create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

export const apiClient = create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

apiClient.interceptors.request.use((config) => {
  const token = getAccessToken();
  if (token && !config.headers.Authorization) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

let refreshPromise: Promise<string> | null = null;

export function refreshAccessToken(): Promise<string> {
  if (!refreshPromise) {
    refreshPromise = rawClient
      .post<{ success: true; data: AuthSession }>("/v1/auth/refresh", {})
      .then((res) => {
        const nextToken = res.data.data.accessToken;
        setAccessToken(nextToken);
        return nextToken;
      })
      .finally(() => {
        refreshPromise = null;
      });
  }

  return refreshPromise;
}

apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalConfig = error.config as InternalAxiosRequestConfig | undefined;

    if (
      error.response?.status === 401 &&
      originalConfig &&
      !originalConfig.retried &&
      !originalConfig.skipAuthRefresh
    ) {
      originalConfig.retried = true;

      try {
        const nextToken = await refreshAccessToken();
        originalConfig.headers.Authorization = `Bearer ${nextToken}`;
        return apiClient(originalConfig);
      } catch (refreshError) {
        clearAccessToken();
        emitAuthCleared();
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  },
);

type ApiErrorBody = {
  message?: string;
  details?: Array<{ field?: string; message?: string }>;
};

export function getApiErrorMessage(error: unknown, fallback: string): string {
  if (isAxiosError<ApiErrorBody>(error)) {
    const data = error.response?.data;
    const firstDetail = data?.details?.[0]?.message;
    if (firstDetail) return firstDetail;
    if (data?.message) return data.message;
  }
  return fallback;
}
