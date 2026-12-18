import { createRoute, lazyRouteComponent } from "@tanstack/react-router";
import { rootRoute } from "@/app/base-routes";
import { AuthLayout } from "./components/auth-layout";

export const authLayoutRoute = createRoute({
  getParentRoute: () => rootRoute,
  id: "_auth",
  component: AuthLayout,
});

export const loginRoute = createRoute({
  getParentRoute: () => authLayoutRoute,
  path: "/login",
  component: lazyRouteComponent(() => import("./pages/login-page"), "LoginPage"),
});

export const registerRoute = createRoute({
  getParentRoute: () => authLayoutRoute,
  path: "/register",
  component: lazyRouteComponent(() => import("./pages/register-page"), "RegisterPage"),
});

export const authRouteTree = authLayoutRoute.addChildren([loginRoute, registerRoute]);
