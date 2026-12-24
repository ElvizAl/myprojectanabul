import { ragConfig } from "../config/rag";
import { diseaseStore } from "../lib/qdrant";
import { diseaseFilter } from "./disease-aliases";

export async function searchDiseases(
  query: string,
  topK: number = ragConfig.retrieval.initialTopK,
) {
  const text = query.trim();
  if (!text) throw new Error("Query is required");
  if (!Number.isSafeInteger(topK) || topK < 1) throw new Error("Invalid topK");

  const filter = diseaseFilter(text);
  if (filter) {
    const { items } = await diseaseStore.inspect({ filter, limit: topK });
    if (items.length) {
      return items.map((item) => ({ ...item, matchType: "exact" as const, score: null }));
    }
  }

  // Only semantic search needs the embedding provider.
  const { searchDiseaseVectorsTool } = await import("./search-disease-vectors");
  const results = await searchDiseaseVectorsTool.call({ query: text, topK });
  return results.map((item) => ({ ...item, matchType: "semantic" as const }));
}
