import { searchDiseases } from "../src/ai/rag/retrieval";
import { qdrant } from "../src/lib/qdrant";

const query = process.argv.slice(2).join(" ").trim();

if (!query) {
  throw new Error("Query is required");
}

try {
  const results = await searchDiseases(query);

  console.table(
    results.map((result) => ({
      id: result.id,
      disease: result.document.name,
      score: result.score.toFixed(4),
    })),
  );
} finally {
  await qdrant.close();
}
