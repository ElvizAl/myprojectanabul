import assert from "node:assert/strict";
import test from "node:test";
import { Agent } from "@anvia/core";
import { AgentStructuredOutputError } from "@anvia/core/agent";
import { Usage } from "@anvia/core/completion";
import { OpenAIClient } from "@anvia/openai";
import { agentResponseSchema } from "@anvia/shared";
import { jsonObjectOutputMiddleware } from "../src/ai/runtime/structured-output.middleware";
import { reasoningEffortMiddleware } from "../src/ai/runtime/reasoning.middleware";
import { mapStreamError, structuredOutputDiagnostics } from "../src/ai/streaming/stream.errors";

const response = {
  type: "TEXT",
  message: "Halo!",
  urgency: "UNKNOWN",
  possibleConditions: [],
  recommendations: [],
  warnings: [],
  referenceDiseaseIds: [],
};

function mockAgent(content: string, jsonObject: boolean, effort: "default" | "high" = "default") {
  const requests: unknown[] = [];
  const payloads: Record<string, unknown>[] = [];
  const model = new OpenAIClient({
    apiKey: "fake-test-key",
    baseUrl: "https://example.invalid/v1",
    fetch: async (_input, init) => {
      const payload = JSON.parse(String(init?.body));
      payloads.push(payload);
      requests.push(payload.response_format);
      return Response.json({
        id: "mock-completion",
        object: "chat.completion",
        created: 1,
        model: "test-model",
        choices: [{ index: 0, message: { role: "assistant", content }, finish_reason: "stop" }],
        usage: { prompt_tokens: 10, completion_tokens: 20, total_tokens: 30 },
      });
    },
  }).completionModel({ modelId: "test-model", api: "chat" });
  const agent = new Agent({
    id: "test",
    model,
    outputSchema: agentResponseSchema,
    retries: { maxAttempts: 1 },
    middlewares: [
      reasoningEffortMiddleware(effort),
      ...(jsonObject ? [jsonObjectOutputMiddleware] : []),
    ],
  });
  return { agent, requests, payloads };
}

test("reasoning effort is forwarded to the gateway and default omits the parameter", async () => {
  for (const compatible of [false, true]) {
    for (const effort of ["default", "high"] as const) {
      const { agent, payloads } = mockAgent(JSON.stringify(response), compatible, effort);
      const outcome = await agent.generate({ prompt: "Halo" });
      assert.equal(outcome.type, "response");
      const payload = payloads[0];
      assert.ok(payload);
      if (effort === "high") assert.equal(payload.reasoning_effort, "high");
      else assert.equal(Object.hasOwn(payload, "reasoning_effort"), false);
      assert.equal(
        (payload.response_format as { type: string }).type,
        compatible ? "json_object" : "json_schema",
      );
    }
  }
});

test("native structured output and JSON object compatibility both produce validated results", async () => {
  for (const compatible of [false, true]) {
    const { agent, requests } = mockAgent(JSON.stringify(response), compatible);
    const outcome = await agent.generate({ prompt: "Halo" });
    assert.equal(outcome.type, "response");
    if (outcome.type === "response") assert.deepEqual(outcome.output, response);
    assert.equal(
      (requests[0] as { type: string }).type,
      compatible ? "json_object" : "json_schema",
    );
  }
});

test("JSON object mode still rejects missing required fields", async () => {
  const { agent } = mockAgent(JSON.stringify({ message: "not a complete response" }), true);
  await assert.rejects(agent.generate({ prompt: "Halo" }), (error) => {
    assert.ok(error instanceof AgentStructuredOutputError);
    assert.equal(error.phase, "schema");
    assert.equal(mapStreamError(error).code, "MODEL_OUTPUT_INVALID");
    const diagnostic = JSON.stringify(structuredOutputDiagnostics(error));
    assert.match(diagnostic, /schemaIssues/);
    assert.doesNotMatch(diagnostic, /not a complete response/);
    return true;
  });
});

test("truncation exposes safe diagnostics instead of unvalidated model output", () => {
  const error = new AgentStructuredOutputError({
    phase: "truncated",
    attempt: 3,
    maxAttempts: 3,
    outputLength: 0,
    normalizedLength: 0,
    outputFormat: "raw",
    attemptUsage: Usage.empty(),
    usage: Usage.empty(),
    finishReason: "length",
  });
  assert.equal(mapStreamError(error).code, "MODEL_OUTPUT_TRUNCATED");
  assert.equal(structuredOutputDiagnostics(error).phase, "truncated");
});
