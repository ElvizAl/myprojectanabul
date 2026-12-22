import { Hono } from "hono";

import { getChatProcessor, consultationUnavailable } from "@anvia/infra/queue/processor";
import { chatJobService } from "@anvia/infra/queue/chat-job.service";
import {
  answerInteractionSchema,
  chatInteractionParamsSchema,
  chatJobParamsSchema,
  chatJobStreamQuerySchema,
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
import { createChatSSE } from "../../shared/utils/sse";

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
    async (c) => {
      const { id } = c.req.valid("param");
      const { message } = c.req.valid("json");
      const queued = await chatJobService.enqueueMessage(c.get("user").id, id, message);

      return c.json(
        success({
          jobId: queued.jobId,
          chatId: queued.chatId,
          kind: queued.kind,
          status: queued.status,
        }),
        202,
      );
    },
  )

  .post(
    "/:id/messages/stream",
    validate("param", idSchema),
    validate("json", sendMessageSchema),
    async (c) => {
      const userId = c.get("user").id;
      const { id } = c.req.valid("param");
      const { message } = c.req.valid("json");
      if (!getChatProcessor()) {
        return createChatSSE(c);
      }
      const queued = await chatJobService.enqueueMessage(userId, id, message);

      return createChatSSE(c, { jobId: queued.jobId });
    },
  )

  .get("/:id/interactions/pending", validate("param", idSchema), (c) => c.json(success(null)))

  .post(
    "/:id/interactions/:interactionId",
    validate("param", chatInteractionParamsSchema),
    validate("json", answerInteractionSchema),
    async (c) => {
      const { id, interactionId } = c.req.valid("param");
      const queued = await chatJobService.enqueueInteraction(
        c.get("user").id,
        id,
        interactionId,
        c.req.valid("json"),
      );

      return c.json(
        success({
          jobId: queued.jobId,
          chatId: queued.chatId,
          kind: queued.kind,
          interactionId: queued.interactionId,
          status: queued.status,
        }),
        202,
      );
    },
  )

  .post(
    "/:id/interactions/:interactionId/stream",
    validate("param", chatInteractionParamsSchema),
    validate("json", answerInteractionSchema),
    async (c) => {
      const userId = c.get("user").id;
      const { id, interactionId } = c.req.valid("param");
      const input = c.req.valid("json");
      if (!getChatProcessor()) {
        return createChatSSE(c);
      }
      const queued = await chatJobService.enqueueInteraction(userId, id, interactionId, input);

      return createChatSSE(c, { jobId: queued.jobId });
    },
  )

  .post("/:id/jobs/:jobId/cancel", validate("param", chatJobParamsSchema), async (c) => {
    const { id, jobId } = c.req.valid("param");
    await chatJobService.cancel(c.get("user").id, id, jobId);
    return c.json(success(null), 202);
  })
  .get("/:id/jobs/:jobId", validate("param", chatJobParamsSchema), async (c) => {
    const { id, jobId } = c.req.valid("param");
    const jobStatus = await chatJobService.getJobStatus(c.get("user").id, id, jobId);
    return c.json(success(jobStatus));
  })

  .get(
    "/:id/jobs/:jobId/stream",
    validate("param", chatJobParamsSchema),
    validate("query", chatJobStreamQuerySchema),
    async (c) => {
      const { id, jobId } = c.req.valid("param");
      await chatJobService.assertJobAccess(c.get("user").id, id, jobId);
      const afterId = c.req.header("last-event-id") ?? c.req.valid("query").after;
      return createChatSSE(c, { jobId, afterId });
    },
  );
