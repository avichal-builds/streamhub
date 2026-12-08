# Local development runbook

## Prerequisites

| Tool             | Version | Check                    |
| ---------------- | ------- | ------------------------ |
| Node.js          | 24 LTS  | `node -v`                |
| pnpm             | 10.x    | `pnpm -v`                |
| Docker + Compose | 29 / v5 | `docker compose version` |

FFmpeg, PostgreSQL and Python do **not** need to be installed on the host; they run in Docker.

## First-time setup

```bash
cd ~/streamhub
pnpm install
cp .env.example .env          # then replace every "change-me" (openssl rand -hex 24)
pnpm infra:up                 # starts Postgres, Valkey, SeaweedFS and creates buckets
pnpm infra:verify             # should end with "All infrastructure checks passed."
```

## Daily commands

| Command                        | What it does                          |
| ------------------------------ | ------------------------------------- |
| `pnpm infra:up`                | Start the infrastructure (idempotent) |
| `pnpm infra:down`              | **Stop** the containers; data is kept |
| `pnpm infra:ps`                | Show status                           |
| `pnpm infra:logs`              | Follow logs                           |
| `pnpm infra:verify`            | Health and security checks            |
| `pnpm typecheck` / `pnpm test` | Check the whole monorepo              |

Nothing starts automatically on boot (`restart: "no"`), so StreamHub uses no RAM when you are not working on it.

## API

```bash
pnpm infra:up
pnpm --filter @streamhub/shared build     # once, and after changing packages/shared
pnpm --filter @streamhub/api db:deploy    # apply migrations
pnpm --filter @streamhub/api dev
```

- Health: http://127.0.0.1:4100/api/v1/health
- Swagger docs (not in production): http://127.0.0.1:4100/api/docs
- New migration after editing `apps/api/prisma/schema.prisma`: `pnpm --filter @streamhub/api db:migrate --name what_changed`
- `pnpm test` needs the infrastructure running. It only uses the `streamhub_test` database.

## Website

```bash
pnpm --filter @streamhub/web dev     # http://localhost:4200
```

Everything needs the API running, and music and movies also need internet: the website forwards `/api/v1/*` to it (`apps/web/proxy.ts`, `API_INTERNAL_URL`, default `http://127.0.0.1:4100`). Open the site as `localhost`, the origin listed in `WEB_ORIGINS`.

## YouTube catalogue

Put a free YouTube Data API v3 key in `.env` as `YOUTUBE_API_KEY`. The API fills the catalogue by itself while it runs and continues after a restart. "Sync paused … quota" in the log means the daily limit is used up; it resets at midnight Pacific time and the sync goes on by itself.

Search suggestions come from the `search_terms` materialized view, which the API rebuilds after a sync (twice a day at most).

## Services and ports (localhost only)

| Service                  | Host port | Memory limit | Notes                                                         |
| ------------------------ | --------- | ------------ | ------------------------------------------------------------- |
| PostgreSQL 18 + pgvector | 55432     | 512 MB       | DBs: `streamhub`, `streamhub_test`                            |
| Valkey 9.2               | 56379     | 128 MB       | Password required, `noeviction`                               |
| SeaweedFS S3             | 59000     | 384 MB       | Buckets: `streamhub-raw` (private uploads), `streamhub-media` |
| SeaweedFS filer UI       | 59001     | –            | Browse stored files: http://127.0.0.1:59001                   |

Connect with any SQL client: host `127.0.0.1`, port `55432`, user/password from `.env`.

## Isolation guarantees

- Docker project name `streamhub`: its own network and volumes (`streamhub_pg_data`, `streamhub_valkey_data`, `streamhub_storage_data`).
- No other project's containers, networks or volumes are touched.

## Danger zone

Deleting **all** StreamHub data (only StreamHub's own volumes):

```bash
docker compose --env-file .env -f infra/compose/docker-compose.yml down -v
```
