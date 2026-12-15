import {
  createRootRoute,
  createRoute,
  createRouter,
} from "@tanstack/react-router";
import { RootLayout } from "./routes/__root";
import { AuthLayoutRoute } from "./routes/auth-layout-route";
import { CatsPage } from "./routes/cats";
import { ChatRoute } from "./routes/chat";
import { HomeLayout } from "./routes/home-layout";
import { HomePage } from "./routes/index";
import { LoginPage } from "./routes/login";
import { RegisterPage } from "./routes/register";

const rootRoute = createRootRoute({
  component: RootLayout,
});

const homeLayoutRoute = createRoute({
  getParentRoute: () => rootRoute,
  id: "_home",
  component: HomeLayout,
});

const indexRoute = createRoute({
  getParentRoute: () => homeLayoutRoute,
  path: "/",
  component: HomePage,
});

const catsRoute = createRoute({
  getParentRoute: () => homeLayoutRoute,
  path: "/cats",
  component: CatsPage,
});

const authLayoutRoute = createRoute({
  getParentRoute: () => rootRoute,
  id: "_auth",
  component: AuthLayoutRoute,
});

const loginRoute = createRoute({
  getParentRoute: () => authLayoutRoute,
  path: "/login",
  component: LoginPage,
});

const registerRoute = createRoute({
  getParentRoute: () => authLayoutRoute,
  path: "/register",
  component: RegisterPage,
});

const chatRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/chat",
  component: ChatRoute,
});

const routeTree = rootRoute.addChildren([
  homeLayoutRoute.addChildren([indexRoute, catsRoute]),
  authLayoutRoute.addChildren([loginRoute, registerRoute]),
  chatRoute,
]);

export const router = createRouter({ routeTree });

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}
