import { rateLimiter } from "hono-rate-limiter";
import { AppError } from "../errors/app.error";
import { getClientIp } from "../utils/client-ip";
import { failure } from "../utils/response";

type RateLimitOptions = {
  limit: number;
  windowMs: number;
};

export const rateLimit = ({ limit, windowMs }: RateLimitOptions) => {
  return rateLimiter({
    limit,
    windowMs,

    standardHeaders: "draft-6",

    keyGenerator: (c) => {
      const ip = getClientIp(c);

      if (!ip) {
        throw new AppError("Unable to identify client", 503);
      }

      return ip;
    },

    handler: (c) => {
      return c.json(failure("Too many requests"), 429);
    },
  });
};
