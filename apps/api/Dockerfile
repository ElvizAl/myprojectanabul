FROM node:22-slim AS base

RUN apt-get update -y \
  && apt-get install -y --no-install-recommends ca-certificates openssl \
  && rm -rf /var/lib/apt/lists/*

ENV PNPM_HOME="/pnpm"
ENV PATH="$PNPM_HOME:$PATH"
RUN corepack enable && corepack prepare pnpm@12.11.2 --activate

WORKDIR /app

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/
COPY packages/infra/package.json packages/infra/
COPY packages/db/package.json packages/db/
COPY packages/env/package.json packages/env/
COPY packages/shared/package.json packages/shared/
COPY packages/ui/package.json packages/ui/
COPY packages/worker/package.json packages/worker/

RUN pnpm install --frozen-lockfile --filter @anvia/api... --filter @anvia/worker... --filter @anvia/db...

COPY packages/db packages/db
COPY packages/env packages/env
COPY packages/shared packages/shared
COPY packages/infra packages/infra
COPY packages/worker packages/worker
COPY apps/api apps/api

RUN pnpm --filter @anvia/db exec prisma generate \
  && chown -R node:node /app

ENV NODE_ENV=production
ENV PORT=3000
ENV XDG_CACHE_HOME=/tmp
ENV pnpm_config_manage_package_manager_versions=false

USER node
EXPOSE 3000

CMD ["./apps/api/node_modules/.bin/tsx", "apps/api/src/index.ts"]
