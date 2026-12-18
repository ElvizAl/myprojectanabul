# AnabulCare

Monorepo untuk aplikasi web, API, dan worker konsultasi kucing.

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
│   ├── agents/               Agent, RAG, queue worker, dan evaluasi
│   │   └── src/
│   │       └── index.ts      Entry point paket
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
│   │       ├── schemas/      Shared schemas (auth, cats, chat, user)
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

## Pengembangan lokal

Gunakan Node.js 22 dan pnpm sesuai versi di `package.json`. Salin `.env.example` ke `.env` dan gunakan alamat `localhost` untuk PostgreSQL, Redis, dan Qdrant saat API dijalankan di luar Docker.

```sh
pnpm install
docker compose up -d postgres redis qdrant
pnpm db:generate
pnpm db:migrate
pnpm dev
```

Web tersedia di http://localhost:5173 dan API di http://localhost:3000.

## Konsultasi dan agent

Isi konfigurasi model `LLM_MODEL` dan `LLM_API_KEY` atau `OPENROUTER_API_KEY`. Isi `SUMOPOD_API_KEY` dan sesuaikan `SUMOPOD_BASE_URL` untuk embedding. Masukkan dataset referensi ke koleksi Qdrant sebelum mencoba pertanyaan yang memerlukan pencarian.

Jika worker melaporkan `AgentStructuredOutputError`, periksa `phase` di log. Untuk `truncated`, sesuaikan `LLM_MAX_TOKENS` (default 4096; sesuaikan dengan batas model). Untuk `parse` atau `schema` pada provider yang tidak mendukung JSON Schema secara andal, coba `LLM_RESPONSE_FORMAT=json_object`. Mode ini hanya mengubah format request provider; validasi schema dan guardrail agent tetap berlaku. Restart API dan worker setelah mengubah `.env`.

```sh
pnpm knowledge:ingest
pnpm knowledge:search "perawatan harian kucing"
pnpm worker
```

Jalankan worker di terminal terpisah dari API. API menerbitkan hasil agent melalui SSE. Operasi agent berjalan di lingkungan pengembangan dan pengujian sesuai guardrail backend asal.

| API              | Kegunaan                                             |
| ---------------- | ---------------------------------------------------- |
| `/v1/auth`       | Akun dan sesi                                        |
| `/v1/cats`       | Profil kucing                                        |
| `/v1/chats`      | Percakapan, pesan, pertanyaan lanjutan, job, dan SSE |
| `/v1/screenings` | Riwayat screening per akun                           |
| `/v1/users`      | Administrasi pengguna dengan role `ADMIN`            |

Evaluasi tersedia lewat `pnpm eval smoke` atau `pnpm eval full`. Gunakan file `.env.eval` di root dengan `NODE_ENV=test`, database khusus berakhiran `_eval` yang sudah dimigrasi, dan URL database yang sama pada `DATABASE_URL` dan `EVAL_DATABASE_URL`. Contoh konfigurasi model penilai dan Lens ada di `.env.example`.

Setiap metrik memiliki suite Lens tersendiri (`anabulcare-eval-v3-<metric>` dengan tanda hubung). `pnpm eval full` menjalankan kedelapan suite secara berurutan; `pnpm eval full faithfulness` atau `pnpm eval full answer_relevancy` hanya menjalankan satu suite. Pilihan grup `rag`, `conversation`, dan `safety` tetap tersedia. Setiap suite menjalankan agent secara independen, sehingga total panggilan agent meningkat dibandingkan suite gabungan sebelumnya. Dataset, versi, dan threshold tetap sama.

Catatan fase dari backend lama ada di `packages/agents/docs`. Gunakan perintah pnpm di atas untuk menjalankan monorepo.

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
