# AnabulCare

Monorepo untuk aplikasi web, API, dan worker konsultasi kucing.

## Tech stack

| Part              | Tools                                              |
| ----------------- | -------------------------------------------------- |
| Monorepo          | pnpm workspaces                                    |
| `apps/api`        | Hono, Zod, `@hono/zod-validator`                   |
| `apps/web`        | React, Vite, Tailwind CSS, TanStack Router         |
| `packages/infra`  | Qdrant, embedding, Redis, BullMQ                   |
| `packages/worker` | Worker BullMQ untuk konsultasi                     |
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
│   ├── infra/                Dataset, Qdrant, antrean, dan SSE
│   │   └── src/
│   │       └── index.ts      Entry point paket
│   ├── worker/               Worker BullMQ (src/index.ts)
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
├── .env.example              Environment template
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

## Database

Prisma menyimpan akun, sesi, percobaan login, refresh token, dan profil kucing. Migrasi 20261223060000_auth_and_cats_only menghapus seluruh tabel percakapan, skrining, dan memori agen beserta datanya. Cadangkan data sebelum menerapkan migrasi ini.

## Infrastruktur konsultasi

Mesin konsultasi sudah dihapus. Riwayat chat dan skrining tidak lagi tersedia di API. Pesan baru ditolak sebelum masuk antrean. API mengembalikan HTTP 503 atau event SSE SERVICE_UNAVAILABLE sampai pemroses baru terpasang di packages/infra/src/queue/processor.ts.

Gunakan SUMOPOD_API_KEY dan SUMOPOD_BASE_URL untuk embedding. Jalankan ingest hanya untuk mengisi koleksi Qdrant.

```sh
pnpm knowledge:ingest
pnpm knowledge:search "perawatan harian kucing"
pnpm worker
```

Jalankan `pnpm worker` dari root. Worker menunggu tanpa mengambil job selama pemroses konsultasi belum tersedia.

| API              | Kegunaan                                      |
| ---------------- | --------------------------------------------- |
| `/v1/auth`       | Akun dan sesi                                 |
| `/v1/cats`       | Profil kucing                                 |
| `/v1/chats`      | Status job dan SSE, konsultasi belum tersedia |
| `/v1/screenings` | Daftar kosong untuk kompatibilitas UI         |
| `/v1/users`      | Administrasi pengguna dengan role `ADMIN`     |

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
