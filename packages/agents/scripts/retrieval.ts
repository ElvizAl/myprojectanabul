import { retrieveDocuments } from "@anvia/core/vector-store";

import { getEmbeddingModel } from "../src/lib/embedding";
import { diseaseStore } from "../src/lib/qdrant";
import { ragConfig } from "../src/config/rag";

export async function searchDiseases(query: string, topK = ragConfig.retrieval.initialTopK) {
  return retrieveDocuments({
    store: diseaseStore,
    model: getEmbeddingModel(),
    query,
    topK,
  });
}
