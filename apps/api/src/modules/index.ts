import { Hono } from "hono";
import { authRoute } from "./auth/auth.route";
import { catRoute } from "./cat/cat.route";

export const modules = new Hono().route("/auth", authRoute).route("/cats", catRoute);
