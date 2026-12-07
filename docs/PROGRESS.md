# StreamHub – Progress Log

_Last updated: 2026-12-07_

## Current position

**Steps 1.1 to 1.4 done: accounts work on the website. Next: Step 1.5 (Expo Android app with login on a phone).**

## Phase status

| Phase                                  | Status                                                                |
| -------------------------------------- | --------------------------------------------------------------------- |
| 0 – Requirements & architecture        | ✅ Done ([blueprint](00-technical-blueprint.md), approved 2026-12-06) |
| 1 – Setup, DB, backend, frontend, auth | 🚧 In progress                                                        |
| 2 – Web and mobile UI                  | 🚧 Web design preview done with sample data; mobile app not started   |
| 3 – 10                                 | ⏳ Not started                                                        |

## Phase 1 steps

| Step | What                                                                                                                                   | Status                                |
| ---- | -------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------- |
| 1.1  | Monorepo (pnpm + Turborepo), shared packages, Docker infra (Postgres 18 + pgvector, Valkey, SeaweedFS), verify scripts                 | ✅ Done – commit `d1ad75c`            |
| 1.2  | NestJS API skeleton, Prisma, `users` + `refresh_tokens` migration, `/api/v1/health`, validation, error format, logging, Swagger, tests | ✅ Done                               |
| 1.3  | Auth: register, login, session refresh, logout (Argon2id, JWT + rotating refresh tokens), rate limits in Valkey, tests                 | ✅ Done                               |
| 1.4  | Next.js web app, 6 main screens, login/register/profile                                                                                | ✅ Done                               |
| 1.5  | Expo Android skeleton + login on a physical phone                                                                                      | ⏭️ Next                               |
| 1.6  | GitHub Actions CI (lint, typecheck, test)                                                                                              | ⏳ Needs `workflow` scope on gh token |

## Decisions log

- All recommended options in blueprint §16 accepted.
- Repo public, MIT licence.
- [ADR-0001](adr/0001-phase1-foundation-choices.md): SeaweedFS instead of MinIO, PostgreSQL 18, TypeScript `~6.0.3`.
- Prisma pinned to `7.10.1` (npm `latest` is an 8.0 release candidate). Own zod validation pipe, because `nestjs-zod` does not support NestJS 12 yet.
- Web preview uses fictional titles and original SVG artwork (`apps/web/lib/sample-data.ts`). The player has no audio yet.

## Known gaps

- No "forgot password" or email verification yet: both need an email service.
- No breached-password check yet (blueprint §12).
- Sessions use cookies only. The Android app needs a token-based variant (step 1.5).
- Watchlist and liked songs live in the browser, not in the account.

## Pending owner actions

- [ ] Grant the `workflow` scope (`gh auth refresh -h github.com -s workflow`) before step 1.6.

## How to resume

```bash
cd ~/streamhub
pnpm install
pnpm infra:up && pnpm infra:verify
```

On a new machine, create `.env` from `.env.example` first (see the [runbook](runbooks/local-dev.md)).
