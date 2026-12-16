import { QueryClientProvider } from "@tanstack/react-query";
import { RouterProvider } from "@tanstack/react-router";
import { useEffect } from "react";
import { authKeys } from "@/modules/auth";
import { onAuthCleared } from "@/shared/lib/auth-storage";
import { queryClient } from "./query-client";
import { router } from "./router";

export function App() {
  useEffect(() => {
    return onAuthCleared(() => {
      queryClient.setQueryData(authKeys.me, null);
    });
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  );
}
