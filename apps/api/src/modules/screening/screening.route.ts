import { Hono } from "hono";

import { screeningChatParamsSchema, screeningQuerySchema } from "./screening.schema";
import { idSchema } from "@anvia/shared";
import { authenticate } from "../../shared/middlewares/authenticate.middleware";
import { validate } from "../../shared/middlewares/validate.middleware";
import type { AuthEnv } from "../../shared/types/auth.type";
import { success } from "../../shared/utils/response";

export const screeningRoute = new Hono<AuthEnv>()
  .use("*", authenticate)

  .get("/", validate("query", screeningQuerySchema), (c) => {
    const { page, limit } = c.req.valid("query");
    return c.json(success({ items: [], meta: { page, limit, total: 0, totalPages: 0 } }));
  })
  .get("/chat/:chatId", validate("param", screeningChatParamsSchema), (c) => c.notFound())
  .get("/:id", validate("param", idSchema), (c) => c.notFound());
