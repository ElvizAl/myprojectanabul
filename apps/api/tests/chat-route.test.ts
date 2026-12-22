import test from "node:test";
import assert from "node:assert/strict";
import { app } from "../src/app";

test("the API reports healthy and protects the consultation routes", async () => {
  const health = await app.request("/health");
  assert.equal(health.status, 200);
  assert.deepEqual(await health.json(), { success: true, data: { status: "ok" } });

  const headers = { "x-forwarded-for": "127.0.0.1" };
  const chats = await app.request("/v1/chats", { headers });
  assert.equal(chats.status, 401);

  const stream = await app.request(
    "/v1/chats/00000000-0000-4000-8000-000000000000/messages/stream",
    {
      method: "POST",
      headers: { ...headers, "content-type": "application/json" },
      body: JSON.stringify({ message: "ping" }),
    },
  );
  assert.equal(stream.status, 401);
  const cancel = await app.request(
    "/v1/chats/00000000-0000-4000-8000-000000000000/jobs/test/cancel",
    { method: "POST", headers },
  );
  assert.equal(cancel.status, 401);
});
