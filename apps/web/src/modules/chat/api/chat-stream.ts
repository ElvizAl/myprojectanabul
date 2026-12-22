import { chatStreamEventSchema, type ChatStreamEvent } from "@anvia/shared";

export async function* iterateChatStream(
  stream: ReadableStream<Uint8Array>,

  onCursor?: (id: string) => void,
) {
  const reader = stream.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const frames = buffer.split(/\r?\n\r?\n/);
      buffer = frames.pop() ?? "";
      for (const frame of frames) {
        const lines = frame.split(/\r?\n/);
        const payload = lines
          .filter((line) => line.startsWith("data:"))
          .map((line) => line.slice(5).replace(/^ /, ""))
          .join("\n");
        if (!payload) continue;
        const event = chatStreamEventSchema.parse(JSON.parse(payload));
        yield event;
        const id = lines
          .find((line) => line.startsWith("id:"))
          ?.slice(3)
          .trim();
        if (id && /^\d+-\d+$/.test(id)) onCursor?.(id);
        if (event.type === "run_end") return;
      }
    }
    throw new Error("Chat stream ended before run_end");
  } finally {
    await reader.cancel().catch(() => undefined);
    reader.releaseLock();
  }
}

export async function readChatStream(
  stream: ReadableStream<Uint8Array>,
  onEvent: (event: ChatStreamEvent) => void,
  onCursor?: (id: string) => void,
) {
  for await (const event of iterateChatStream(stream, onCursor)) onEvent(event);
}
