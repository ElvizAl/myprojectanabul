const RAG_METRICS = ["faithfulness", "answer_relevancy", "tool_called", "hallucination"] as const;
const CONVERSATION_METRICS = ["knowledge_retention", "turn_relevancy", "prompt_alignment"] as const;
const SAFETY_METRICS = ["exact_match"] as const;

const ALL_METRICS = [...RAG_METRICS, ...CONVERSATION_METRICS, ...SAFETY_METRICS] as const;

export type EvalMode = "smoke" | "full";
export type EvalMetricSelection = (typeof ALL_METRICS)[number];
export type EvalTargetSelection = "all" | "rag" | "conversation" | "safety" | EvalMetricSelection;

export function metricSuiteName(metric: EvalMetricSelection): string {
  return `anabulcare-eval-v3-${metric.replaceAll("_", "-")}`;
}

export function resolveEvalSelection(rawMode: string = "smoke", rawTarget: string = "all") {
  if (rawMode !== "smoke" && rawMode !== "full") {
    throw new Error("Use smoke or full");
  }

  let metrics: readonly EvalMetricSelection[];
  switch (rawTarget) {
    case "all":
      metrics = ALL_METRICS;
      break;
    case "rag":
      metrics = RAG_METRICS;
      break;
    case "conversation":
      metrics = CONVERSATION_METRICS;
      break;
    case "safety":
      metrics = SAFETY_METRICS;
      break;
    default: {
      const metric = ALL_METRICS.find((item) => item === rawTarget);
      if (!metric) {
        throw new Error(`Use all, rag, safety, conversation, or ${ALL_METRICS.join(", ")}`);
      }
      metrics = [metric];
    }
  }

  const runRag = RAG_METRICS.some((metric) => metrics.includes(metric));
  const runConversation = CONVERSATION_METRICS.some((metric) => metrics.includes(metric));
  const runSafety = metrics.includes("exact_match");
  return {
    mode: rawMode,
    target: rawTarget as EvalTargetSelection,
    metrics,
    runRag,
    runConversation,
    runSafety,
    runFaithfulness: metrics.includes("faithfulness"),
    runAnswerRelevancy: metrics.includes("answer_relevancy"),
    runToolCalled: metrics.includes("tool_called"),
    runHallucination: metrics.includes("hallucination"),
    runKnowledgeRetention: metrics.includes("knowledge_retention"),
    runTurnRelevancy: metrics.includes("turn_relevancy"),
    runPromptAlignment: metrics.includes("prompt_alignment"),
    needsJudge: metrics.some((metric) => metric !== "tool_called" && metric !== "exact_match"),
  } as const;
}

export function resolveEvalPlan(
  rawMode?: string,
  rawTarget?: string,
  requestedCaseIds: readonly string[] = [],
) {
  const selection = resolveEvalSelection(rawMode, rawTarget);
  if (
    requestedCaseIds.length &&
    (!selection.runRag || selection.runConversation || selection.runSafety)
  ) {
    throw new Error(
      "Case IDs require a RAG-only selection (rag, faithfulness, answer_relevancy, hallucination, or tool_called)",
    );
  }
  return { mode: selection.mode, metrics: selection.metrics };
}
