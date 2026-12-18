import { z } from "zod";
import { Check, CircleAlert, LoaderCircle } from "lucide-react";
import type { ChatMessagePart, ChatToolPart } from "../types/chat.types";

const toolLabels: Record<string, string> = {
  get_cat_profile: "Membaca profil kucing",
  search_diseases: "Mencari referensi kesehatan",
  get_disease_details: "Memeriksa detail penyakit",
  update_screening_context: "Memperbarui informasi gejala",
  assess_screening_context: "Menilai informasi yang tersedia",
  ask_questions: "Melengkapi informasi",
};

export function ToolActivity({
  parts,
  waiting,
}: {
  parts: ReadonlyArray<ChatMessagePart>;
  waiting: boolean;
}) {
  const tools = parts.filter((part): part is ChatToolPart => part.type === "tool");
  if (tools.length === 0) return null;

  return (
    <div aria-label="Aktivitas AnabulCare" className="mb-4 flex flex-col gap-2">
      {tools.map((tool) => {
        const done = tool.state === "output-available";
        const failed = tool.state === "error";
        const label = toolLabels[tool.toolName] ?? tool.toolName.replaceAll("_", " ");

        const urgency =
          done && tool.toolName === "assess_urgency"
            ? z
                .object({
                  level: z.string(),
                  nextAction: z.string(),
                  source: z.url(),
                })
                .safeParse(tool.output)
            : null;

        return (
          <div key={tool.id} className="flex flex-col items-start gap-2">
            <div
              role="status"
              className="flex w-fit items-center gap-2 rounded-xl border border-[#dce1d4] bg-[#f4f6ef] px-3 py-2 text-xs text-[#52684a]"
            >
              {failed ? (
                <CircleAlert size={14} className="shrink-0 text-red-700" />
              ) : done ? (
                <Check size={14} className="shrink-0" />
              ) : (
                <LoaderCircle size={14} className="shrink-0 animate-spin" />
              )}
              <span>{label}</span>
              <span className="text-[#737a70]">
                {failed
                  ? "Gagal"
                  : done
                    ? "Selesai"
                    : waiting && tool.toolName === "ask_questions"
                      ? "Menunggu jawaban"
                      : "Berjalan…"}
              </span>
            </div>
            {urgency?.success && urgency.data.level === "emergency" && (
              <div
                role="alert"
                className="max-w-xl rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm leading-6 text-red-900"
              >
                <p>{urgency.data.nextAction}</p>
                <a
                  href={urgency.data.source}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-2 inline-block text-xs underline"
                >
                  Referensi kondisi darurat: Cornell
                </a>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
