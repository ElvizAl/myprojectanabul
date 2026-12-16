import type { LoginInput, RegisterInput } from "@anvia/shared";
import { apiClient, rawClient } from "@/shared/lib/api-client";
import type { AuthSession } from "@/shared/lib/auth-storage";

export type AuthUser = {
  id: string;
  name: string;
  email: string;
  role: "USER" | "ADMIN";
  createdAt: string;
  updatedAt: string;
};

type ApiSuccess<T> = {
  success: true;
  data: T;
};

export const authApi = {
  async register(input: RegisterInput): Promise<AuthUser> {
    const res = await apiClient.post<ApiSuccess<AuthUser>>("/v1/auth/register", input, {
      skipAuthRefresh: true,
    });
    return res.data.data;
  },

  async login(input: LoginInput): Promise<AuthSession> {
    const res = await apiClient.post<ApiSuccess<AuthSession>>("/v1/auth/login", input, {
      skipAuthRefresh: true,
    });
    return res.data.data;
  },

  async refresh(): Promise<AuthSession> {
    const res = await rawClient.post<ApiSuccess<AuthSession>>("/v1/auth/refresh", {});
    return res.data.data;
  },

  async logout(): Promise<void> {
    await apiClient.post(
      "/v1/auth/logout",
      {},
      {
        skipAuthRefresh: true,
      },
    );
  },

  async me(): Promise<AuthUser> {
    const res = await apiClient.get<ApiSuccess<AuthUser>>("/v1/auth/me");
    return res.data.data;
  },
};
