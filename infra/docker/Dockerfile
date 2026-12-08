# One image for the API, the website and the database migrations.
# The commands are in infra/compose/docker-compose.prod.yml.
FROM node:24-bookworm-slim
RUN apt-get update \
  && apt-get install -y --no-install-recommends openssl ca-certificates \
  && rm -rf /var/lib/apt/lists/* \
  && npm install -g pnpm@10.26.0
WORKDIR /app
RUN chown node:node /app
USER node
ENV NEXT_TELEMETRY_DISABLED=1 CHECKPOINT_DISABLE=1
COPY --chown=node:node . .
RUN pnpm install --frozen-lockfile \
  && pnpm exec turbo run build --concurrency=1 \
  && rm -rf apps/web/.next/cache
ENV NODE_ENV=production
