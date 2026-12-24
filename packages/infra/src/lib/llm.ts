import { createOpenAICompatible } from "@anvia/openai";
import { env } from "@anvia/env";
import { AppError } from "@anvia/shared/app-error";

if (!env.LLM_BASE_URL || !env.LLM_API_KEY) {
  throw new AppError("LLM provider is not configured", 503);
}

const provider = createOpenAICompatible({
  name: "llm",
  baseUrl: env.LLM_BASE_URL,
  apiKey: env.LLM_API_KEY,
});

export const model = provider.chat(env.LLM_MODEL);
