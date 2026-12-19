import type { Env } from "@anvia/env";
import { AppError } from "@anvia/shared";

/** Production stays disabled unless the operator explicitly enables the educational beta. */
export function assertAgentAccess(config: Pick<Env, "NODE_ENV" | "AGENT_PRODUCTION_BETA">) {
  if (config.NODE_ENV === "production" && config.AGENT_PRODUCTION_BETA !== "true") {
    throw new AppError("Agent production beta is disabled", 503);
  }
}
