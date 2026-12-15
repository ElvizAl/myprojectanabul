import { z } from "zod";

export function catProfileToday(now = new Date()) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Makassar",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

export const catSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Nama kucing wajib diisi")
    .max(100, "Nama maksimal 100 karakter"),
  gender: z.enum(["LAKI_LAKI", "PEREMPUAN"]),
  birthDate: z
    .string()
    .refine(
      (value) =>
        value === "" ||
        (/^\d{4}-\d{2}-\d{2}$/.test(value) &&
          value >= "0001-01-01" &&
          !Number.isNaN(Date.parse(value)) &&
          new Date(value).toISOString().slice(0, 10) === value &&
          value <= catProfileToday()),
      "Tanggal lahir tidak valid atau di masa depan",
    ),
  breed: z.string().trim().max(100, "Ras maksimal 100 karakter"),
  vaccineStatus: z.enum(["TIDAK_VAKSIN", "VAKSIN"]),
  healthHistory: z
    .string()
    .trim()
    .max(5000, "Riwayat kesehatan maksimal 5000 karakter"),
});

export type CatInput = z.infer<typeof catSchema>;
export const catIdSchema = z.object({ id: z.string().trim().min(1).max(128) });
export const updateCatSchema = catSchema.extend(catIdSchema.shape);
