import { Hono } from "hono";
import { secureHeaders } from "hono/secure-headers";
import { modules } from "./modules";
import { errorHandler } from "./shared/errors/error.handler";
import { rateLimit } from "./shared/middlewares/rate-limit.middleware";
import { failure, success } from "./shared/utils/response";

export const app = new Hono();

app.use("*", secureHeaders());

app.use("/v1/*", async (c, next) => {
  c.header("Cache-Control", "no-store");
  await next();
});

app.use(
  "/v1/*",
  rateLimit({
    limit: 100,
    windowMs: 60_000,
  }),
);

app.onError(errorHandler);

app.notFound((c) => {
  return c.json(failure("Route not found"), 404);
});

app.get("/", (c) => c.json({ name: "@anvia/api", status: "ok" }));

app.get("/health", (c) => c.json(success({ status: "ok" })));

app.route("/v1", modules);

export type AppType = typeof app;
