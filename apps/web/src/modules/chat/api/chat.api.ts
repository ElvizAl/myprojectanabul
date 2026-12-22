import { publicResultDataSchema, type CreateChatInput } from "@anvia/shared";
import { isAxiosError } from "axios";
import { apiClient } from "@/shared/lib/api-client";
import type { ChatConversation, ChatInteractionRequest, ChatMessage } from "../types/chat.types";
import { iterateChatStream } from "./chat-stream";

const path = "/v1/chats";
type Success<T> = { success: true; data: T };
type List<T> = { items: T[]; meta: { totalPages: number } };
type ChatRow = Omit<ChatConversation, "catName"> & { cat: { name: string } | null };
type HistoryRow = { position: number; role: ChatMessage["role"]; content: string };

function conversation({ id, title, updatedAt, catId, cat }: ChatRow): ChatConversation {
  return { id, title, updatedAt, catId, catName: cat?.name ?? null };
}

export const chatApi = {
  async list(signal: AbortSignal) {
    const rows = new Map<string, ChatConversation>();
    let pages = 1;
    for (let page = 1; page <= pages; page++) {
      const { data } = await apiClient.get<Success<List<ChatRow>>>(path, {
        params: { page, limit: 50 },
        signal,
      });
      for (const chat of data.data.items) rows.set(chat.id, conversation(chat));
      pages = data.data.meta.totalPages;
    }
    return [...rows.values()];
  },

  async create(input: CreateChatInput, signal: AbortSignal) {
    const { data } = await apiClient.post<Success<ChatRow>>(path, input, { signal });
    return conversation(data.data);
  },

  async change(id: string, title?: string) {
    if (title === undefined) await apiClient.delete(path + "/" + id);
    else await apiClient.patch(path + "/" + id, { title });
  },
  async cancel(id: string, job: string) {
    await apiClient.post(path + "/" + id + "/jobs/" + encodeURIComponent(job) + "/cancel", {});
  },
  async history(id: string, signal: AbortSignal) {
    const [history, pending, screening] = await Promise.all([
      apiClient.get<Success<{ items: HistoryRow[] }>>(`${path}/${id}/messages`, { signal }),
      apiClient.get<Success<{ interaction: ChatInteractionRequest; expiresAt: string } | null>>(
        `${path}/${id}/interactions/pending`,
        { signal },
      ),
      apiClient
        .get<Success<{ result: unknown } | null>>(`/v1/screenings/chat/${id}`, { signal })
        .catch((error: unknown) => {
          if (isAxiosError(error) && error.response?.status === 404) return null;
          throw error;
        }),
    ]);
    const messages: ChatMessage[] = history.data.data.items.map(({ position, role, content }) => ({
      id: String(position),
      role,
      text: content,
      parts: [],
    }));
    const saved = publicResultDataSchema.safeParse(screening?.data.data?.result);
    if (saved.success) {
      for (let index = messages.length - 1; index >= 0; index--) {
        const message = messages[index];
        if (message?.role === "assistant" && message.text === saved.data.message) {
          messages[index] = { ...message, result: saved.data };
          break;
        }
      }
    }
    const interaction = pending.data.data;
    return {
      messages,
      pending: interaction
        ? { ...interaction.interaction, expiresAt: interaction.expiresAt }
        : null,
      screening: saved.success ? saved.data : null,
    };
  },

  async *stream(
    id: string,
    endpoint: string,
    body: unknown,
    signal: AbortSignal,
    onJob?: (jobId: string) => void,
  ) {
    // The server may continue a queued job after a client disconnects. Never retry the POST.
    const streamSignal = AbortSignal.any([signal, AbortSignal.timeout(180_000)]);
    const options = {
      adapter: "fetch",
      responseType: "stream" as const,
      headers: { Accept: "text/event-stream" },
      signal: streamSignal,
    };
    const response = await apiClient.post<ReadableStream<Uint8Array>>(
      `${path}/${id}/${endpoint}/stream`,
      body,
      options,
    );
    const jobId = response.headers["x-job-id"];
    if (typeof jobId === "string" && endpoint === "messages") onJob?.(jobId);
    let lastId: string | undefined;
    let stream = response.data;
    for (let attempt = 0; ; attempt++) {
      try {
        yield* iterateChatStream(stream, (cursor) => {
          lastId = cursor;
        });
        return;
      } catch (error) {
        if (streamSignal.aborted || typeof jobId !== "string" || attempt >= 3) throw error;
        // Resume only the existing job, not the original message request.
        const resumed = await apiClient.get<ReadableStream<Uint8Array>>(
          `${path}/${id}/jobs/${encodeURIComponent(jobId)}/stream`,
          { ...options, params: lastId ? { after: lastId } : undefined },
        );
        stream = resumed.data;
      }
    }
  },
};
