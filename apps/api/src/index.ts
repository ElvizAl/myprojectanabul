import { closeChatQueue } from "@anvia/agents/ai/queue/chat.queue";
import { closeRedis } from "@anvia/agents/lib/redis";
import { prisma } from "@anvia/db";
import { env } from "@anvia/env";
import { serve } from "@hono/node-server";
import { app } from "./app";
import { scheduleSessionCleanup } from "./modules/auth/session-cleanup";

scheduleSessionCleanup();

const server = serve({ fetch: app.fetch, port: env.PORT }, (info) => {
  console.log(`API running at http://localhost:${info.port}`);
});

let shuttingDown = false;

const shutdown = async () => {
  if (shuttingDown) return;
  shuttingDown = true;

  await new Promise<void>((resolve) => {
    server.close(() => resolve());
  });
  await Promise.allSettled([closeChatQueue(), closeRedis(), prisma.$disconnect()]);
};

process.once("SIGINT", () => {
  void shutdown().finally(() => process.exit(0));
});

process.once("SIGTERM", () => {
  void shutdown().finally(() => process.exit(0));
});

export type { AppType } from "./app";
