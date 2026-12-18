import assert from "node:assert/strict";
import { test } from "node:test";
import { metricSuiteName, resolveEvalPlan, resolveEvalSelection } from "../evals/selection";

test("full evaluation schedules eight distinct single-metric suites", () => {
  const plan = resolveEvalPlan("full");
  assert.equal(plan.mode, "full");
  assert.deepEqual(plan.metrics.map(metricSuiteName), [
    "anabulcare-eval-v3-faithfulness",
    "anabulcare-eval-v3-answer-relevancy",
    "anabulcare-eval-v3-tool-called",
    "anabulcare-eval-v3-hallucination",
    "anabulcare-eval-v3-knowledge-retention",
    "anabulcare-eval-v3-turn-relevancy",
    "anabulcare-eval-v3-prompt-alignment",
    "anabulcare-eval-v3-exact-match",
  ]);
  for (const metric of plan.metrics) {
    const selection = resolveEvalSelection(plan.mode, metric);
    assert.deepEqual(selection.metrics, [metric]);
    assert.equal(
      [selection.runRag, selection.runConversation, selection.runSafety].filter(Boolean).length,
      1,
    );
    assert.equal(selection.needsJudge, metric !== "tool_called" && metric !== "exact_match");
  }
});

test("group and metric selection retain the same suite identities", () => {
  assert.deepEqual(resolveEvalPlan("full", "rag").metrics, [
    "faithfulness",
    "answer_relevancy",
    "tool_called",
    "hallucination",
  ]);
  assert.deepEqual(resolveEvalPlan("smoke", "conversation").metrics, [
    "knowledge_retention",
    "turn_relevancy",
    "prompt_alignment",
  ]);
  assert.deepEqual(resolveEvalPlan("full", "safety").metrics, ["exact_match"]);
  assert.deepEqual(resolveEvalPlan("full", "answer_relevancy").metrics.map(metricSuiteName), [
    "anabulcare-eval-v3-answer-relevancy",
  ]);
  assert.equal(resolveEvalPlan().mode, "smoke");
});

test("case ID filtering remains limited to RAG selections", () => {
  assert.deepEqual(resolveEvalPlan("full", "faithfulness", ["rag-41-treatment"]).metrics, [
    "faithfulness",
  ]);
  assert.throws(() => resolveEvalPlan("full", "all", ["rag-41-treatment"]), /RAG-only/);
  assert.throws(() => resolveEvalPlan("full", "exact_match", ["rag-41-treatment"]), /RAG-only/);
  assert.throws(() => resolveEvalPlan("full", "conversation", ["rag-41-treatment"]), /RAG-only/);
  assert.throws(() => resolveEvalPlan("invalid"), /smoke or full/);
  assert.throws(() => resolveEvalPlan("full", "invalid"), /Use all/);
});
