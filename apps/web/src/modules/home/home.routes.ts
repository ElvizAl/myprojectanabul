import { createRoute } from "@tanstack/react-router";
import { mainLayoutRoute } from "@/app/base-routes";
import { HomePage } from "./pages/home-page";

export const homeRoute = createRoute({
  getParentRoute: () => mainLayoutRoute,
  path: "/",
  component: HomePage,
});
