import { Hono } from "hono";

import {
  answerInteractionSchema,
  chatInteractionParamsSchema,
  AppError,
  chatQuerySchema,
  createChatSchema,
  sendMessageSchema,
  updateChatSchema,
} from "@anvia/shared";
import { idSchema } from "@anvia/shared";
import { authenticate } from "../../shared/middlewares/authenticate.middleware";
import { validate } from "../../shared/middlewares/validate.middleware";
import type { AuthEnv } from "../../shared/types/auth.type";
import { success } from "../../shared/utils/response";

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
  .post("/", validate("json", createChatSchema), () => consultationUnavailable())
  .get("/:id", validate("param", idSchema), (c) => c.notFound())
  .patch("/:id", validate("param", idSchema), validate("json", updateChatSchema), () =>
    consultationUnavailable(),
  )
  .delete("/:id", validate("param", idSchema), () => consultationUnavailable())
  .get("/:id/messages", validate("param", idSchema), (c) => c.notFound())

  .post(
    "/:id/messages",
    validate("param", idSchema),
    validate("json", sendMessageSchema),
    consultationUnavailable,
  )

  .get("/:id/interactions/pending", validate("param", idSchema), (c) => c.json(success(null)))

  .post(
    "/:id/interactions/:interactionId",
    validate("param", chatInteractionParamsSchema),
    validate("json", answerInteractionSchema),
    consultationUnavailable,
  );
