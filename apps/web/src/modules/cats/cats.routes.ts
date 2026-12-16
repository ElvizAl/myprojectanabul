import { createRoute } from "@tanstack/react-router";
import { mainLayoutRoute } from "@/app/base-routes";
import { CatsPage } from "./pages/cats-page";

export const catsRoute = createRoute({
  getParentRoute: () => mainLayoutRoute,
  path: "/cats",
  component: CatsPage,
});
