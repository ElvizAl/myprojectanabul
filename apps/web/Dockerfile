FROM node:22-slim AS builder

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

RUN pnpm install --frozen-lockfile --filter @anvia/web...

COPY packages/shared packages/shared
COPY packages/ui packages/ui
COPY apps/web apps/web

ARG VITE_API_URL=/api
ENV VITE_API_URL=$VITE_API_URL

RUN pnpm --filter @anvia/web build

ARG RELEASE_SHA=local
RUN printf '%s\n' "$RELEASE_SHA" > apps/web/dist/release.txt

FROM caddy:2-alpine AS runner

COPY apps/web/Caddyfile /etc/caddy/Caddyfile
COPY --from=builder /app/apps/web/dist /srv

EXPOSE 80 443 443/udp
