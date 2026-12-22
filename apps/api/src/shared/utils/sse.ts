import type { Context } from "hono";
import { streamSSE } from "hono/streaming";
import { readJobStreamEvents } from "@anvia/infra/queue/chat-stream.store";
import { getChatQueue } from "@anvia/infra/queue/chat.queue";
import { consultationUnavailable } from "@anvia/infra/queue/processor";
import {
  mapStreamError,
  parseSafeJobError,
  type StreamErrorPayload,
} from "@anvia/infra/streaming/stream.errors";
import { emitOutcome } from "@anvia/infra/streaming/stream.events";
import { chatStreamEventSchema, type ChatStreamEvent } from "@anvia/shared";
import { queueConfig } from "@anvia/infra/config/queue";
import { createBlockingRedisConnection } from "@anvia/infra/lib/redis";

type StreamJob = { jobId: string; afterId?: string };

// The route checks ownership first. Without a processor, send a short SSE error
// without opening Redis or submitting a job.
export function createChatSSE(c: Context, job?: StreamJob) {
  const response = streamSSE(c, async (stream) => {
    const client = job ? createBlockingRedisConnection() : undefined;
    const signal = c.req.raw.signal;
    let ended = false;
    let delivered = false;
    let sequence = 0;
    const closed = () => ended || signal.aborted || stream.aborted || stream.closed;
    const close = () => {
      ended = true;
      client?.disconnect();
    };
    stream.onAbort(close);
    signal.addEventListener("abort", close, { once: true });

    async function send(event: ChatStreamEvent, id?: string) {
      if (closed()) return;
      const data = chatStreamEventSchema.parse(event);
      await stream.writeSSE({
        id: job ? id : String(++sequence),
        event: data.type,
        data: JSON.stringify(data),
      });
      if (data.type === "result" || data.type === "interaction" || data.type === "error")
        delivered = true;
      if (data.type === "run_end") ended = true;
    }

    async function fail(error: StreamErrorPayload) {
      await send({ type: "error", ...error });
      await send({ type: "run_end", status: "FAILED" });
    }

    try {
      if (!job || !client) {
        await send({ type: "run_start" });
        consultationUnavailable();
      }
      const { jobId, afterId } = job;
      let cursor = afterId && /^\d+-\d+$/.test(afterId) ? afterId : "0-0";
      const read = async (blockMs?: number) => {
        const entries = await readJobStreamEvents(client, jobId, cursor, blockMs);
        for (const { event, id } of entries) {
          if (closed()) break;
          await send(event, id);
          cursor = id;
        }
        return entries.length;
      };

      while (!closed()) {
        if (await read(queueConfig.chat.streamBlockMs)) continue;
        if (closed()) break;
        const queued = await getChatQueue().getJob(jobId);
        const state = await queued?.getState();
        if (queued && state !== "completed" && state !== "failed" && state !== "unknown") {
          await stream.write(": keepalive\n\n");
          continue;
        }

        // Drain events published between the blocking read and BullMQ's state change.
        while (!closed() && (await read())) {
          /* read the next page */
        }
        if (closed()) break;
        if (delivered) {
          await send({ type: "run_end", status: queued?.returnvalue?.status ?? "FAILED" });
        } else if (!queued || state === "unknown") {
          await fail({
            code: "JOB_NOT_FOUND",
            message: "Data pemrosesan konsultasi tidak ditemukan atau sudah kedaluwarsa.",
          });
        } else if (state === "failed") {
          await fail(parseSafeJobError(queued.failedReason));
        } else {
          const result = queued.returnvalue;
          const status =
            result?.status === "CANCELLED" ? "CANCELLED" : await emitOutcome(result?.outcome, send);
          await send({ type: "run_end", status });
        }
        break;
      }
    } catch (error) {
      if (!closed()) await fail(mapStreamError(error)).catch(() => undefined);
    } finally {
      signal.removeEventListener("abort", close);
      close();
    }
  });
  response.headers.set("Cache-Control", "no-cache, no-transform");
  response.headers.set("X-Accel-Buffering", "no");
  if (job) response.headers.set("X-Job-Id", job.jobId);
  return response;
}
