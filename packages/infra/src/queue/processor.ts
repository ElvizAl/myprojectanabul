import { AppError, type RunOptions } from "@anvia/shared";
import type { ChatJobData } from "./chat.queue";

export type ChatProcessor = (data: ChatJobData, options: RunOptions) => Promise<unknown>;

// A future processor must be installed on both the API and the worker.
export function getChatProcessor(): ChatProcessor | undefined {
  return undefined;
}

export function consultationUnavailable(): never {
  throw new AppError("Layanan konsultasi belum tersedia.", 503);
}
export function requireChatProcessor(): ChatProcessor {
  const processor = getChatProcessor();
  if (!processor) consultationUnavailable();
  return processor;
}
