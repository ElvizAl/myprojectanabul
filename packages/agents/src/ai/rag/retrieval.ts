import { embedText } from "@anvia/core/embeddings";

import { ragConfig } from "../../config/rag";
import { getEmbeddingModel } from "../../lib/embedding";
import { diseaseStore } from "../../lib/qdrant";

export async function searchDiseases(query: string) {
  const { embedding } = await embedText({ model: getEmbeddingModel(), text: query });

  return diseaseStore.search({
    vector: embedding.vector,
    topK: ragConfig.retrieval.initialTopK,
  });
}
