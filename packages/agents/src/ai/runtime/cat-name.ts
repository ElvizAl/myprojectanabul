import { agentResponseSchema, type StreamEmitter } from "@anvia/shared";
import { getToolMessage } from "../streaming/tool-messages";

// Only standalone identity questions may skip the clinical conversation.
const nameQuestion =
  /^(?:(?:halo|hai|dok|tolong)[, ]+)?(?:(?:siapa|apa)(?:kah)? (?:nama(?:nya)? )?(?:kucing|anabul)(?:ku| (?:saya|aku|yang dipilih))|(?:nama )?(?:kucing|anabul)(?:ku| (?:saya|aku)) (?:namanya )?(?:siapa|apa)|sebutkan nama (?:kucing|anabul)(?:ku| (?:saya|aku)))(?: (?:ya|dong|nih))?[?!.]*$/i;

export const isCatNameQuestion = (input: string) =>
  nameQuestion.test(input.normalize("NFKC").trim().replace(/\s+/g, " "));

type ProfileTool = {
  name: string;
  call(
    args: Record<string, never>,
  ): Promise<{ available: boolean; name?: string }> | { available: boolean; name?: string };
};

export async function answerCatName(tool: ProfileTool | null, emit?: StreamEmitter) {
  let message =
    "Belum ada profil kucing yang dipilih di chat ini. Mulai chat baru dan pilih profil kucingmu dulu.";
  if (tool) {
    const name = tool.name;
    await emit?.({ type: "tool_start", tool: name, message: getToolMessage(name, "start")! });
    let success = false;
    try {
      const profile = await tool.call({});
      if (profile.available && profile.name?.trim()) {
        message = "Nama kucing kamu adalah " + profile.name.trim() + ".";
        success = true;
      }
    } finally {
      await emit?.({
        type: "tool_end",
        tool: name,
        success,
        message: getToolMessage(name, success ? "end" : "error")!,
      });
    }
    if (!success) message = "Nama kucing tidak tersedia di profil yang dipilih.";
  }
  return agentResponseSchema.parse({
    type: "TEXT",
    message,
    urgency: "UNKNOWN",
    possibleConditions: [],
    recommendations: [],
    warnings: [],
    referenceDiseaseIds: [],
  });
}
