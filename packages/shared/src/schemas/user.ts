import { z } from "zod";

export const updateUserSchema = z
  .object({
    name: z.string().trim().min(3).max(100),

    email: z.string().trim().toLowerCase().max(254).pipe(z.email()),
  })
  .partial()
  .strict()
  .refine((data) => Object.keys(data).length > 0, { message: "At least one field is required" });

export type UpdateUserInput = z.infer<typeof updateUserSchema>;
