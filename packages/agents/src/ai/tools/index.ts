import type { VectorStore } from "@anvia/core/vector-store";

import type { AgentContext } from "../context/context.schema";
import type { EvidenceLedger } from "../guardrails/evidence";
import type { Disease } from "../rag/disease.schema";
import { askQuestionsTool } from "./ask-questions.tool";
import { createAssessContextTool } from "./assess-context.tool";
import { createGetCatProfileTool } from "./get-cat-profile.tool";
import { getDiseaseDetailsTool } from "./get-disease-details.tool";
import { createSearchDiseasesTool } from "./search-diseases.tool";
import { createUpdateContextTool } from "./update-context.tool";

export const createCatHealthTools = (
  context: AgentContext,
  store: VectorStore<Disease>,
  currentUserInput: string,
  evidence: EvidenceLedger,
  options?: { isTerminalScreening?: boolean },
) => {
  const knowledgeTools = [createSearchDiseasesTool(store), getDiseaseDetailsTool];

  // Educational chat or terminal screening follow-up: read-only knowledge tools.
  if (!context.catId || !context.screeningId || options?.isTerminalScreening) {
    return knowledgeTools;
  }

  // Active health screening chat.
  return [
    createGetCatProfileTool(context),
    ...knowledgeTools,
    createUpdateContextTool(context, currentUserInput),
    createAssessContextTool(context, evidence),
    askQuestionsTool,
  ];
};
