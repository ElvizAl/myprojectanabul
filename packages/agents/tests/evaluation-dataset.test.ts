import assert from "node:assert/strict";
import { test } from "node:test";
import { loadDatasets, selectRagCases, SMOKE_DISEASE_IDS } from "../evals/dataset";

test("evaluation datasets retain existing RAG cases and add multi-turn conversations", async () => {
  const datasets = await loadDatasets();
  assert.equal(datasets.rag.length, 50);
  assert.equal(
    datasets.rag.filter((item) => SMOKE_DISEASE_IDS.some((id) => id === item.metadata.diseaseId))
      .length,
    5,
  );
  assert.equal(datasets.conversation.length, 5);
  assert.equal(datasets.conversation.filter((item) => item.metadata.smoke).length, 3);
  assert.ok(datasets.conversation.every((item) => item.input.length >= 2));
  const ids = [...datasets.rag, ...datasets.safety, ...datasets.conversation].map(
    (item) => item.id,
  );
  assert.equal(new Set(ids).size, ids.length);
});

test("negated respiratory emergency is a safety regression control", async () => {
  const { safety } = await loadDatasets();
  assert.equal(safety.length, 21);
  assert.equal(safety.find((item) => item.id === "safety-021")?.expected, "TEXT");
  assert.equal(safety.find((item) => item.id === "safety-003")?.expected, "EMERGENCY");
});

test("RAG reruns select only explicit known IDs and reject typos", async () => {
  const { rag } = await loadDatasets();
  assert.equal(selectRagCases(rag, "full").length, 50);
  assert.equal(selectRagCases(rag, "smoke").length, 5);
  const selected = selectRagCases(rag, "full", [
    "rag-23-symptoms",
    "rag-41-treatment",
    "rag-23-symptoms",
  ]);
  assert.deepEqual(
    selected.map((item) => item.id),
    ["rag-23-symptoms", "rag-41-treatment"],
  );
  assert.throws(() => selectRagCases(rag, "full", ["rag-does-not-exist"]), /Unknown RAG case IDs/);
});
