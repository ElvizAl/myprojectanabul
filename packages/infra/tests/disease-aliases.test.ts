import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { matchesVectorFilter } from "@anvia/core/vector-store";
import { aliasMetadata, diseaseFilter } from "../src/rag/disease-aliases";
import { diseaseDatasetSchema } from "../src/rag/disease.schema";

const diseases = diseaseDatasetSchema.parse(
  JSON.parse(readFileSync(new URL("../data/processed/diseases.json", import.meta.url), "utf8")),
);
const metadata = diseases.map((disease) => ({
  slug: disease.slug,
  ...aliasMetadata(disease),
}));

function match(query: string) {
  const filter = diseaseFilter(query);
  if (!filter) return [];
  return metadata.filter((row) => matchesVectorFilter(row, filter)).map((row) => row.slug);
}

test("names, slugs and aliases resolve to one disease across the dataset", () => {
  for (const disease of diseases) {
    for (const name of [disease.slug, disease.name, disease.alternateName]) {
      if (!name) continue;
      for (const query of [name, ...name.split(/[,/]/)]) {
        assert.deepEqual(match(query), [disease.slug], query);
      }
    }
  }
});

test("case, separators and common shortened names are normalized", () => {
  assert.deepEqual(match("  FHV 1! "), match("FHV-1"));
  assert.deepEqual(match("panleukopenia"), ["panleukopenia-kucing"]);
  assert.deepEqual(match("Cryptosporidium"), ["kriptosporidiosis"]);
  assert.deepEqual(match("ibd"), ["penyakit-radang-usus"]);
});

test("partial names and symptom descriptions are not exact matches", () => {
  for (const query of ["kriptos", "cacing", "kucing saya muntah", "apa itu FIP?", "?!"]) {
    assert.deepEqual(match(query), [], query);
  }
});
