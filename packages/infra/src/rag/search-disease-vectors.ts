import { createVectorSearchTool } from "@anvia/core/vector-store";

import { ragConfig } from "../config/rag";
import { embeddingModel } from "../lib/embedding";
import { diseaseStore } from "../lib/qdrant";

export const searchDiseaseVectorsTool = createVectorSearchTool({
  name: "search_disease_vectors",
  description: "Cari kandidat penyakit kucing berdasarkan kemiripan makna dengan pertanyaan.",
  store: diseaseStore,
  model: embeddingModel,
  topK: ragConfig.retrieval.maxTopK,
});
