import test from "node:test";
import assert from "node:assert/strict";
import { createTool } from "@anvia/core";
import { z } from "zod";
import type { ChatStreamEvent } from "@anvia/shared";
import { answerCatName, isCatNameQuestion } from "../src/ai/runtime/cat-name";

test("both identity questions read the current profile on every turn", async () => {
  let calls = 0;
  const profile = createTool({
    name: "get_cat_profile",
    description: "Read selected cat",
    inputSchema: z.object({}),
    async handler() {
      return { available: true, name: ++calls === 1 ? "dd" : "Milo", medicalHistory: "private" };
    },
  });
  for (const [input, name] of [
    ["siapa kucing saya", "dd"],
    ["siapa nama kucing saya", "Milo"],
  ]) {
    assert.ok(isCatNameQuestion(input));
    const events: ChatStreamEvent[] = [];
    const data = await answerCatName(profile, async (event) => {
      events.push(event);
    });
    assert.equal(data.message, "Nama kucing kamu adalah " + name + ".");
    assert.deepEqual(
      events.map((e) => e.type),
      ["tool_start", "tool_end"],
    );
    assert.ok(events.every((e) => "tool" in e && e.tool === "get_cat_profile"));
    assert.doesNotMatch(JSON.stringify([data, events]), /private/);
  }
  assert.equal(calls, 2);
});

test("no selected profile asks for selection without a fake lookup", async () => {
  const result = await answerCatName(null, async () => assert.fail("unexpected tool event"));
  assert.match(result.message, /pilih profil/);
});

test("other questions and symptoms stay in the normal flow", () => {
  assert.ok(isCatNameQuestion("  SIAPA   nama kucingku? "));
  for (const input of [
    "apa itu koksidioisis kucing",
    "siapa nama kucing saya dan dia muntah",
    "kucing saya sakit",
    "siapa nama kucing saya? dia sesak napas",
  ]) {
    assert.equal(isCatNameQuestion(input), false);
  }
});

test("a failed lookup closes tool activity without inventing a name", async () => {
  const events: ChatStreamEvent[] = [];
  await assert.rejects(
    answerCatName(
      {
        name: "get_cat_profile",
        async call() {
          throw new Error("failed");
        },
      },
      async (e) => {
        events.push(e);
      },
    ),
    /failed/,
  );
  assert.ok(events[1]?.type === "tool_end" && events[1].success === false);
});
