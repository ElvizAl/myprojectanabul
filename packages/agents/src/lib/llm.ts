import { OpenAIClient } from "@anvia/openai";
import { env } from "@anvia/env";
import { AppError } from "@anvia/shared";

export function getLlm() {
  const apiKey = env.LLM_API_KEY ?? env.OPENROUTER_API_KEY;
  if (!apiKey || !env.LLM_MODEL) throw new AppError("Chat model is not configured", 503);
  return new OpenAIClient({ apiKey, baseUrl: env.LLM_BASE_URL }).completionModel({
    modelId: env.LLM_MODEL,
    api: "chat",
  });
}
