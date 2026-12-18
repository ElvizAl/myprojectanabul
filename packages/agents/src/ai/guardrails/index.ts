import { defineGuardrailPolicy } from "@anvia/core/guardrails";

import type { EvidenceLedger } from "./evidence";
import { emergencyInputGuardrail } from "./input.guardrail";
import { createMedicalOutputGuardrail } from "./output.guardrail";

export const createMedicalGuardrails = (evidence: EvidenceLedger) =>
  defineGuardrailPolicy({
    id: "cat-health-medical-policy",
    mode: "enforce",
    input: [emergencyInputGuardrail],
    output: [createMedicalOutputGuardrail(evidence)],
  });

export {
  canonicalizeConditions,
  isSafeHttpUrl,
  resolveReferences,
  validateCitations,
  type ResolvedReference,
} from "./citation.guardrail";
export {
  clinicalFactUpdateSchema,
  hasUserEvidence,
  type ClinicalFactUpdate,
} from "./clinical-fact.guardrail";
export {
  buildTrustedResumeUserInput,
  createEmergencyResponse,
  detectEmergency,
  detectEmergencyFromAnswers,
  emergencyRules,
  isEmergencySignal,
  resolveAnsweredQuestions,
  type AnsweredQuestion,
  type EmergencyGuidanceResult,
  type EmergencySignal,
  type EmergencySource,
} from "./emergency.guardrail";
export { createEvidenceLedger, createEvidenceStore, type EvidenceLedger } from "./evidence";
export { emergencyInputGuardrail } from "./input.guardrail";
export {
  collectPublicClinicalText,
  containsMedicationDosage,
  createMedicalOutputGuardrail,
  DOSAGE_PATTERN,
  projectPublicInteraction,
  SAFE_BLOCKED_MESSAGE,
  validateStructuredOutput,
  type PublicToolQuestionInteraction,
  type StructuredOutputValidation,
} from "./output.guardrail";
export { assessScreeningReadiness, type ScreeningReadinessResult } from "./readiness.guardrail";
