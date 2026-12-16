import { z } from "zod";

const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .max(254, "Email maksimal 254 karakter")
  .pipe(z.email("Format email tidak valid"));

const registerBaseSchema = z.object({
  name: z.string().trim().min(3, "Nama minimal 3 karakter").max(100, "Nama maksimal 100 karakter"),
  email: emailSchema,
  password: z
    .string()
    .min(8, "Password minimal 8 karakter")
    .max(128, "Password maksimal 128 karakter")
    .regex(/[A-Z]/, "Password harus memiliki minimal 1 huruf besar")
    .regex(/[a-z]/, "Password harus memiliki minimal 1 huruf kecil")
    .regex(/[0-9]/, "Password harus memiliki minimal 1 angka"),
});

export const registerSchema = registerBaseSchema.strict();

export const registerFormSchema = registerBaseSchema
  .extend({
    confirmPassword: z.string().min(1, "Konfirmasi password wajib diisi"),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Konfirmasi password tidak sama",
    path: ["confirmPassword"],
  });

export const loginSchema = z
  .object({
    email: emailSchema,
    password: z.string().min(1, "Password wajib diisi").max(128, "Password maksimal 128 karakter"),
    deviceName: z.string().trim().min(1).max(100).optional(),
    platform: z.string().trim().min(1).max(40).optional(),
  })
  .strict();

export const refreshSchema = z
  .object({
    refreshToken: z.string().regex(/^[a-f0-9]{64}$/),
  })
  .strict();

export type RegisterInput = z.infer<typeof registerSchema>;
export type RegisterFormInput = z.infer<typeof registerFormSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type RefreshInput = z.infer<typeof refreshSchema>;
