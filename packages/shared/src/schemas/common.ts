import { z } from "zod";

export const apiErrorSchema = z.object({
  error: z.string().min(1),
  code: z.string().optional(),
});

export type ApiError = z.infer<typeof apiErrorSchema>;
