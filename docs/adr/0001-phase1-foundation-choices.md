# ADR-0001: Phase 1 foundation choices

- Status: Accepted
- Date: 2026-12-06

## Context

While setting up the monorepo and local infrastructure (Phase 1.1), three details from the blueprint had to be pinned against the actual state of the ecosystem in December 2026.

## Decisions

### 1. Local object storage: SeaweedFS instead of MinIO

MinIO stopped publishing free community Docker images and binaries in 2025, so its images no longer receive updates. **SeaweedFS** (Apache-2.0) is actively maintained, speaks the same S3 API and runs in a single container using ~30 MB RAM.
Because the application only talks to the S3 API, production can still use Cloudflare R2 or Oracle Object Storage with no code changes.

### 2. PostgreSQL 18 instead of 16

PostgreSQL 18 is the current stable major with a full year of patches behind it. It is supported by pgvector 0.8.7 and by the managed free tiers we may use later (Neon, Supabase). PostgreSQL 19 is too new.

### 3. TypeScript pinned to `~6.0.3`, not 7.x

TypeScript 7 (the new Go-based compiler) is out, but typescript-eslint supports `<6.1` and the NestJS CLI ships with `~6.0`. Version 6.0 is the bridge release that is compatible with both. We will revisit once the ecosystem supports 7.

## Consequences

- `pnpm infra:up` starts Postgres 18 + pgvector, Valkey 9.2 and SeaweedFS 4.56, all pinned to exact versions.
- Upgrading any of them is a deliberate change with its own commit.
