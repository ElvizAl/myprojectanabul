import { getConnInfo } from "@hono/node-server/conninfo";
import type { Context } from "hono";

export function getClientIp(c: Context): string | undefined {
  const forwardedFor = c.req.header("x-forwarded-for")?.split(",")[0]?.trim();
  if (forwardedFor) {
    return forwardedFor;
  }

  const realIp = c.req.header("x-real-ip")?.trim();
  if (realIp) {
    return realIp;
  }

  try {
    return getConnInfo(c).remote.address;
  } catch {
    return undefined;
  }
}
