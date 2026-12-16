import type { LoginInput, RegisterInput } from "@anvia/shared";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { isAxiosError } from "axios";
import { refreshAccessToken } from "@/shared/lib/api-client";
import { clearAccessToken, getAccessToken, setAccessToken } from "@/shared/lib/auth-storage";
import { authApi, type AuthUser } from "../api/auth.api";

export const authKeys = {
  all: ["auth"] as const,
  me: ["auth", "me"] as const,
};

export function useCurrentUser() {
  return useQuery<AuthUser | null>({
    queryKey: authKeys.me,
    staleTime: 5 * 60_000,
    queryFn: async () => {
      try {
        if (!getAccessToken()) {
          await refreshAccessToken();
        }
        return await authApi.me();
      } catch (error) {
        if (isAxiosError(error) && error.response?.status === 401) {
          clearAccessToken();
          return null;
        }
        throw error;
      }
    },
  });
}

export function useLoginMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: LoginInput) => {
      const session = await authApi.login({ ...input, platform: "web" });
      setAccessToken(session.accessToken);
      return queryClient.fetchQuery({
        queryKey: authKeys.me,
        queryFn: authApi.me,
      });
    },
  });
}

export function useRegisterMutation() {
  return useMutation({
    mutationFn: (input: RegisterInput) => authApi.register(input),
  });
}

export function useLogoutMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      try {
        await authApi.logout();
      } catch {
        // Always clear client session even if server logout fails.
      } finally {
        clearAccessToken();
        queryClient.setQueryData(authKeys.me, null);
        queryClient.removeQueries({ predicate: (query) => query.queryKey[0] !== "auth" });
      }
    },
  });
}
