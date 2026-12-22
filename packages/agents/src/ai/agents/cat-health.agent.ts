import { Agent } from "@anvia/core";
import { env } from "@anvia/env";

import type { AgentContext } from "../context/context.schema";
import { contextService } from "../context/context.service";
import {
  createEvidenceLedger,
  createEvidenceStore,
  createMedicalGuardrails,
} from "../guardrails/index";
import { CAT_HEALTH_INSTRUCTIONS } from "../prompts/cat-health.prompt";
import { detectEducationalAspect, educationalResponseInstructions } from "./educational-grounding";
export {
  detectEducationalAspect,
  projectEducationalSearchOutput,
  type EducationalAspect,
} from "./educational-grounding";
import { agentResponseSchema } from "@anvia/shared";
import { createCatHealthTools } from "../tools/index";
import { aiConfig } from "../../config/ai";
import { lensObserver } from "../../lib/lens";
import { getLlm } from "../../lib/llm";
import { createChatMemory } from "../../lib/memory";
import { jsonObjectOutputMiddleware } from "../runtime/structured-output.middleware";
import { reasoningEffortMiddleware } from "../runtime/reasoning.middleware";

import {
  educationalSearchMiddleware,
  isEducationalFollowUp,
  shouldRequireEducationalSearch,
} from "./educational-search";
import { diseaseStore } from "../../lib/qdrant";
export { shouldRequireEducationalSearch } from "./educational-search";

export const createCatHealthAgent = async (context: AgentContext, currentUserInput: string) => {
  const screening = context.screeningId ? await contextService.get(context) : null;

  const isTerminalScreening =
    screening !== null &&
    (screening.status === "COMPLETED" ||
      screening.status === "EMERGENCY" ||
      screening.status === "CANCELLED");

  const evidence = createEvidenceLedger();

  const store = createEvidenceStore(evidence, async () =>
    context.screeningId ? (await contextService.get(context)).contextVersion : null,
  );

  const isEducationalMode = !context.catId || !context.screeningId || isTerminalScreening;
  const enforceEducationalSearch = shouldRequireEducationalSearch(
    currentUserInput,
    !isEducationalMode,
  );
  const educationalAspect = detectEducationalAspect(currentUserInput);
  const followUp = isEducationalFollowUp(currentUserInput);

  const agent = new Agent({
    id: aiConfig.agent.id,

    name: aiConfig.agent.name,

    model: getLlm(),

    instructions:
      CAT_HEALTH_INSTRUCTIONS +
      (enforceEducationalSearch
        ? (followUp
            ? "\nThe user asks about the last discussed disease. Use the fresh search result only. If no subject is identified, ask for the disease name."
            : "\nFor this educational question, search for the subject of the latest message only.") +
          " Return TEXT with current search references. Do not continue the screening." +
          educationalResponseInstructions(educationalAspect)
        : ""),

    maxTurns: aiConfig.agent.maxTurns,

    maxTokens: aiConfig.agent.maxTokens,

    temperature: aiConfig.agent.temperature,

    retries: aiConfig.agent.retries,

    outputSchema: agentResponseSchema,

    memory: {
      store: createChatMemory(context.userId, context.chatId),

      savePolicy: "turn",
    },

    context: [
      {
        id: "application-context",

        text: JSON.stringify({
          screeningAvailable: screening !== null,

          screeningStatus: screening?.status ?? null,

          isTerminalScreening,

          catProfileAvailable: context.catId !== null,

          workingMemory: screening?.workingMemory ?? null,

          clarificationRounds: screening?.clarificationRounds ?? 0,

          maxClarificationRounds: aiConfig.screening.maxClarificationRounds,

          contextVersion: screening?.contextVersion ?? null,

          retrievedContextVersion: screening?.retrievedContextVersion ?? null,

          requiresCurrentEvidence: true,
          educationalQuestion: enforceEducationalSearch,
        }),
      },
    ],

    tools: createCatHealthTools(context, store, currentUserInput, evidence, {
      isTerminalScreening,
    }),

    guardrails: createMedicalGuardrails(evidence),

    middlewares: [
      reasoningEffortMiddleware(env.LLM_REASONING_EFFORT),
      ...(enforceEducationalSearch
        ? [
            educationalSearchMiddleware(
              evidence,
              educationalAspect,
              followUp
                ? async (id) => {
                    const [row] = await diseaseStore.get({ documentIds: [String(id)] });
                    return row?.document.id === id ? row.document.name : undefined;
                  }
                : undefined,
            ),
          ]
        : []),
      ...(env.LLM_RESPONSE_FORMAT === "json_object" ? [jsonObjectOutputMiddleware] : []),
    ],

    observability: {
      observers: { lens: lensObserver },
      primaryTrace: "lens",
    },

    lifecycle: {
      async onToolFinish(event) {
        console.info("[Agent Tool]", {
          name: event.toolName,
          success: event.success,
          durationMs: event.durationMs,
        });

        if (event.toolName !== "search_diseases") {
          return;
        }

        if (
          event.success &&
          !enforceEducationalSearch &&
          context.screeningId &&
          !isTerminalScreening &&
          evidence.size() > 0
        ) {
          const version = evidence.getVersion();
          if (version !== null) {
            await contextService.markRetrieved(context, version);
          }
        }
      },
    },
  });

  return { agent, evidence };
};
