import { createMiddleware, type Message } from "@anvia/core";
import { agentResponseSchema } from "@anvia/shared";
import {
  normalizeEducationalInput,
  projectEducationalSearchOutput,
  type EducationalAspect,
} from "./educational-grounding";

const PURE_GREETING_PATTERN =
  /^(?:halo|hai|hi|hello|selamat\s+(?:pagi|siang|sore|malam)|permisi|terima\s+kasih|makasih|thanks?)[\s!.,?]*$/i;

const GENERAL_INTRO_GREETING_PATTERN =
  /^(?:halo|hai|hi|hello)\b[^?]{0,80}\b(?:bertanya|tanya)\b.*\bkesehatan\s+kucing\b[^?]*$/i;

const SCREENING_ONBOARDING_PATTERN =
  /\b(?:bagaimana|gimana|cara)\s+(?:memulai|mulai)\s+skrining\b/i;

// A selected cat creates a screening even when the user only wants a definition.
const EDUCATIONAL_QUESTION =
  /^(?:(?:halo|hai|dok)[, ]+)?(?:apa(?:kah)? itu|apa yang dimaksud dengan|jelaskan(?: tentang)?|(?:apa(?: saja)? |bagaimana )?(?:gejala(?: umum)?|tanda-tanda|penyebab|pencegahan|pengobatan|cara mencegah|cara mengobati)) [^?!.]+[?!.]*$/i;
const PERSONAL_OR_SCREENING =
  /\b(?:saya|aku|kucingku|anabulku|punyaku|dia|profil|skrining|screening|mengalami|kemarin|tadi|sejak|sudah|lagi sakit)\b/i;

const aspectQuestion =
  /^(?:(?:apa(?: saja)?|gimana|bagaimana|cara) )?(?:ciri(?:[- ]ciri)?|tanda(?:[- ]tanda)?|gejala|penanganan|pengobatan|terapi|perawatan|(?:cara )?(?:mengobati|mencegah)|pencegahan|diobati|dicegah)(?:nya)?(?: (.+))?$/i;
const previousSubject =
  /^(?:apa(?: aja| saja)?|gimana|bagaimana|(?:yang |di |dari )?(?:chat|pesan|penyakit|jawaban)(?: yang)? (?:di ?atas|tadi|sebelumnya|itu)|yang tadi|tadi|itu)$/i;

export function isEducationalFollowUp(input: string) {
  const text = normalizeEducationalInput(input)
    .replace(/[?!.]+$/, "")
    .trim()
    .replace(/ (?:ya|dong|sih|nih)$/, "");
  const match = aspectQuestion.exec(text);
  return !!match && (!match[1] || previousSubject.test(match[1]));
}

// History identifies the topic only. A new search must provide this run's evidence.
export function lastEducationalDisease(history: readonly Message[]) {
  for (let i = history.length - 1; i >= 0; i--) {
    const item = history[i];
    if (item?.role !== "assistant") continue;
    const text =
      typeof item.content === "string"
        ? item.content
        : item.content.map((part) => (part.type === "text" ? part.text : "")).join("");
    if (!text.trim()) continue;
    try {
      const answer = agentResponseSchema.safeParse(JSON.parse(text));
      if (!answer.success) continue;
      const { type, referenceDiseaseIds } = answer.data;
      return type === "TEXT" && referenceDiseaseIds.length === 1
        ? referenceDiseaseIds[0]
        : undefined;
    } catch {
      // Blocked replies can be stored as plain text.
      continue;
    }
  }
  return undefined;
}
/**
 * Returns true when an educational-mode input should ground itself with a single
 * search_diseases call before generating a response (skipping pure greetings and onboarding).
 */
export const shouldRequireEducationalSearch = (input: string, activeScreening = false): boolean => {
  const normalized = normalizeEducationalInput(input);
  if (normalized.length === 0) {
    return false;
  }

  if (activeScreening) {
    if (isEducationalFollowUp(normalized)) return true;
    const question = normalized.replace(/[?!.]+$/, "");
    return (
      !PERSONAL_OR_SCREENING.test(normalized) &&
      (EDUCATIONAL_QUESTION.test(normalized) ||
        (!/[?!.]/.test(question) && aspectQuestion.test(question)))
    );
  }

  return !(
    PURE_GREETING_PATTERN.test(normalized) ||
    GENERAL_INTRO_GREETING_PATTERN.test(normalized) ||
    SCREENING_ONBOARDING_PATTERN.test(normalized)
  );
};

export const educationalSearchMiddleware = (
  evidence: { size(): number },
  educationalAspect: EducationalAspect,
  resolvePreviousTopic?: (id: number) => Promise<string | undefined>,
) => {
  let topic: string | undefined;
  return createMiddleware({
    async onCompletionRequest({ turn, request }) {
      if (request.tools.length === 0) {
        return undefined;
      }

      if (turn === 1 && evidence.size() === 0) {
        if (resolvePreviousTopic) {
          const id = lastEducationalDisease(request.chatHistory);
          topic = id === undefined ? undefined : await resolvePreviousTopic(id);
          if (!topic) {
            return {
              request: {
                ...request,
                toolChoice: "none",
                instructions:
                  (request.instructions ?? "") +
                  "\nThe topic is ambiguous. Return TEXT asking which disease the user means. Include no clinical claims or references.",
              },
            };
          }
        }
        const searchOnlyTools = request.tools.filter((tool) => tool.name === "search_diseases");
        if (searchOnlyTools.length === 0) {
          return undefined;
        }

        return {
          request: {
            ...request,
            tools: searchOnlyTools,
            toolChoice: "required",
            outputSchema: undefined,
          },
        };
      }

      if (evidence.size() > 0) {
        return {
          request: {
            ...request,
            toolChoice: "none",
          },
        };
      }

      return undefined;
    },

    onToolInput({ toolName }) {
      if (topic && toolName === "search_diseases") {
        return { args: { query: topic, topK: 1 } };
      }
    },
    onToolOutput({ toolName, result }) {
      if (toolName !== "search_diseases") {
        return undefined;
      }

      return projectEducationalSearchOutput(result, educationalAspect);
    },
  });
};
