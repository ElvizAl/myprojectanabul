import { readFile } from "node:fs/promises";
import { embedDocuments } from "@anvia/core/embeddings";

import { embeddingModel } from "../src/lib/embedding";
import { diseaseStore, qdrant } from "../src/lib/qdrant";

import { diseaseDatasetSchema, type Disease } from "../src/rag/disease.schema";
import { aliasMetadata } from "../src/rag/disease-aliases";

function buildEmbeddingText(disease: Disease) {
  return [
    `Penyakit: ${disease.name}`,
    `Nama alternatif: ${disease.alternateName}`,
    `Deskripsi: ${disease.description}`,
    `Ciri-ciri umum: ${disease.commonSigns}`,
    `Tanda khas: ${disease.characteristicSigns}`,
    `Tanda darurat: ${disease.emergencySigns}`,
  ].join("\n\n");
}

async function main() {
  const raw: unknown = JSON.parse(
    await readFile(new URL("../data/processed/diseases.json", import.meta.url), "utf8"),
  );

  const diseases = diseaseDatasetSchema.parse(raw);

  console.log(`Loaded ${diseases.length} diseases`);

  await diseaseStore.ensure();

  console.log("Collection ready");

  const { documents } = await embedDocuments({
    model: embeddingModel,

    documents: diseases,

    id: (disease) => String(disease.id),

    content: buildEmbeddingText,

    metadata: (disease) => ({
      diseaseId: disease.id,
      name: disease.name,
      slug: disease.slug,
      ...aliasMetadata(disease),
      knowledgeVersion: disease.knowledgeVersion,
    }),
  });

  console.log(`Embedded ${documents.length} diseases`);

  await diseaseStore.upsert({
    documents,
    providerOptions: {
      wait: true,
    },
  });

  console.log("Knowledge ingestion completed");
}

try {
  await main();
} finally {
  await qdrant.close();
}
