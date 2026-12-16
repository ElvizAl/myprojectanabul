import { createRootRoute, createRoute } from "@tanstack/react-router";
import { MainLayout } from "./layouts/main-layout";
import { RootLayout } from "./layouts/root-layout";

export const rootRoute = createRootRoute({
  component: RootLayout,
});

export const mainLayoutRoute = createRoute({
  getParentRoute: () => rootRoute,
  id: "_main",
  component: MainLayout,
});
