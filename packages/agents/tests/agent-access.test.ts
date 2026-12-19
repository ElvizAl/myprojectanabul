import assert from "node:assert/strict";
import test from "node:test";
import { AppError } from "@anvia/shared";
import { assertAgentAccess } from "../src/chat/agent-access";

test("production refuses agent access when beta is disabled", () => {
  assert.throws(
    () => assertAgentAccess({ NODE_ENV: "production", AGENT_PRODUCTION_BETA: "false" }),
    (error) => error instanceof AppError && error.statusCode === 503,
  );
});

test("production accepts explicitly enabled educational beta", () => {
  assert.doesNotThrow(() =>
    assertAgentAccess({ NODE_ENV: "production", AGENT_PRODUCTION_BETA: "true" }),
  );
});

test("development and test modes retain existing access", () => {
  for (const NODE_ENV of ["development", "test"] as const) {
    assert.doesNotThrow(() => assertAgentAccess({ NODE_ENV, AGENT_PRODUCTION_BETA: "false" }));
  }
});
