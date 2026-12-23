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

  const message = await app.request("/v1/chats/00000000-0000-4000-8000-000000000000/messages", {
    method: "POST",
    headers: { ...headers, "content-type": "application/json" },
    body: JSON.stringify({ message: "ping" }),
  });
  assert.equal(message.status, 401);
});

test("chat only exposes direct HTTP routes", () => {
  const paths = app.routes.map((route) => route.path);
  assert.ok(paths.includes("/v1/chats/:id/messages"));
  assert.equal(
    paths.some((path) => path.includes("/jobs/") || path.endsWith("/stream")),
    false,
  );
});
