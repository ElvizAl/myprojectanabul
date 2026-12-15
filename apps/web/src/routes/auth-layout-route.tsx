import { Outlet } from "@tanstack/react-router";
import { AuthLayout } from "../modules/auth/components/auth-layout";

export function AuthLayoutRoute() {
  return (
    <AuthLayout>
      <Outlet />
    </AuthLayout>
  );
}
