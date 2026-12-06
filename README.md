# StreamHub

An open-source entertainment platform that brings music, movies & series, and user videos together in one app, for **Android** and the **web**.

> 🚧 Early development. Currently in **Phase 1** (project setup and authentication).

## What it will do

- 🎵 **Music**: search, playlists, queue, shuffle/repeat, background playback with lock-screen controls
- 🎬 **Movies & series**: catalogue, seasons/episodes, trailers, watchlist, continue watching
- 📺 **Videos**: creator uploads (FFmpeg → HLS), channels, likes, comments, subscriptions
- 🔎 **Unified search** across our own content and authorised external sources
- 🤖 **AI**: semantic search, recommendations, smart playlists (open-source models)

## Content policy

StreamHub only streams content we own, content that is licensed to us, or openly licensed / public-domain content. External sources such as YouTube are used **only** through their official APIs and players, and their terms are respected: no downloading, no audio extraction, no ad blocking, no DRM bypass.

## Tech stack

Expo (React Native) · Next.js · NestJS · PostgreSQL + pgvector · Valkey + BullMQ · FFmpeg/HLS · Python FastAPI (AI) · Docker

## Getting started

```bash
pnpm install
cp .env.example .env   # fill in secrets
pnpm infra:up && pnpm infra:verify
```

See the [local development runbook](docs/runbooks/local-dev.md).

## Documentation

- [Technical blueprint](docs/00-technical-blueprint.md)
- [Architecture decisions](docs/adr/)
- [Local development runbook](docs/runbooks/local-dev.md)
- [Progress log](docs/PROGRESS.md)

## License

[MIT](LICENSE) © 2026 Avichal Tiwari

## Roadmap

See §14 of the [blueprint](docs/00-technical-blueprint.md#14-development-roadmap).
