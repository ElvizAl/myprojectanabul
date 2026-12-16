import {
  idSchema,
  loginSchema,
  paginationSchema,
  refreshSchema,
  registerSchema,
} from "@anvia/shared";
import { Hono } from "hono";
import { AppError } from "../../shared/errors/app.error";
import { authenticate } from "../../shared/middlewares/authenticate.middleware";
import { rateLimit } from "../../shared/middlewares/rate-limit.middleware";
import { validate } from "../../shared/middlewares/validate.middleware";
import type { AuthEnv } from "../../shared/types/auth.type";
import { getClientIp } from "../../shared/utils/client-ip";
import { success } from "../../shared/utils/response";
import { clearRefreshCookie, getRefreshCookie, setRefreshCookie } from "./auth-cookie";
import { authService } from "./auth.service";

export const authRoute = new Hono<AuthEnv>()

  .use("*", async (c, next) => {
    c.header("Cache-Control", "no-store");
    await next();
  })

  // REGISTER
  .post(
    "/register",
    rateLimit({
      limit: 5,
      windowMs: 15 * 60_000,
    }),
    validate("json", registerSchema),
    async (c) => {
      const input = c.req.valid("json");
      const user = await authService.register(input);

      return c.json(success(user), 201);
    },
  )

  // LOGIN
  .post(
    "/login",
    rateLimit({
      limit: 5,
      windowMs: 60_000,
    }),
    validate("json", loginSchema),
    async (c) => {
      const input = c.req.valid("json");
      const tokens = await authService.login(input, {
        ipAddress: getClientIp(c),
        userAgent: c.req.header("User-Agent")?.slice(0, 512),
      });

      setRefreshCookie(c, tokens.refreshToken);

      if (input.platform === "web") {
        return c.json(
          success({
            accessToken: tokens.accessToken,
            tokenType: tokens.tokenType,
            expiresIn: tokens.expiresIn,
          }),
        );
      }

      return c.json(success(tokens));
    },
  )

  // REFRESH
  .post(
    "/refresh",
    rateLimit({
      limit: 20,
      windowMs: 60_000,
    }),
    async (c) => {
      const cookieToken = getRefreshCookie(c);
      let rawRefreshToken = cookieToken;

      if (!rawRefreshToken) {
        const body = await c.req.json<{ refreshToken?: unknown }>().catch(() => null);
        if (body && typeof body.refreshToken === "string") {
          rawRefreshToken = body.refreshToken;
        }
      }

      const parsed = refreshSchema.safeParse({ refreshToken: rawRefreshToken });
      if (!parsed.success) {
        if (cookieToken) {
          clearRefreshCookie(c);
        }
        throw new AppError("Invalid or expired refresh token", 401);
      }

      try {
        const tokens = await authService.refresh(parsed.data);
        setRefreshCookie(c, tokens.refreshToken);

        if (cookieToken) {
          return c.json(
            success({
              accessToken: tokens.accessToken,
              tokenType: tokens.tokenType,
              expiresIn: tokens.expiresIn,
            }),
          );
        }

        return c.json(success(tokens));
      } catch (error) {
        if (error instanceof AppError && error.statusCode === 401) {
          clearRefreshCookie(c);
        }
        throw error;
      }
    },
  )

  // LOGOUT
  .post("/logout", async (c) => {
    const cookieToken = getRefreshCookie(c);
    let rawRefreshToken = cookieToken;

    if (!rawRefreshToken) {
      const body = await c.req.json<{ refreshToken?: unknown }>().catch(() => null);
      if (body && typeof body.refreshToken === "string") {
        rawRefreshToken = body.refreshToken;
      }
    }

    const parsed = refreshSchema.safeParse({ refreshToken: rawRefreshToken });
    if (parsed.success) {
      await authService.logout(parsed.data);
    }

    clearRefreshCookie(c);
    return c.json(success(null));
  })

  // LOGOUT ALL
  .post("/logout-all", authenticate, async (c) => {
    const { id } = c.get("user");

    await authService.logoutAll(id);
    clearRefreshCookie(c);

    return c.json(success(null));
  })

  // ACTIVE SESSIONS
  .get("/sessions", authenticate, async (c) => {
    const { id, sessionId } = c.get("user");
    const sessions = await authService.sessions(id);

    return c.json(
      success(
        sessions.map((session) => ({
          ...session,
          current: session.id === sessionId,
        })),
      ),
    );
  })

  .delete("/sessions/:id", authenticate, validate("param", idSchema), async (c) => {
    const { id } = c.req.valid("param");
    await authService.revokeSession(c.get("user").id, id);
    return c.json(success(null));
  })

  .get("/login-history", authenticate, validate("query", paginationSchema), async (c) => {
    const history = await authService.loginHistory(c.get("user").id, c.req.valid("query"));
    return c.json(success(history));
  })

  // CURRENT USER
  .get("/me", authenticate, async (c) => {
    const { id } = c.get("user");
    const user = await authService.me(id);

    return c.json(success(user));
  });
