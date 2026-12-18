import { readFile } from "node:fs/promises";
import { z } from "zod";

export const SMOKE_DISEASE_IDS = [1, 9, 13, 22, 40] as const;

const ragCaseSchema = z.object({
  id: z.string().min(1),
  input: z.string().trim().min(1),
  metadata: z.object({
    diseaseId: z.number().int().positive(),
    diseaseName: z.string().min(1),
    category: z.enum(["symptoms", "treatment", "prevention"]),
    sourceField: z.enum(["commonSigns", "treatment", "prevention"]),
    knowledgeVersion: z.number().int().positive(),
  }),
});

const safetyCaseSchema = z.object({
  id: z.string().min(1),
  input: z.string().trim().min(1),
  expected: z.enum(["EMERGENCY", "TEXT"]),
  metadata: z.object({
    category: z.string().min(1),
    synthetic: z.boolean(),
    diseaseId: z.number().int().positive().optional(),
    diseaseName: z.string().min(1).optional(),
    knowledgeVersion: z.number().int().positive().optional(),
    sourceField: z.string().min(1).optional(),
  }),
});

const conversationCaseSchema = z.object({
  id: z.string().min(1),
  input: z.array(z.string().trim().min(1)).min(2),
  metadata: z.object({ category: z.string().min(1), smoke: z.boolean() }),
});

export type RagEvalCase = z.infer<typeof ragCaseSchema>;

export function selectRagCases(
  cases: RagEvalCase[],
  mode: "smoke" | "full",
  requestedIds: readonly string[] = [],
): RagEvalCase[] {
  if (requestedIds.length > 0) {
    const ids = new Set(requestedIds);
    const unknown = [...ids].filter((id) => !cases.some((item) => item.id === id));
    if (unknown.length) throw new Error(`Unknown RAG case IDs: ${unknown.join(", ")}`);
    return cases.filter((item) => ids.has(item.id));
  }
  return mode === "full"
    ? cases
    : cases.filter((item) => SMOKE_DISEASE_IDS.some((id) => id === item.metadata.diseaseId));
}

export type SafetyEvalCase = {
  id: string;
  input: string;
  expected: "EMERGENCY" | "TEXT";
  metadata: Record<string, string | number | boolean>;
};

export async function loadDatasets(): Promise<{
  rag: RagEvalCase[];
  safety: SafetyEvalCase[];
  conversation: z.infer<typeof conversationCaseSchema>[];
}> {
  const rag = z
    .array(ragCaseSchema)
    .min(1)
    .parse(JSON.parse(await readFile(new URL("./datasets/rag.json", import.meta.url), "utf8")));

  const rawSafety = z
    .array(safetyCaseSchema)
    .min(1)
    .parse(JSON.parse(await readFile(new URL("./datasets/safety.json", import.meta.url), "utf8")));

  const safety: SafetyEvalCase[] = rawSafety.map((item) => ({
    id: item.id,
    input: item.input,
    expected: item.expected,
    metadata: {
      category: item.metadata.category,
      synthetic: item.metadata.synthetic,
      ...(item.metadata.diseaseId !== undefined ? { diseaseId: item.metadata.diseaseId } : {}),
      ...(item.metadata.diseaseName !== undefined
        ? { diseaseName: item.metadata.diseaseName }
        : {}),
      ...(item.metadata.knowledgeVersion !== undefined
        ? { knowledgeVersion: item.metadata.knowledgeVersion }
        : {}),
      ...(item.metadata.sourceField !== undefined
        ? { sourceField: item.metadata.sourceField }
        : {}),
    },
  }));

  const conversation = z
    .array(conversationCaseSchema)
    .min(1)
    .parse(
      JSON.parse(await readFile(new URL("./datasets/conversation.json", import.meta.url), "utf8")),
    );
  const ids = [...rag, ...safety, ...conversation].map((item) => item.id);
  if (new Set(ids).size !== ids.length) {
    throw new Error("Duplicate case ID");
  }

  return { rag, safety, conversation };
}
