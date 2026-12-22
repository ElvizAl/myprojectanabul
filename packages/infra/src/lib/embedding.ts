import { OpenAIClient } from "@anvia/openai";
import { env } from "@anvia/env";
import { AppError } from "@anvia/shared";
import { ragConfig } from "../config/rag";

export function getEmbeddingModel() {
  if (!env.SUMOPOD_API_KEY) throw new AppError("Embedding provider is not configured", 503);
  return new OpenAIClient({
    apiKey: env.SUMOPOD_API_KEY,
    baseUrl: env.SUMOPOD_BASE_URL,
  }).embeddingModel({
    modelId: ragConfig.embedding.model,
    dimensions: ragConfig.embedding.dimensions,
  });
}
