import { Hono } from "hono";

import { z } from "zod";
import { AppError, idSchema, paginationSchema } from "@anvia/shared";
import { authenticate } from "../../shared/middlewares/authenticate.middleware";
import { validate } from "../../shared/middlewares/validate.middleware";
import type { AuthEnv } from "../../shared/types/auth.type";
import { success } from "../../shared/utils/response";

const chatQuerySchema = paginationSchema.extend({
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

function consultationUnavailable(): never {
  throw new AppError("Layanan konsultasi belum tersedia.", 503);
}

export const chatRoute = new Hono<AuthEnv>()
  .use("*", authenticate)

  // No persistent conversations. Keep the sidebar and unavailable state usable.
  .get("/", validate("query", chatQuerySchema), (c) => {
    const { page, limit } = c.req.valid("query");
    return c.json(success({ items: [], meta: { page, limit, total: 0, totalPages: 0 } }));
  })
  .post("/", consultationUnavailable)
  .get("/:id", validate("param", idSchema), (c) => c.notFound())
  .patch("/:id", validate("param", idSchema), consultationUnavailable)
  .delete("/:id", validate("param", idSchema), consultationUnavailable)
  .get("/:id/messages", validate("param", idSchema), (c) => c.notFound())
  .post("/:id/messages", validate("param", idSchema), consultationUnavailable)
  .get("/:id/interactions/pending", validate("param", idSchema), (c) => c.json(success(null)))
  .post("/:id/interactions/:interactionId", validate("param", idSchema), consultationUnavailable);
