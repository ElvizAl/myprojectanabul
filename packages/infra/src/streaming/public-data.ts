import type { AgentResponse } from "@anvia/shared";
export const DOSAGE_PATTERN = /\b\d+(?:[.,]\d+)?\s*(?:mg|ml|mcg|µg)\b/i;

export const containsMedicationDosage = (text: string): boolean => DOSAGE_PATTERN.test(text);

export const collectPublicClinicalText = (output: AgentResponse): string =>
  [
    output.message,
    ...output.recommendations,
    ...output.warnings,
    ...output.possibleConditions.flatMap((condition) => [
      condition.name,
      condition.explanation,
      ...condition.supportingSigns,
      ...condition.missingInformation,
    ]),
  ].join("\n");

export const isSafeHttpUrl = (url: string | null | undefined): url is string => {
  if (!url) return false;

  try {
    const parsed = new URL(url);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
};
