# StreamHub – Progress Log

_Last updated: 2026-12-11_

## Current position

**Steps 1.1 to 1.4 done. Bollywood songs, full Hindi films (YouTube) and indie music (Audius) play on the website. Likes, playlists and watch history are saved to the account, and films continue where they were left. Web series and TV serials have their own section. Live since 2026-12-10 at https://streamhub-avichal.vercel.app (Vercel + Render + Neon, no card; [runbook](runbooks/live-free.md)). The site is called **AviStream** for visitors (the repo keeps the name streamhub) and installs as an app (PWA) from the browser. Next: Step 1.5 (Android app).**

## Phase status

| Phase                                  | Status                                                                                                 |
| -------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| 0 – Requirements & architecture        | ✅ Done ([blueprint](00-technical-blueprint.md), approved 2026-12-06)                                  |
| 1 – Setup, DB, backend, frontend, auth | 🚧 In progress                                                                                         |
| 2 – Web and mobile UI                  | 🚧 Web done with real content; mobile app not started                                                  |
| 3 – Music                              | 🚧 Audius catalogue, search and web player done; own uploads and Android background playback to do     |
| 4 – Movies                             | 🚧 Full Hindi films and 84 web series and TV serials from official YouTube channels; own uploads to do |
| 5 – 10                                 | ⏳ Not started                                                                                         |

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
- [ADR-0002](adr/0002-music-from-audius.md): music from Audius, verified artists only.
- [ADR-0003](adr/0003-bollywood-from-youtube.md): Bollywood songs and films through the official YouTube API and player.
- 2026-12-11: search covers all of YouTube. A search with fewer than 10 songs in our catalogue also asks YouTube by itself (signed-in users only, 100 searches a day for the whole site). Every answer is saved, so the same song is found without YouTube next time. 16 singers' own channels added (Hamza Malik, Zain Zohaib, Atif Aslam, Diljit Dosanjh, Karan Aujla and others). Songs saved from searches show in search but not on the home page. Films from other uploaders stay out (piracy risk).
- 2026-12-11: **Explore page** (`/explore`, `apps/web/app/explore/page.tsx`) with Podcasts, New podcasts, Katha and pravachan, Bhajan and aarti and Punjabi rows. Channels are picked by hand in `apps/api/src/modules/songs/youtube.channels.ts` and only videos with 1 lakh views or more are copied (`minViews`). Long talks (15 min to 4 h) from podcast and katha channels are stored as kind `podcast`; they show in search under "Podcasts" and in the Library as "Liked podcasts". 5 bhajan, 7 Punjabi, 6 podcast and 3 katha channels.
- 2026-12-11: **Connect page** (`/connect`, `apps/web/app/connect/`) about the maker, with animation (rising letters, typing line, counters, skills strip, tilt cards) and a LinkedIn button. A small "Made by Avichal" link in the footer of every page (`apps/web/components/site-footer.tsx`) leads there. Links (LinkedIn, portfolio) live in `apps/web/lib/author.ts`. The text comes from the owner's own public LinkedIn profile (read from a screenshot he sent, because LinkedIn blocks automated reading); his email address is left out on purpose.
- 2026-12-11: **Auto-discovery** (`apps/api/src/modules/songs/discover.ts`). Once a day per category the API reads YouTube's most-popular list for India (1 unit a page) and copies videos with 10 lakh views or more: Entertainment, Comedy, Vlogs, Education, Tech, How-to, News, Sports, Gaming and Music (Travel has no list in India). Stored with a new `category` column (migration `20261211150000_discovered_videos`, adds one nullable column), kind `video` (or `song` for music), at most 300 per category. Videos we already have are not overwritten. They show as rows on Explore, in search under "Videos" and in the Library as "Liked videos".
- 2026-12-10: visible name AviStream (no app or company found with that name). Installable web app first: manifest, icons and a service worker that only shows an offline page. Nothing is cached, and YouTube videos are never stored or played in the background (YouTube terms). Play Store ($25) and Apple ($99/year) need the owner's approval.

## Known gaps

- No "forgot password" or email verification yet: both need an email service.
- No breached-password check yet (blueprint §12).
- Sessions use cookies only. The Android app needs a token-based variant (step 1.5).
- Guests' likes live in the browser until they sign in. Playlists need an account and hold YouTube videos only, not indie tracks.
- Watch history needs an account and covers YouTube videos only, not indie tracks.

## Pending owner actions

- [ ] Optional: create a free Jamendo `client_id` at https://devportal.jamendo.com for more music (non-commercial use).
- [x] Neon, Render and Vercel accounts created (no card).
- [ ] Read the Audius API Terms before a public launch (see ADR-0002).
- [ ] Grant the `workflow` scope (`gh auth refresh -h github.com -s workflow`) before step 1.6.

## How to resume

```bash
cd ~/streamhub
pnpm install
pnpm infra:up && pnpm infra:verify
```

On a new machine, create `.env` from `.env.example` first (see the [runbook](runbooks/local-dev.md)).
