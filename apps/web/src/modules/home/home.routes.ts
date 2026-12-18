import { createRoute, lazyRouteComponent } from "@tanstack/react-router";
import { mainLayoutRoute } from "@/app/base-routes";

export const homeRoute = createRoute({
  getParentRoute: () => mainLayoutRoute,
  path: "/",
  component: lazyRouteComponent(() => import("./pages/home-page"), "HomePage"),
});
