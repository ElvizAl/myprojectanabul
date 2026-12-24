import { z } from "zod";

const optionalSecret = z.preprocess(
  (value) => (value === "" ? undefined : value),
  z.string().min(1).optional(),
);

export const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  DATABASE_URL: z.string().min(1),
  JWT_SECRET: z.string().regex(/^[a-f0-9]{64}$/),
  JWT_EXPIRES_IN: z.coerce.number().int().positive().default(900),
  REFRESH_TOKEN_EXPIRES_IN: z.coerce.number().int().positive().default(604800),
  REDIS_URL: z.url({ protocol: /^rediss?$/ }).default("redis://localhost:6379"),
  QDRANT_URL: z.url().default("http://localhost:6333"),
  SUMOPOD_API_KEY: optionalSecret,
  SUMOPOD_BASE_URL: z.url().default("https://ai.sumopod.com/v1"),
  LLM_BASE_URL: z.preprocess(
    (value) => (value === "" ? undefined : value),
    z.url({ protocol: /^https?$/ }).optional(),
  ),
  LLM_API_KEY: optionalSecret,
  LLM_MODEL: z.string().trim().min(1).default("deepseek-v4.1-flash-1017"),
});

export type Env = z.infer<typeof envSchema>;

export const env = envSchema.parse(process.env);
