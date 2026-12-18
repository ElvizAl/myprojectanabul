import { createRoute, lazyRouteComponent } from "@tanstack/react-router";
import { mainLayoutRoute } from "@/app/base-routes";

export const catsRoute = createRoute({
  getParentRoute: () => mainLayoutRoute,
  path: "/cats",
  component: lazyRouteComponent(() => import("./pages/cats-page"), "CatsPage"),
});
