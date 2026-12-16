import { createRoute } from "@tanstack/react-router";
import { rootRoute } from "@/app/base-routes";
import { AuthLayout } from "./components/auth-layout";
import { LoginPage } from "./pages/login-page";
import { RegisterPage } from "./pages/register-page";

export const authLayoutRoute = createRoute({
  getParentRoute: () => rootRoute,
  id: "_auth",
  component: AuthLayout,
});

export const loginRoute = createRoute({
  getParentRoute: () => authLayoutRoute,
  path: "/login",
  component: LoginPage,
});

export const registerRoute = createRoute({
  getParentRoute: () => authLayoutRoute,
  path: "/register",
  component: RegisterPage,
});

export const authRouteTree = authLayoutRoute.addChildren([loginRoute, registerRoute]);
