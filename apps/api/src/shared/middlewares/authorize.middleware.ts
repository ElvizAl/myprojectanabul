import type { Role } from "@anvia/db";
import { createMiddleware } from "hono/factory";
import { AppError } from "../errors/app.error";
import type { AuthEnv } from "../types/auth.type";

export const authorize = (...roles: Role[]) => {
  return createMiddleware<AuthEnv>(async (c, next) => {
    const user = c.get("user");

    if (!user) {
      throw new AppError("Unauthorized", 401);
    }

    if (!roles.includes(user.role)) {
      throw new AppError("Forbidden", 403);
    }

    await next();
  });
};
