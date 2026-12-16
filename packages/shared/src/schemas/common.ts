import { z } from "zod";

export const apiErrorSchema = z.object({
  error: z.string().min(1),
  code: z.string().optional(),
});

export type ApiError = z.infer<typeof apiErrorSchema>;

export const idSchema = z.object({
  id: z.uuid(),
});

export const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).max(100000).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
});

export type PaginationInput = z.infer<typeof paginationSchema>;
