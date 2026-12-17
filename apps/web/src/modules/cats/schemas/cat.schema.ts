import {
  catBirthDaySchema,
  catGenderSchema,
  catWeightSchema,
  createCatSchema,
  vaccinationStatusSchema,
} from "@anvia/shared";
import { z } from "zod";

export const catSchema = z.object({
  name: createCatSchema.shape.name,
  gender: catGenderSchema,
  birthDate: z.union([z.literal(""), catBirthDaySchema]),
  breed: z.string().trim().max(100, "Ras maksimal 100 karakter"),
  weight: catWeightSchema.nullable(),
  isNeutered: z.enum(["", "yes", "no"]),
  vaccinationStatus: vaccinationStatusSchema,
  medicalHistory: z.string().trim().max(5000, "Riwayat kesehatan maksimal 5000 karakter"),
});

export type CatInput = z.infer<typeof catSchema>;
