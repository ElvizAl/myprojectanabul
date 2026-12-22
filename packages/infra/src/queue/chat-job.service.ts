import { requestCancellation } from "./chat-stream.store";
import { requireChatProcessor } from "./processor";
import { assertNoActiveChatJob, getChatQueue, type ChatJobProgress } from "./chat.queue";
import { parseSafeJobError } from "../streaming/stream.errors";
import { withChatLock, releaseActiveChatJob, setActiveChatJob } from "../lib/chat-lock";
import type { AnswerInteractionInput } from "@anvia/shared";
import { AppError } from "@anvia/shared";

type PublicJobStatus = "QUEUED" | "PROCESSING" | "COMPLETED" | "FAILED";

const mapBullStateToPublicStatus = (state: string): PublicJobStatus => {
  switch (state) {
    case "completed":
      return "COMPLETED";
    case "failed":
      return "FAILED";
    case "active":
      return "PROCESSING";
    default:
      return "QUEUED";
  }
};

const isProgressObject = (value: unknown): value is ChatJobProgress =>
  typeof value === "object" &&
  value !== null &&
  !Array.isArray(value) &&
  "stage" in value &&
  "message" in value;

export const chatJobService = {
  async enqueueMessage(userId: string, chatId: string, message: string) {
    const trimmed = message.trim();
    if (!trimmed) {
      throw new AppError("Invalid message", 400);
    }

    requireChatProcessor();
    const jobId = await withChatLock(chatId, async () => {
      await assertNoActiveChatJob(chatId);
      const reservedJobId = crypto.randomUUID();
      await setActiveChatJob(chatId, reservedJobId);
      return reservedJobId;
    });

    try {
      await getChatQueue().add(
        "send-message",
        {
          kind: "MESSAGE",
          userId,
          chatId,
          message: trimmed,
        },
        { jobId },
      );
    } catch {
      await releaseActiveChatJob(chatId, jobId).catch(() => undefined);
      throw new AppError("Failed to enqueue chat job", 503);
    }

    return {
      mode: "QUEUED" as const,
      jobId,
      chatId,
      kind: "MESSAGE" as const,
      status: "QUEUED" as const,
    };
  },

  async enqueueInteraction(
    userId: string,
    chatId: string,
    interactionId: string,
    input: AnswerInteractionInput,
  ) {
    requireChatProcessor();
    const jobId = await withChatLock(chatId, async () => {
      await assertNoActiveChatJob(chatId);
      const reservedJobId = crypto.randomUUID();
      await setActiveChatJob(chatId, reservedJobId);

      return reservedJobId;
    });
    try {
      await getChatQueue().add(
        "answer-interaction",
        {
          kind: "INTERACTION",
          userId,
          chatId,
          interactionId,
          input,
        },
        { jobId },
      );
    } catch {
      await releaseActiveChatJob(chatId, jobId).catch(() => undefined);
      throw new AppError("Failed to enqueue chat job", 503);
    }

    return {
      mode: "QUEUED" as const,
      jobId,
      chatId,
      kind: "INTERACTION" as const,
      interactionId,
      status: "QUEUED" as const,
    };
  },

  async assertJobAccess(userId: string, chatId: string, jobId: string) {
    const job = await getChatQueue().getJob(jobId);
    if (!job || job.data.userId !== userId || job.data.chatId !== chatId) {
      throw new AppError("Chat job not found", 404);
    }

    return job;
  },

  async cancel(userId: string, chatId: string, jobId: string) {
    const job = await this.assertJobAccess(userId, chatId, jobId);
    if (job.data.kind !== "MESSAGE") throw new AppError("Cannot interrupt an interaction", 409);
    await requestCancellation(jobId);
  },
  async getJobStatus(userId: string, chatId: string, jobId: string) {
    const job = await this.assertJobAccess(userId, chatId, jobId);
    const state = await job.getState();
    const status = mapBullStateToPublicStatus(state);

    return {
      jobId,
      chatId,
      kind: job.data.kind,
      ...(job.data.kind === "INTERACTION" ? { interactionId: job.data.interactionId } : {}),
      status,
      outcomeStatus: state === "completed" ? (job.returnvalue?.status ?? null) : null,
      progress: isProgressObject(job.progress) ? job.progress : null,
      result: state === "completed" ? (job.returnvalue?.outcome ?? null) : null,
      error: state === "failed" ? parseSafeJobError(job.failedReason) : null,
      createdAt: new Date(job.timestamp).toISOString(),
      startedAt: job.processedOn ? new Date(job.processedOn).toISOString() : null,
      finishedAt: job.finishedOn ? new Date(job.finishedOn).toISOString() : null,
    };
  },
};
