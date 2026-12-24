import { z } from "zod";

const publicQuestionChoiceSchema = z.strictObject({
  label: z.string().min(1),
  value: z.string().min(1),
});

const publicQuestionSchema = z.strictObject({
  id: z.string().min(1),
  text: z.string().min(1),
  choices: z.array(publicQuestionChoiceSchema).min(1).optional(),
  allowCustom: z.boolean().optional(),
});

const publicReferenceSourceSchema = z.strictObject({
  name: z.string().min(1),
  url: z.url({ protocol: /^https?$/ }),
});

const publicReferenceSchema = z.strictObject({
  diseaseId: z.number().int().positive(),
  diseaseName: z.string().min(1),
  knowledgeVersion: z.number().int().positive(),
  sources: z.array(publicReferenceSourceSchema),
});

export const publicResultDataSchema = z.object({
  type: z.enum(["TEXT", "SCREENING", "EMERGENCY"]),
  message: z.string().min(1),
  urgency: z.enum(["LOW", "MODERATE", "HIGH", "EMERGENCY", "UNKNOWN"]),
  possibleConditions: z.array(
    z.object({
      diseaseId: z.number().int().positive(),
      name: z.string(),
      explanation: z.string(),
      supportingSigns: z.array(z.string()),
      missingInformation: z.array(z.string()),
    }),
  ),
  recommendations: z.array(z.string()),
  warnings: z.array(z.string()),
  references: z.array(publicReferenceSchema).default([]),
  validatedForClinicalUse: z.literal(false).default(false),
  persisted: z.boolean().optional(),
});

export type PublicResultData = z.infer<typeof publicResultDataSchema>;

export const consultationResponseSchema = z.discriminatedUnion("type", [
  z.strictObject({
    type: z.literal("interaction"),
    interactionId: z.string().min(1),
    questions: z.array(publicQuestionSchema).min(1).max(4),
    expiresAt: z.string().min(1),
  }),
  z.strictObject({
    type: z.literal("result"),
    data: publicResultDataSchema,
  }),
  z.strictObject({
    type: z.literal("error"),
    code: z.string().min(1),
    message: z.string().min(1),
  }),
]);
