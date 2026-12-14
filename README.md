# Anvia Monorepo

Starter repo for **Devscale Indonesia — AI Product Engineering, Batch II**.

It provides three workspace packages ready to wire together: an agent package (`packages/agents`), a backend API (`apps/api`), and a frontend web app (`apps/web`).

## Tech stack

| Part              | Tools                                              |
| ----------------- | -------------------------------------------------- |
| Monorepo          | pnpm workspaces                                    |
| `apps/api`        | Hono, Zod, `@hono/zod-validator`                   |
| `apps/web`        | React, Vite, Tailwind CSS, TanStack Router         |
| `packages/agents` | `@anvia/core`, `@anvia/openai` (via OpenRouter)    |
| `packages/db`     | Prisma ORM v7, PostgreSQL (`@prisma/adapter-pg`)   |
| `packages/env`    | Zod server environment validation (`@anvia/env`)   |
| `packages/shared` | Shared Zod schemas & types (`@anvia/shared`)       |
| `packages/ui`     | shadcn/ui (`@base-ui/react`, Neutral, Tailwind v4) |
| Code quality      | TypeScript, oxlint, oxfmt                          |

## Project structure

```
anvia-monorepo/
├── apps/
│   ├── api/                  Backend (Hono) — http://localhost:3000
│   └── web/                  Frontend (React + Vite) — http://localhost:5173
├── packages/
│   ├── agents/               Agent package skeleton
│   │   └── src/
│   │       └── index.ts      runAgent()
│   ├── db/                   Database package (`@anvia/db`, Prisma ORM v7 + PostgreSQL)
│   │   ├── prisma/
│   │   │   └── schema.prisma Prisma schema
│   │   ├── prisma.config.ts  Prisma v7 config
│   │   └── src/              Prisma client & exports
│   ├── env/                  Shared env validation (`@anvia/env`)
│   │   └── src/
│   │       └── index.ts      envSchema, env
│   ├── shared/               Shared Zod schemas & types (`@anvia/shared`)
│   │   └── src/
│   │       ├── schemas/      Shared schemas (chat, common)
│   │       └── index.ts      Barrel exports
│   └── ui/                   Shared UI components (`@anvia/ui`, shadcn/ui Base UI + Neutral)
│       └── src/
│           ├── components/   shadcn/ui components
│           ├── hooks/        UI hooks
│           ├── lib/          utils & highlighter
│           └── styles/       globals.css (Tailwind v4 theme tokens)
├── .env.example              API key for the agent
└── package.json              root scripts
```

## Prerequisites

- Node.js 22 or newer
- pnpm (`npm i -g pnpm`)
- API key: [OpenRouter](https://openrouter.ai) for the model

## Getting started

```bash
# 1. Install dependencies
pnpm install

# 2. Add your API key
cp .env.example .env
# then fill in OPENROUTER_API_KEY

# 3. Run the API and web app together
pnpm dev
```

- API: http://localhost:3000
- Web: http://localhost:5173

The root `.env` is shared across the workspace via `dotenv-cli`: `pnpm dev` loads `.env` at the root, `apps/api` (and any future `packages/agents` scripts) use `dotenv -e ../../.env -- ...`, and `apps/web` also reads `VITE_*` variables via `envDir: "../.."`.

## The agent (`packages/agents`)

`runAgent()` creates an `Agent` instance backed by `@anvia/core` and `@anvia/openai` (via OpenRouter).

```ts
import { runAgent } from "@anvia/agents";

const stream = runAgent({
  prompt: "Halo!",
  instructions: "Kamu adalah asisten yang membantu.",
});
console.log(await stream.text);
```

## Scripts

Run these from the repo root.

| Command                             | What it does                         |
| ----------------------------------- | ------------------------------------ |
| `pnpm dev`                          | Run every app in dev mode            |
| `pnpm build`                        | Build every app                      |
| `pnpm typecheck`                    | Type-check every package             |
| `pnpm lint` / `pnpm lint:fix`       | Lint with oxlint                     |
| `pnpm format` / `pnpm format:check` | Format with oxfmt                    |
| `pnpm db:generate`                  | Generate Prisma Client               |
| `pnpm db:migrate`                   | Run Prisma migrations in dev         |
| `pnpm db:deploy`                    | Apply pending Prisma migrations      |
| `pnpm db:push`                      | Push Prisma schema without migration |
| `pnpm db:studio`                    | Open Prisma Studio                   |
