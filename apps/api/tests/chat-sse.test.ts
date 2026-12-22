import { redis } from "@anvia/infra/lib/redis";
import assert from "node:assert/strict";
import test from "node:test";
import { Hono } from "hono";
import { emitOutcome } from "@anvia/infra/streaming/stream.events";
import { chatStreamEventSchema, type ChatStreamEvent } from "@anvia/shared";
import { createChatSSE } from "../src/shared/utils/sse";

test("offline chat closes the SSE response once without a queued job", async () => {
  const app = new Hono().get("/", (c) => createChatSSE(c));
  const response = await app.request("/");
  assert.match(response.headers.get("content-type") ?? "", /text\/event-stream/);
  assert.equal(response.headers.get("x-job-id"), null);
  const events = (await response.text())
    .split("\n")
    .filter((line) => line.startsWith("data:"))
    .map((line) => chatStreamEventSchema.parse(JSON.parse(line.slice(5))));
  assert.deepEqual(
    events.map((event) => event.type),
    ["run_start", "error", "run_end"],
  );
  assert.equal(events[1]?.type === "error" && events[1].code, "SERVICE_UNAVAILABLE");
  assert.deepEqual(events[2], { type: "run_end", status: "FAILED" });
});

async function project(raw: unknown) {
  const events: ChatStreamEvent[] = [];
  const status = await emitOutcome(raw, async (event) => {
    events.push(chatStreamEventSchema.parse(event));
  });
  assert.equal(events.length, 1);
  return { status, event: events[0]! };
}

test("stored results expose only public fields and HTTP sources", async () => {
  const data = {
    type: "TEXT",
    message: "Contoh",
    urgency: "UNKNOWN",
    possibleConditions: [],
    recommendations: [],
    warnings: [],
    referenceDiseaseIds: [1],
    private: "hidden",
  };
  const references = [
    {
      diseaseId: 1,
      diseaseName: "Contoh",
      knowledgeVersion: 1,
      sources: [
        { name: "ok", url: "https://example.org" },
        { name: "bad", url: "javascript:void(0)" },
      ],
    },
  ];
  const { status, event } = await project({ type: "TEXT", data, references });
  assert.equal(status, "COMPLETED");
  assert.ok(event.type === "result");
  assert.equal("private" in event.data, false);
  assert.deepEqual(event.data.references[0]?.sources, [references[0]?.sources[0]]);
  assert.equal(
    (await project({ type: "TEXT", data: { ...data, message: "2 mg" } })).status,
    "FAILED",
  );
  assert.equal((await project({ type: "EMERGENCY" })).status, "EMERGENCY");
  assert.equal((await project({ type: "BLOCKED" })).status, "BLOCKED");
});

test("follow-up forms require a matching id and valid expiry", async () => {
  const form = {
    type: "FORM",
    interactionId: "a",
    expiresAt: "2027-01-01T00:00:00Z",
    interaction: { id: "a", type: "tool-question", questions: [{ id: "q", text: "Sejak kapan?" }] },
  };
  assert.equal((await project(form)).status, "WAITING_FOR_USER");
  assert.equal((await project({ ...form, interactionId: "b" })).status, "FAILED");
  assert.equal((await project({ ...form, expiresAt: "invalid" })).status, "FAILED");
});

const frame = (id: string, event: ChatStreamEvent) => [id, ["payload", JSON.stringify(event)]];

test("resume reads after the Redis cursor and stops at the first run_end", async (t) => {
  const cursors: unknown[] = [];
  t.mock.method(Object.getPrototypeOf(redis), "xread", async (...args: unknown[]) => {
    cursors.push(args.at(-1));
    return [
      [
        "stream",
        [
          frame("12-1", { type: "status", message: "Menunggu" }),
          frame("12-2", { type: "run_end", status: "CANCELLED" }),
          frame("12-3", { type: "run_end", status: "FAILED" }),
        ],
      ],
    ];
  });
  const app = new Hono().get("/", (c) => createChatSSE(c, { jobId: "test", afterId: "12-0" }));
  const response = await app.request("/");
  assert.equal(response.headers.get("x-job-id"), "test");
  const body = await response.text();
  assert.deepEqual(cursors, ["12-0"]);
  assert.match(body, /id: 12-1/);
  assert.match(body, /id: 12-2/);
  assert.match(body, /CANCELLED/);
  assert.doesNotMatch(body, /12-3|FAILED/);
});
