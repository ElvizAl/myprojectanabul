import { z } from "zod";

export const catGenderSchema = z.enum(["MALE", "FEMALE", "UNKNOWN"]);
export const vaccinationStatusSchema = z.enum([
  "COMPLETE",
  "INCOMPLETE",
  "UNVACCINATED",
  "UNKNOWN",
]);

export function catProfileToday(now = new Date()) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Makassar",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

export const catBirthDaySchema = z.iso
  .date()
  .refine(
    (value) => value >= "0001-01-01" && value <= catProfileToday(),
    "Tanggal lahir tidak valid atau di masa depan",
  );
export const catWeightSchema = z.number().positive("Berat badan harus lebih dari nol");

const catBirthDateSchema = z.union([
  catBirthDaySchema,
  z.iso
    .datetime({ offset: true })
    .refine(
      (value) => Date.parse(value) <= Date.now(),
      "Tanggal lahir tidak valid atau di masa depan",
    ),
]);

export const createCatSchema = z.strictObject({
  name: z.string().trim().min(1, "Nama kucing wajib diisi").max(100, "Nama maksimal 100 karakter"),
  breed: z.string().trim().min(1).max(100, "Ras maksimal 100 karakter").nullish(),
  gender: catGenderSchema.optional(),
  birthDate: catBirthDateSchema.nullish(),
  weight: catWeightSchema.nullish(),
  isNeutered: z.boolean().nullish(),
  vaccinationStatus: vaccinationStatusSchema.optional(),
  medicalHistory: z.string().trim().max(5000, "Riwayat kesehatan maksimal 5000 karakter").nullish(),
});

export const updateCatSchema = createCatSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, "At least one field is required");

export type CreateCatInput = z.infer<typeof createCatSchema>;
export type UpdateCatInput = z.infer<typeof updateCatSchema>;

export type CatProfile = {
  id: string;
  userId: string;
  name: string;
  breed: string | null;
  gender: z.infer<typeof catGenderSchema>;
  birthDate: string | null;
  weight: number | null;
  isNeutered: boolean | null;
  vaccinationStatus: z.infer<typeof vaccinationStatusSchema>;
  medicalHistory: string | null;
  createdAt: string;
  updatedAt: string;
};

export type CatList = {
  items: CatProfile[];
  meta: { page: number; limit: number; total: number; totalPages: number };
};
