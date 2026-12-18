import { createMiddleware } from "@anvia/core";
import type { Env } from "@anvia/env";

/** OpenAI-compatible gateways may expose models outside the SDK's known model IDs. */
export const reasoningEffortMiddleware = (effort: Env["LLM_REASONING_EFFORT"]) =>
  createMiddleware({
    onCompletionRequest({ request }) {
      if (effort === "default") return undefined;
      return {
        request: {
          ...request,
          providerOptions: {
            ...request.providerOptions,
            reasoning_effort: effort,
          },
        },
      };
    },
  });
