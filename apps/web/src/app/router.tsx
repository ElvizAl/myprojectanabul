import { createRouter } from "@tanstack/react-router";
import { authRouteTree } from "@/modules/auth";
import { catsRoute } from "@/modules/cats";
import { chatRoute } from "@/modules/chat";
import { homeRoute } from "@/modules/home";
import { mainLayoutRoute, rootRoute } from "./base-routes";

const routeTree = rootRoute.addChildren([
  mainLayoutRoute.addChildren([homeRoute, catsRoute]),
  authRouteTree,
  chatRoute,
]);

export const router = createRouter({ routeTree });

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}
