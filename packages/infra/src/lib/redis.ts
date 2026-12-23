import Redis from "ioredis";

import { env } from "@anvia/env";

const attachSafeErrorListener = (client: Redis) => {
  client.on("error", (error) => {
    console.error("[Redis Error]", {
      name: error instanceof Error ? error.name : "UnknownError",
      message: error instanceof Error ? error.message : "Unknown error",
    });
  });
};

export const redis = new Redis(env.REDIS_URL, {
  maxRetriesPerRequest: 3,
  enableReadyCheck: false,
  lazyConnect: true,
  connectTimeout: 5_000,
});

attachSafeErrorListener(redis);
export const closeRedis = async () => {
  const client = redis;
  if (client.status === "wait" || client.status === "end") {
    return;
  }

  try {
    await client.quit();
  } catch {
    client.disconnect();
  }
};
