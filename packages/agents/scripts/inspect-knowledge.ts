import { readFile } from "node:fs/promises";
import { diseaseDatasetSchema, diseaseSchema } from "../src/ai/rag/disease.schema";
import { diseaseStore, qdrant } from "../src/lib/qdrant";

const ids = [...new Set(process.argv.slice(2))];
if (!ids.length || ids.some((id) => !/^\d+$/.test(id))) {
  throw new Error("Provide one or more numeric disease IDs");
}
const fields = [
  "name",
  "alternateName",
  "description",
  "commonSigns",
  "characteristicSigns",
  "emergencySigns",
  "treatment",
  "prevention",
  "warnings",
  "knowledgeVersion",
] as const;

try {
  const source = diseaseDatasetSchema.parse(
    JSON.parse(await readFile(new URL("../data/processed/diseases.json", import.meta.url), "utf8")),
  );
  const rows = await diseaseStore.get({ documentIds: ids });
  const indexed = rows.map((row) => diseaseSchema.parse(row.document));
  for (const id of ids) {
    const local = source.find((disease) => String(disease.id) === id);
    const stored = indexed.find((disease) => String(disease.id) === id);
    if (!local || !stored) {
      console.info(JSON.stringify({ id, localFound: !!local, indexedFound: !!stored }, null, 2));
      process.exitCode = 1;
      continue;
    }
    const differences = fields
      .filter((field) => local[field] !== stored[field])
      .map((field) => ({ field, local: local[field], indexed: stored[field] }));
    console.info(
      JSON.stringify(
        {
          id,
          name: stored.name,
          matches: differences.length === 0,
          differences,
          indexed: {
            commonSigns: stored.commonSigns,
            treatment: stored.treatment,
            warnings: stored.warnings,
          },
        },
        null,
        2,
      ),
    );
    if (differences.length) process.exitCode = 1;
  }
} finally {
  await qdrant.close();
}
