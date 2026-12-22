import type { AnyClientTransport } from "@anvia/react";
import { answerInteractionSchema, type ChatStreamEvent } from "@anvia/shared";

type Stream = (
  id: string,
  endpoint: string,
  body: unknown,
  signal: AbortSignal,
) => AsyncIterable<ChatStreamEvent>;

// Anvia owns one live turn. The server owns history and Redis replay cursors.
export function createChatTransport(stream: Stream): AnyClientTransport {
  return {
    async *send({ request, abortSignal }) {
      const message = request.type === "messages" ? request.messages.at(-1) : undefined;
      if (message?.role !== "user") throw new Error("Missing chat message");
      const part =
        typeof message.content === "string"
          ? { type: "text" as const, text: message.content }
          : message.content[0];
      const id = message.metadata?.chatId;
      const interactionId = message.metadata?.interactionId;
      if (typeof id !== "string" || part?.type !== "text") throw new Error("Invalid chat request");
      const interaction = typeof interactionId === "string";
      const endpoint = interaction
        ? `interactions/${encodeURIComponent(interactionId)}`
        : "messages";
      const body = interaction
        ? answerInteractionSchema.parse(JSON.parse(part.text))
        : { message: part.text };
      const streamId = crypto.randomUUID();
      let eventId = 0;
      yield {
        type: "stream_start",
        protocol: "anvia.client.v3",
        streamId,
        eventId: 0,
        resumable: false,
      };
      for await (const data of stream(
        id,
        endpoint,
        body,
        abortSignal ?? new AbortController().signal,
      )) {
        yield {
          type: "stream_event",
          streamId,
          eventId: ++eventId,
          event: { type: "data", name: "consultation", runId: streamId, transient: true, data },
        };
      }
      yield { type: "stream_end", streamId, eventId: ++eventId, status: "completed" };
    },
  };
}
