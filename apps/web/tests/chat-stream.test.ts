import assert from "node:assert/strict";
import test from "node:test";
import type { ChatStreamEvent } from "@anvia/shared";
import { readChatStream } from "../src/modules/chat/api/chat-stream";

const encoder = new TextEncoder();

function chunks(bytes: Uint8Array, size: number) {
  return new ReadableStream<Uint8Array>({
    start(controller) {
      for (let i = 0; i < bytes.length; i += size) controller.enqueue(bytes.slice(i, i + size));
      controller.close();
    },
  });
}

test("receives split UTF-8 SSE frames, ignores keepalive, tracks the Redis cursor", async () => {
  const events: ChatStreamEvent[] = [];
  const ids: string[] = [];
  const body =
    ': keepalive\r\n\r\nid: 1-0\r\ndata: {"type":"run_start"}\r\n\r\nid: 1-1\r\ndata: {"type":"status","message":"Memeriksa kucing 🐱"}\r\n\r\nid: 1-2\r\ndata: {"type":"run_end","status":"COMPLETED"}\r\n\r\n';
  await readChatStream(
    chunks(encoder.encode(body), 1),
    (event) => events.push(event),
    (id) => ids.push(id),
  );
  assert.deepEqual(events, [
    { type: "run_start" },
    { type: "status", message: "Memeriksa kucing 🐱" },
    { type: "run_end", status: "COMPLETED" },
  ]);
  assert.deepEqual(ids, ["1-0", "1-1", "1-2"]);
});

test("a disconnect before run_end fails while retaining the last complete cursor", async () => {
  const ids: string[] = [];
  const body = 'id: 2-0\ndata: {"type":"run_start"}\n\nid: 2-1\ndata: {"type":"status"';
  await assert.rejects(
    readChatStream(
      chunks(encoder.encode(body), 8),
      () => undefined,
      (id) => ids.push(id),
    ),
    /before run_end/,
  );
  assert.deepEqual(ids, ["2-0"]);
});

test("rejects events outside the shared public event schema", async () => {
  const body = 'id: 3-0\ndata: {"type":"unknown"}\n\n';
  await assert.rejects(
    readChatStream(chunks(encoder.encode(body), 16), () => assert.fail("invalid event delivered")),
  );
});
