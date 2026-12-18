import { Client } from "pg";

const rawUrl = process.env.EVAL_DATABASE_URL;
if (!rawUrl || process.env.NODE_ENV !== "test" || rawUrl !== process.env.DATABASE_URL) {
  throw new Error("Configure matching dedicated evaluation database URLs and NODE_ENV=test");
}

const url = new URL(rawUrl);
const database = decodeURIComponent(url.pathname.slice(1));
if (
  !/^postgres(?:ql)?:$/.test(url.protocol) ||
  !["localhost", "127.0.0.1", "[::1]"].includes(url.hostname)
) {
  throw new Error("Automatic database setup is restricted to local PostgreSQL");
}
if (!/^[a-zA-Z0-9_]+_eval$/.test(database)) {
  throw new Error("Evaluation database must have a safe name ending in _eval");
}

url.pathname = "/postgres";
const client = new Client({ connectionString: url.toString(), connectionTimeoutMillis: 5000 });

try {
  await client.connect();
  const result = await client.query("SELECT 1 FROM pg_database WHERE datname = $1", [database]);
  if (result.rowCount === 0) {
    try {
      await client.query(`CREATE DATABASE "${database}"`);
      console.info(`Created evaluation database ${database}`);
    } catch (error) {
      if (
        typeof error !== "object" ||
        error === null ||
        !("code" in error) ||
        error.code !== "42P04"
      )
        throw error;
      console.info(`Evaluation database ${database} already exists`);
    }
  } else {
    console.info(`Evaluation database ${database} already exists`);
  }
} catch (error) {
  const code =
    typeof error === "object" && error !== null && "code" in error ? String(error.code) : "unknown";
  console.error(
    `Evaluation database setup failed (${code}). Check local PostgreSQL and credentials.`,
  );
  process.exitCode = 1;
} finally {
  await client.end().catch(() => undefined);
}
