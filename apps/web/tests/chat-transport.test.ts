import assert from "node:assert/strict";
import test from "node:test";
import { createChatTransport } from "../src/modules/chat/api/chat-transport";

test("streams only the latest user message and forwards cancellation", async () => {
  const controller = new AbortController();
  const transport = createChatTransport(async function* (id, endpoint, body, signal) {
    assert.equal(id, "cat-chat");
    assert.equal(endpoint, "messages");
    assert.deepEqual(body, { message: "Halo" });
    assert.equal(signal, controller.signal);
    yield { type: "run_start" };
    yield { type: "status", message: "Memeriksa" };
    yield { type: "run_end", status: "COMPLETED" };
  });
  const frames = [];
  for await (const frame of transport.send({
    request: {
      type: "messages",
      messages: [
        { role: "user", content: "Previous" },
        {
          role: "user",
          content: [{ type: "text", text: "Halo" }],
          metadata: { chatId: "cat-chat" },
        },
      ],
    },
    abortSignal: controller.signal,
  }))
    frames.push(frame);
  assert.deepEqual(
    frames.map((frame) => frame.eventId),
    [0, 1, 2, 3, 4],
  );
  assert.equal(frames[0]?.type, "stream_start");
  assert.equal(frames.at(-1)?.type, "stream_end");
  assert.deepEqual(
    frames.flatMap((frame) =>
      frame.type === "stream_event" && frame.event.type === "data" ? [frame.event.data] : [],
    ),
    [
      { type: "run_start" },
      { type: "status", message: "Memeriksa" },
      { type: "run_end", status: "COMPLETED" },
    ],
  );
});

test("routes structured answers to the existing interaction exactly once", async () => {
  const response = { type: "tool-question", answers: [{ questionId: "q1", value: "Ya" }] };
  let calls = 0;
  const transport = createChatTransport(async function* (id, endpoint, body) {
    calls++;
    assert.equal(id, "chat");
    assert.equal(endpoint, "interactions/a%2Fb");
    assert.deepEqual(body, response);
    yield { type: "run_end", status: "COMPLETED" };
  });
  for await (const frame of transport.send({
    request: {
      type: "messages",
      messages: [
        {
          role: "user",
          content: JSON.stringify(response),
          metadata: { chatId: "chat", interactionId: "a/b" },
        },
      ],
    },
  }))
    assert.ok(frame.streamId);
  assert.equal(calls, 1);
});
