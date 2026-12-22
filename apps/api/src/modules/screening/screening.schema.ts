import { z } from "zod";

export const screeningChatParamsSchema = z.object({
  chatId: z.uuid(),
});

export const screeningQuerySchema = z.object({
  catId: z.uuid().optional(),
  page: z.coerce.number().int().min(1).max(100000).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});
