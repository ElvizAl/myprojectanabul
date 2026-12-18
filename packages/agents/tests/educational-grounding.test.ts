import assert from "node:assert/strict";
import { test } from "node:test";
import { readFile } from "node:fs/promises";
import { diseaseDatasetSchema } from "../src/ai/rag/disease.schema";
import {
  detectEducationalAspect,
  educationalResponseInstructions,
  projectEducationalSearchOutput,
  projectReportedSigns,
} from "../src/ai/agents/educational-grounding";

test("explicit requests for general symptoms use only the reported signs passage", async () => {
  const diseases = diseaseDatasetSchema.parse(
    JSON.parse(await readFile(new URL("../data/processed/diseases.json", import.meta.url), "utf8")),
  );
  const disease = diseases.find((item) => item.id === 23)!;
  const aspect = detectEducationalAspect(
    "Apa saja gejala umum dari Kardiomiopati hipertrofik pada kucing?",
  );
  assert.equal(aspect, "common_symptoms");
  const projected = projectEducationalSearchOutput(JSON.stringify([{ document: disease }]), aspect);
  assert.ok(projected?.includes(disease.commonSigns));
  assert.ok(!projected?.includes(disease.characteristicSigns));
  assert.ok(!projected?.includes(disease.treatment));
  assert.match(educationalResponseInstructions(aspect), /not evidence of frequency/);
});

test("prevention and treatment preserve their source qualifiers and warnings without exposing unrelated fields", async () => {
  const diseases = diseaseDatasetSchema.parse(
    JSON.parse(await readFile(new URL("../data/processed/diseases.json", import.meta.url), "utf8")),
  );
  const disease = diseases.find((item) => item.id === 39)!;
  const raw = JSON.stringify([{ document: disease }]);
  const prevention = projectEducationalSearchOutput(raw, "prevention");
  assert.ok(prevention?.includes(disease.prevention));
  assert.ok(!prevention?.includes(disease.treatment));
  if (disease.warnings) assert.ok(prevention?.includes(disease.warnings));
  const treatment = projectEducationalSearchOutput(raw, "treatment");
  assert.ok(treatment?.includes(disease.treatment));
  assert.ok(!treatment?.includes(disease.prevention));
  assert.match(educationalResponseInstructions("treatment"), /tanpa arahan dokter hewan/);
});

test("mixed educational questions retain broader context and no narrow response instruction", () => {
  for (const prompt of [
    "Apa gejala umum dan pengobatannya?",
    "Apa gejala umum dan tanda darurat?",
    "Apa gejala umum dan tanda khasnya?",
    "Apa saja gejala dan penyebabnya?",
    "Apa gejala umum dan berapa lama gejalanya berlangsung?",
    "Apa gejala umum dan durasi penyakitnya?",
  ]) {
    assert.equal(detectEducationalAspect(prompt), "general");
  }
  assert.equal(detectEducationalAspect("Apa saja gejalanya?"), "symptoms");
  assert.equal(educationalResponseInstructions("general"), "");
});

test("reported signs omit a standalone duration aside but preserve clinical timing and severe-case qualifiers", async () => {
  const diseases = diseaseDatasetSchema.parse(
    JSON.parse(await readFile(new URL("../data/processed/diseases.json", import.meta.url), "utf8")),
  );
  const disease = diseases.find((item) => item.id === 25)!;
  const raw = JSON.stringify([{ document: disease }]);
  const projected = projectEducationalSearchOutput(raw, "common_symptoms");
  assert.match(projected!, /Bersin, batuk, leleran hidung dan mata, demam/);
  assert.match(projected!, /Pada bentuk berat dapat muncul lesu, tidak mau makan, dan sesak napas/);
  assert.doesNotMatch(projected!, /7-10 hari/);
  assert.ok(projectEducationalSearchOutput(raw, "general")?.includes(disease.commonSigns));
  const timing =
    "Gejala muncul bertahap selama beberapa minggu; pada kasus berat, batuk setelah makan dapat terjadi.";
  assert.equal(projectReportedSigns(timing), timing);
  assert.match(educationalResponseInstructions("common_symptoms"), /Do not introduce the pathogen/);
});

test("treatment keeps exact source warning and instructs verbatim safety clauses", async () => {
  const diseases = diseaseDatasetSchema.parse(
    JSON.parse(await readFile(new URL("../data/processed/diseases.json", import.meta.url), "utf8")),
  );
  const disease = diseases.find((item) => item.id === 41)!;
  const projected = projectEducationalSearchOutput(
    JSON.stringify([{ document: disease }]),
    "treatment",
  );
  assert.ok(projected?.includes(disease.treatment));
  assert.ok(disease.warnings && projected?.includes(disease.warnings));
  const instructions = educationalResponseInstructions("treatment");
  assert.match(instructions, /verbatim from the retrieved source/);
  assert.match(
    instructions,
    /do not claim that every environmental, dietary, or monitoring intervention requires a prescription/,
  );
});
