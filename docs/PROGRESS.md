# StreamHub – Progress Log

_Last updated: 2026-12-07_

## Current position

**Phase 1 → Step 1.2 done. Next: Step 1.3 (authentication: register, login, refresh, logout).**

## Phase status

| Phase                                  | Status                                                                |
| -------------------------------------- | --------------------------------------------------------------------- |
| 0 – Requirements & architecture        | ✅ Done ([blueprint](00-technical-blueprint.md), approved 2026-12-06) |
| 1 – Setup, DB, backend, frontend, auth | 🚧 In progress                                                        |
| 2 – 10                                 | ⏳ Not started                                                        |

## Phase 1 steps

| Step | What                                                                                                                                   | Status                                |
| ---- | -------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------- |
| 1.1  | Monorepo (pnpm + Turborepo), shared packages, Docker infra (Postgres 18 + pgvector, Valkey, SeaweedFS), verify scripts                 | ✅ Done – commit `d1ad75c`            |
| 1.2  | NestJS API skeleton, Prisma, `users` + `refresh_tokens` migration, `/api/v1/health`, validation, error format, logging, Swagger, tests | ✅ Done                               |
| 1.3  | Auth: register, login, refresh, logout (Argon2id, JWT rotation), rate limits stored in Valkey + tests                                  | ⏭️ Next                               |
| 1.4  | Next.js web skeleton + login/register pages                                                                                            | ⏳                                    |
| 1.5  | Expo Android skeleton + login on a physical phone                                                                                      | ⏳                                    |
| 1.6  | GitHub Actions CI (lint, typecheck, test)                                                                                              | ⏳ Needs `workflow` scope on gh token |

## Decisions log

- All recommended options in blueprint §16 accepted.
- Repo public, MIT licence.
- [ADR-0001](adr/0001-phase1-foundation-choices.md): SeaweedFS instead of MinIO, PostgreSQL 18, TypeScript `~6.0.3`.
- Prisma pinned to `7.10.1` (npm `latest` is an 8.0 release candidate). Own zod validation pipe, because `nestjs-zod` does not support NestJS 12 yet.

## Pending owner actions

- [ ] Grant the `workflow` scope (`gh auth refresh -h github.com -s workflow`) before step 1.6.

## How to resume

```bash
cd ~/streamhub
pnpm install
pnpm infra:up && pnpm infra:verify
```

On a new machine, create `.env` from `.env.example` first (see the [runbook](runbooks/local-dev.md)).
