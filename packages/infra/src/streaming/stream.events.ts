import { z } from "zod";

import { collectPublicClinicalText, containsMedicationDosage, isSafeHttpUrl } from "./public-data";
import { agentResponseSchema } from "@anvia/shared";
import {
  publicQuestionSchema,
  publicReferenceSchema,
  publicResultDataSchema,
  type StreamEmitter,
  type StreamStatus,
} from "@anvia/shared";

const rawPublicInteractionSchema = z.strictObject({
  id: z.string().min(1),
  type: z.literal("tool-question"),
  questions: z.array(publicQuestionSchema).min(1).max(4),
});

const referencesSchema = z
  .array(
    publicReferenceSchema.extend({
      sources: z
        .array(z.object({ name: z.string().min(1), url: z.string().nullish() }))
        .transform((sources) =>
          sources.flatMap(({ name, url }) => (isSafeHttpUrl(url) ? [{ name, url }] : [])),
        ),
    }),
  )
  .default([]);

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const parseExpiryDate = (value: unknown): Date | null => {
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value;
  }
  if (typeof value === "string" && value.trim().length > 0) {
    const parsed = new Date(value);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }
  return null;
};

const emitStaticEmergency = async (emit: StreamEmitter): Promise<StreamStatus> => {
  const data = publicResultDataSchema.parse({
    type: "EMERGENCY",
    urgency: "EMERGENCY",
    message: "Segera hubungi dokter hewan atau klinik hewan darurat.",
    possibleConditions: [],
    recommendations: [],
    warnings: [],
    referenceDiseaseIds: [],
    references: [],
    validatedForClinicalUse: false,
    persisted: false,
    signals: [],
    source: "AGENT_ESCALATION",
  });

  await emit({ type: "result", data });
  return "EMERGENCY";
};

export async function emitOutcome(raw: unknown, emit: StreamEmitter): Promise<StreamStatus> {
  async function fail(code: string, message: string): Promise<StreamStatus> {
    await emit({ type: "error", code, message });
    return code === "MEDICAL_VALIDATION_BLOCKED" ? "BLOCKED" : "FAILED";
  }
  if (!isRecord(raw) || typeof raw.type !== "string") {
    return fail(
      "INVALID_OUTCOME",
      "Hasil pemrosesan tidak valid. Silakan coba lagi atau konsultasikan ke dokter hewan.",
    );
  }
  if (raw.type === "BLOCKED") {
    return fail(
      "MEDICAL_VALIDATION_BLOCKED",
      "Informasi belum dapat diverifikasi. Silakan hubungi dokter hewan jika kondisi kucing mengkhawatirkan.",
    );
  }
  if (raw.type === "FORM") {
    const interactionId = typeof raw.interactionId === "string" ? raw.interactionId.trim() : "";
    const expiry = parseExpiryDate(raw.expiresAt);
    const form = rawPublicInteractionSchema.safeParse(raw.interaction);
    if (
      !expiry ||
      !form.success ||
      form.data.id !== interactionId ||
      form.data.questions.some(
        (q) =>
          containsMedicationDosage(q.text) ||
          q.choices?.some((choice) => containsMedicationDosage(choice.label)),
      )
    ) {
      return fail(
        "INVALID_INTERACTION",
        "Pertanyaan lanjutan tidak dapat ditampilkan. Silakan jelaskan gejala kucing Anda secara langsung atau konsultasikan ke dokter hewan.",
      );
    }
    await emit({
      type: "interaction",
      interactionId,
      questions: form.data.questions,
      expiresAt: expiry.toISOString(),
    });
    return "WAITING_FOR_USER";
  }
  if (!["TEXT", "SCREENING", "EMERGENCY"].includes(raw.type)) {
    return fail(
      "INVALID_OUTCOME",
      "Hasil pemrosesan tidak valid. Silakan coba lagi atau konsultasikan ke dokter hewan.",
    );
  }

  // Jobs retained by BullMQ can contain a plain text fallback.
  const legacy = raw.type === "TEXT" && raw.data === undefined && typeof raw.message === "string";
  const payload = legacy
    ? {
        type: "TEXT",
        message: String(raw.message).trim(),
        urgency: "UNKNOWN",
        possibleConditions: [],
        recommendations: ["Konsultasikan kondisi kucing Anda ke dokter hewan."],
        warnings: ["Skrining AI tidak menggantikan pemeriksaan dokter hewan."],
        referenceDiseaseIds: [],
      }
    : raw.data;
  const emergency = raw.type === "EMERGENCY";
  const invalid = () =>
    emergency
      ? emitStaticEmergency(emit)
      : fail(
          "INVALID_RESULT",
          "Hasil pemeriksaan tidak dapat ditampilkan. Silakan konsultasikan kondisi kucing Anda ke dokter hewan.",
        );
  const parsed = agentResponseSchema.safeParse(payload);
  if (!parsed.success) return invalid();
  const data = parsed.data;
  if (data.urgency === "EMERGENCY" && !emergency) return emitStaticEmergency(emit);
  if (
    data.type !== raw.type ||
    (emergency && data.urgency !== "EMERGENCY") ||
    containsMedicationDosage(collectPublicClinicalText(data))
  )
    return invalid();

  const nested = isRecord(payload) ? payload.references : undefined;
  const references = referencesSchema.safeParse(
    legacy ? [] : raw.references === undefined ? nested : raw.references,
  );
  if (!references.success)
    return emergency
      ? emitStaticEmergency(emit)
      : fail(
          "INVALID_RESULT",
          "Referensi hasil tidak dapat diverifikasi. Silakan konsultasikan kondisi kucing Anda ke dokter hewan.",
        );

  const result = publicResultDataSchema.safeParse({
    ...data,
    references: references.data,
    validatedForClinicalUse: false,
    persisted: typeof raw.persisted === "boolean" ? raw.persisted : undefined,
    signals:
      emergency && Array.isArray(raw.signals)
        ? raw.signals.filter((item) =>
            ["RESPIRATORY_DISTRESS", "URINARY_OBSTRUCTION", "COLLAPSE", "SEIZURE"].includes(item),
          )
        : undefined,
    source:
      emergency && (raw.source === "EMERGENCY_RULE" || raw.source === "AGENT_ESCALATION")
        ? raw.source
        : undefined,
  });
  if (!result.success) return invalid();
  await emit({ type: "result", data: result.data });
  return emergency ? "EMERGENCY" : "COMPLETED";
}
