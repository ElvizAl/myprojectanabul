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
  OPENROUTER_API_KEY: optionalSecret,
  REDIS_URL: z.url({ protocol: /^rediss?$/ }).default("redis://localhost:6379"),
  QDRANT_URL: z.url().default("http://localhost:6333"),
  CHAT_WORKER_CONCURRENCY: z.coerce.number().int().min(1).max(50).default(5),
  AGENT_PRODUCTION_BETA: z.enum(["true", "false"]).default("false"),
  LLM_BASE_URL: z.url().default("https://openrouter.ai/api/v1"),
  LLM_API_KEY: optionalSecret,
  LLM_MODEL: optionalSecret,
  LLM_REASONING_EFFORT: z.enum(["default", "low", "medium", "high"]).default("default"),
  LLM_MAX_TOKENS: z.coerce.number().int().min(512).max(32768).default(4096),
  LLM_RESPONSE_FORMAT: z.enum(["json_schema", "json_object"]).default("json_schema"),
  SUMOPOD_API_KEY: optionalSecret,
  SUMOPOD_BASE_URL: z.url().default("https://api.openai.com/v1"),
});

export type Env = z.infer<typeof envSchema>;

export const env = envSchema.parse(process.env);
