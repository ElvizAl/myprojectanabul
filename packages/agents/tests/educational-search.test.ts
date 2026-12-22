import assert from "node:assert/strict";
import test from "node:test";
import { Agent, createTool, type Message } from "@anvia/core";
import { OpenAIClient } from "@anvia/openai";
import { agentResponseSchema } from "@anvia/shared";
import { z } from "zod";
import {
  educationalSearchMiddleware,
  isEducationalFollowUp,
  lastEducationalDisease,
  shouldRequireEducationalSearch,
} from "../src/ai/agents/educational-search";
import { jsonObjectOutputMiddleware } from "../src/ai/runtime/structured-output.middleware";
import { detectEducationalAspect } from "../src/ai/agents/educational-grounding";

function reply(ids: number[]): Message {
  const text = JSON.stringify({
    type: "TEXT",
    message: "Jawaban edukasi",
    urgency: "UNKNOWN",
    possibleConditions: [],
    recommendations: [],
    warnings: [],
    referenceDiseaseIds: ids,
  });
  return { role: "assistant", content: [{ type: "text", text }] };
}

test("recognizes signs questions while keeping explicit topics and personal symptoms separate", () => {
  for (const input of [
    "ciri cirinya apa",
    "ciri ciri chat diatas",
    "Ciri-ciri chat di atas?",
    "gejalanya?",
    "apa saja tanda-tandanya",
  ]) {
    assert.ok(shouldRequireEducationalSearch(input, true), input);
    assert.ok(isEducationalFollowUp(input), input);
    assert.equal(detectEducationalAspect(input), "symptoms");
  }
  assert.ok(shouldRequireEducationalSearch("ciri ciri kriptosporidiosis", true));
  assert.equal(isEducationalFollowUp("ciri ciri kriptosporidiosis"), false);
  assert.equal(shouldRequireEducationalSearch("ciri ciri kucing saya sakit", true), false);
  assert.equal(lastEducationalDisease([reply([1]), reply([2, 3])]), undefined);
  assert.equal(lastEducationalDisease([reply([1]), reply([])]), undefined);
  assert.equal(lastEducationalDisease([reply([1]), reply([2])]), 2);
  assert.ok(shouldRequireEducationalSearch("ciri-ciri penyakit tadi", true));
});

test("ambiguous history requests clarification without a disease lookup", async () => {
  const middleware = educationalSearchMiddleware({ size: () => 0 }, "symptoms", async () => {
    assert.fail("must not guess between diseases");
  });
  const request = {
    chatHistory: [reply([1, 2])],
    documents: [],
    tools: [{ name: "search_diseases", description: "Search", parameters: { type: "object" } }],
  };
  const change = await middleware.onCompletionRequest?.({
    turn: 1,
    request,
    originalRequest: request,
  });
  assert.equal(change?.request?.toolChoice, "none");
  assert.match(change?.request?.instructions ?? "", /asking which disease/);
});

test("a selected cat still allows fresh educational searches on consecutive messages", () => {
  const conversation = [
    "halo",
    "siapa nama kucing saya",
    "apa itu panleukopenia Kucing",
    "apa itu koksidioisis kucing",
  ];
  assert.deepEqual(
    conversation.map((text) => shouldRequireEducationalSearch(text, true)),
    [false, false, true, true],
  );
  for (const input of [
    "apa itu skrining?",
    "apa gejala kucing saya?",
    "kucingku muntah",
    "apa itu panleukopenia? Kucing saya lemas",
  ]) {
    assert.equal(shouldRequireEducationalSearch(input, true), false);
  }
  assert.equal(shouldRequireEducationalSearch("Apa saja gejala umum koksidiosis?", true), true);
  assert.equal(shouldRequireEducationalSearch("halo"), false);
  assert.equal(shouldRequireEducationalSearch("bagaimana pencegahannya?"), true);
});

test("the provider must call search before generating a validated answer on each topic", async () => {
  const searches: string[] = [];
  for (const [topic, input] of [
    ["panleukopenia", "apa itu panleukopenia kucing"],
    ["koksidioisis", "apa itu koksidioisis kucing"],
    ["kriptosporidiosis", "ciri cirinya apa"],
    ["kriptosporidiosis", "treatmetnya gimana ya"],
  ] as const) {
    const followUp = isEducationalFollowUp(input);
    let calls = 0;
    let retrieved = false;
    const model = new OpenAIClient({
      apiKey: "mock",
      baseUrl: "https://example.invalid/v1",
      fetch: async (_url, init) => {
        const body = JSON.parse(String(init?.body));
        const first = ++calls === 1;
        if (first) {
          assert.equal(body.tool_choice, "required");
          assert.deepEqual(
            body.tools.map((item: { function: { name: string } }) => item.function.name),
            ["search_diseases"],
          );
          assert.equal(body.response_format, undefined);
        } else {
          assert.ok(retrieved);
          assert.equal(body.response_format.type, "json_object");
          assert.equal(body.tool_choice, "none");
        }
        const message = first
          ? {
              role: "assistant",
              content: null,
              tool_calls: [
                {
                  id: "call1",
                  type: "function",
                  function: {
                    name: "search_diseases",
                    arguments: JSON.stringify({ query: followUp ? input : topic }),
                  },
                },
              ],
            }
          : {
              role: "assistant",
              content: JSON.stringify({
                type: "TEXT",
                message: topic,
                urgency: "UNKNOWN",
                possibleConditions: [],
                recommendations: [],
                warnings: [],
                referenceDiseaseIds: [1],
              }),
            };
        return Response.json({
          id: "mock",
          object: "chat.completion",
          created: 1,
          model: "mock",
          choices: [{ index: 0, message, finish_reason: first ? "tool_calls" : "stop" }],
          usage: { prompt_tokens: 10, completion_tokens: 10, total_tokens: 20 },
        });
      },
    }).completionModel({ modelId: "mock", api: "chat" });
    const agent = new Agent({
      id: "mock",
      model,
      outputSchema: agentResponseSchema,
      retries: { maxAttempts: 1 },
      tools: [
        createTool({
          name: "search_diseases",
          description: "search",
          inputSchema: z.object({ query: z.string(), topK: z.number().optional() }),
          async handler({ query, topK }) {
            if (followUp) assert.equal(topK, 1);
            retrieved = true;
            searches.push(query);
            return topic;
          },
        }),
        createTool({
          name: "get_cat_profile",
          description: "profile",
          inputSchema: z.object({}),
          async handler() {
            throw new Error("unexpected profile lookup");
          },
        }),
      ],
      middlewares: [
        educationalSearchMiddleware(
          { size: () => Number(retrieved) },
          detectEducationalAspect(input),
          followUp ? async (id) => (id === 2 ? "kriptosporidiosis" : "koksidioisis") : undefined,
        ),
        jsonObjectOutputMiddleware,
      ],
    });
    const result = await agent.generate(
      followUp
        ? {
            messages: [
              { role: "user", content: "apa itu koksidioisis" },
              reply([1]),
              { role: "user", content: "apa itu kriptosporidiosis" },
              reply([2]),
              { role: "user", content: input },
            ],
          }
        : { prompt: input },
    );
    assert.equal(result.type, "response");
    assert.equal(calls, 2);
  }
  assert.deepEqual(searches, [
    "panleukopenia",
    "koksidioisis",
    "kriptosporidiosis",
    "kriptosporidiosis",
  ]);
});

test("treatment and prevention follow-ups reuse the topic without overriding an explicit disease", () => {
  for (const text of [
    "treatmetnya gimana ya",
    "Treatment-nya gimana ya?",
    "bagaimana pengobatannya?",
    "cara mengobatinya",
    "gimana penanganannya dong",
  ]) {
    assert.ok(shouldRequireEducationalSearch(text, true), text);
    assert.ok(isEducationalFollowUp(text), text);
    assert.equal(detectEducationalAspect(text), "treatment", text);
  }
  assert.ok(isEducationalFollowUp("pencegahannya gimana ya?"));
  assert.equal(detectEducationalAspect("pencegahannya gimana ya?"), "prevention");
  assert.equal(isEducationalFollowUp("treatment koksidioisis"), false);
  assert.ok(shouldRequireEducationalSearch("treatment koksidioisis", true));
  assert.equal(shouldRequireEducationalSearch("treatment kucing saya yang muntah", true), false);
  assert.equal(detectEducationalAspect("gejala dan treatmentnya"), "general");
});
