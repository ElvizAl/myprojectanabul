import { Worker, type Job } from "bullmq";

import {
  isCancellationRequested,
  hasJobStreamEnded,
  publishJobStreamEvent,
} from "@anvia/infra/queue/chat-stream.store";
import type { ChatJobData, ChatJobProgress, ChatJobResult } from "@anvia/infra/queue/chat.queue";
import {
  mapStreamError,
  parseSafeJobError,
  serializeSafeJobError,
} from "@anvia/infra/streaming/stream.errors";
import { emitOutcome } from "@anvia/infra/streaming/stream.events";
import type { ChatStreamEvent, StreamEmitter } from "@anvia/shared";
import { env } from "@anvia/env";
import { queueConfig } from "@anvia/infra/config/queue";
import { releaseActiveChatJob } from "@anvia/infra/lib/chat-lock";
import {
  closeRedis,
  closeRedisClient,
  createBlockingRedisConnection,
} from "@anvia/infra/lib/redis";
import { getChatProcessor, requireChatProcessor } from "@anvia/infra/queue/processor";
import { AppError } from "@anvia/shared";

const toJobProgress = (event: ChatStreamEvent): ChatJobProgress | null => {
  const updatedAt = new Date().toISOString();

  if (event.type === "run_start")
    return { stage: event.type, message: "Memulai pemrosesan konsultasi...", updatedAt };
  if (!("message" in event) || event.type === "error") return null;
  return {
    stage: event.type,
    message: event.message,
    updatedAt,
    ...("tool" in event ? { tool: event.tool } : {}),
  };
};

const processJob = async (job: Job<ChatJobData, ChatJobResult>): Promise<ChatJobResult> => {
  const jobId = job.id;
  if (!jobId) {
    throw new Error(serializeSafeJobError(mapStreamError(new Error("Missing job ID"))));
  }

  const controller = new AbortController();
  let timer: ReturnType<typeof setInterval> | undefined;
  let checking = false;
  async function checkCancellation() {
    if (checking || controller.signal.aborted) return;
    checking = true;
    try {
      if (await isCancellationRequested(jobId!)) controller.abort();
    } finally {
      checking = false;
    }
  }

  const emit: StreamEmitter = async (event) => {
    await publishJobStreamEvent(jobId, event);

    const progress = toJobProgress(event);
    if (progress) {
      await job.updateProgress(progress).catch(() => undefined);
    }
  };

  try {
    await emit({ type: "run_start" });

    if (job.data.kind === "MESSAGE") {
      await checkCancellation();
      controller.signal.throwIfAborted();
      timer = setInterval(() => void checkCancellation().catch(() => undefined), 750);
    }
    const outcome = await requireChatProcessor()(job.data, { signal: controller.signal, emit });
    clearInterval(timer);
    const status = await emitOutcome(outcome, emit);
    await releaseActiveChatJob(job.data.chatId, jobId).catch(() => undefined);
    await emit({ type: "run_end", status });

    return { status, outcome };
  } catch (error) {
    if (controller.signal.aborted) {
      await releaseActiveChatJob(job.data.chatId, jobId).catch(() => undefined);
      await emit({ type: "run_end", status: "CANCELLED" });
      return { status: "CANCELLED", outcome: null };
    }
    console.error("[Chat Worker Job Failed]", {
      jobId,
      chatId: job.data.chatId,
      kind: job.data.kind,
      name: error instanceof Error ? error.name : "UnknownError",
      ...(error instanceof AppError ? { statusCode: error.statusCode } : {}),
    });

    const mapped = mapStreamError(error);

    try {
      await emit({
        type: "error",
        code: mapped.code,
        message: mapped.message,
      });
      await emit({ type: "run_end", status: "FAILED" });
    } catch {
      // Best-effort failure stream publication.
    }

    throw new Error(serializeSafeJobError(mapped), { cause: error });
  } finally {
    clearInterval(timer);
    await releaseActiveChatJob(job.data.chatId, jobId).catch(() => undefined);
  }
};

if (!getChatProcessor()) {
  console.log("[Worker] Idle: no consultation processor configured.");
  // Keep the container available without connecting to Redis or consuming old jobs.
  const idle = setInterval(() => {}, 60_000);
  process.once("SIGINT", () => clearInterval(idle));
  process.once("SIGTERM", () => clearInterval(idle));
} else {
  startWorker();
}

function startWorker() {
  const connection = createBlockingRedisConnection();

  const worker = new Worker<ChatJobData, ChatJobResult>(queueConfig.chat.queueName, processJob, {
    connection,
    prefix: queueConfig.chat.keyPrefix,
    concurrency: env.CHAT_WORKER_CONCURRENCY,
    lockDuration: queueConfig.chat.workerLockDurationMs,
    stalledInterval: queueConfig.chat.workerStalledIntervalMs,
    maxStalledCount: 1,
  });

  worker.on("error", (error) => {
    console.error("[Chat Worker Error]", {
      name: error instanceof Error ? error.name : "UnknownError",
      message: error instanceof Error ? error.message : "Unknown error",
    });
  });

  worker.on("stalled", (jobId) => {
    console.warn("[Chat Worker Job Stalled]", { jobId });
  });

  worker.on("failed", (job, error) => {
    if (!job?.id) return;
    const failedJobId = job.id;
    const chatId = job.data.chatId;

    void (async () => {
      await releaseActiveChatJob(chatId, failedJobId).catch(() => undefined);

      const alreadyEnded = await hasJobStreamEnded(failedJobId).catch(() => true);
      if (alreadyEnded) return;

      const safeError = parseSafeJobError(job.failedReason ?? error.message);
      await publishJobStreamEvent(failedJobId, {
        type: "error",
        code: safeError.code,
        message: safeError.message,
      }).catch(() => undefined);

      await publishJobStreamEvent(failedJobId, {
        type: "run_end",
        status: "FAILED",
      }).catch(() => undefined);
    })();
  });

  console.log("[Worker] Running on " + queueConfig.chat.queueName);

  async function shutdown() {
    try {
      await worker.close();
    } finally {
      await Promise.allSettled([closeRedisClient(connection), closeRedis()]);
    }
  }
  process.once("SIGINT", shutdown);
  process.once("SIGTERM", shutdown);
}
