import { Hono } from "hono";
import { authRoute } from "./auth/auth.route";

export const modules = new Hono().route("/auth", authRoute);
