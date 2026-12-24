import assert from "node:assert/strict";
import test from "node:test";
import { consultationResponseSchema } from "../src/modules/chat/api/consultation-response";

test("chat expects a direct reply, follow-up or error", () => {
  const form = {
    type: "interaction",
    interactionId: "a",
    questions: [{ id: "1", text: "Sejak kapan?" }],
    expiresAt: "2027-01-01T00:00:00Z",
  };
  const result = {
    type: "result",
    data: {
      type: "TEXT",
      message: "Halo",
      urgency: "UNKNOWN",
      possibleConditions: [],
      recommendations: [],
      warnings: [],
      referenceDiseaseIds: [],
    },
  };
  for (const response of [
    form,
    result,
    { type: "error", code: "UNAVAILABLE", message: "Belum tersedia" },
  ]) {
    assert.ok(consultationResponseSchema.safeParse(response).success);
  }
  assert.equal(
    consultationResponseSchema.safeParse({ status: "QUEUED", jobId: "1" }).success,
    false,
  );
  assert.equal(consultationResponseSchema.safeParse({ ...form, questions: [] }).success, false);
});
