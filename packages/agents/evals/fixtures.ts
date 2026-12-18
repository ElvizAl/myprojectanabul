import { prisma } from "@anvia/db";
import { chatService } from "../src/chat/chat.service";
import { deleteUserWithMemory } from "../src/lib/memory";

export function assertEvalDatabase() {
  const url = process.env.EVAL_DATABASE_URL;
  if (!url || process.env.NODE_ENV !== "test" || url !== process.env.DATABASE_URL) {
    throw new Error("Configure a dedicated evaluation database");
  }
  // Extra guard, not a replacement for dedicated credentials.
  if (!new URL(url).pathname.endsWith("_eval")) {
    throw new Error("Evaluation database name must end in _eval");
  }
}

export async function withEvalFixture<T>(
  operation: (fixture: { userId: string; chatId: string }) => Promise<T>,
): Promise<T> {
  assertEvalDatabase();

  const user = await prisma.user.create({
    data: {
      name: "Synthetic Evaluation",
      email: `${crypto.randomUUID()}@example.invalid`,
      passwordHash: "disabled-synthetic-evaluation-account",
    },
  });

  let chatId: string | undefined;
  let outcome: { ok: true; value: T } | { ok: false; error: unknown };

  try {
    const chat = await chatService.create(user.id, {
      title: "Synthetic evaluation",
    });
    chatId = chat.id;
    outcome = { ok: true, value: await operation({ userId: user.id, chatId }) };
  } catch (error) {
    outcome = { ok: false, error };
  }

  const cleanupErrors: unknown[] = [];

  if (chatId) {
    try {
      // Use existing chat deletion so lock and Anvia memory purge are enforced.
      await chatService.delete(user.id, chatId);
    } catch (error) {
      cleanupErrors.push(error);
    }
  }

  try {
    await deleteUserWithMemory(user.id);
  } catch (error) {
    cleanupErrors.push(error);
  }

  if (!outcome.ok) throw outcome.error;
  if (cleanupErrors.length > 0) {
    throw new AggregateError(cleanupErrors, "Evaluation fixture cleanup failed");
  }
  return outcome.value;
}
