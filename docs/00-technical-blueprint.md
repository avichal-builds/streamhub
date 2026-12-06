# StreamHub – Technical Blueprint (Phase 0)

> Status: **APPROVED** (owner approved all recommended options in §16 on 2026-12-06; repo public)
> Version: 1.0 · Date: 2026-12-06
> Scope: architecture and decisions only. No application code yet.

---

## 0. Summary

StreamHub is one product with three parts:

| Part                | Inspired by        | What makes it realistic                                                                                                                                              |
| ------------------- | ------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Music**           | Spotify / YT Music | Our own uploaded tracks + open-licensed catalogues (Jamendo, Audius, Internet Archive). Mainstream label music is **not** freely streamable (see §11).               |
| **Movies & Series** | Netflix            | Full metadata catalogue (TMDB) + trailers (YouTube) + full playback only for our own, public-domain or licensed titles. Everything else gets "Where to watch" links. |
| **Videos**          | YouTube            | User uploads processed by FFmpeg into HLS, plus embedded YouTube videos via the official player.                                                                     |

These three are tied together by **unified search**, **one library** (playlists, watchlist, history) and **AI recommendations**.

Architecture: a **modular monolith** (one NestJS backend split into clear modules) plus two background workers (media and AI), PostgreSQL as the single database, and S3-compatible object storage for media files.

---

## 1. System architecture

```
                        ┌──────────────────────────────────────────┐
                        │                CLIENTS                   │
                        │  Android app (React Native + Expo)       │
                        │  Web app (Next.js)   Admin (/admin)      │
                        └───────────────┬──────────────────────────┘
                                        │ HTTPS (REST + JSON)
                                        ▼
                         ┌─────────────────────────────┐
                         │  Caddy reverse proxy (TLS)  │
                         └──────┬───────────────┬──────┘
                                │               │ static HLS / images
                                ▼               ▼
┌──────────────────────────────────────┐   ┌──────────────────────────┐
│  API – NestJS modular monolith       │   │ Object storage (S3 API)  │
│  ┌──────┐┌───────┐┌──────┐┌───────┐  │   │ dev: SeaweedFS           │
│  │ auth ││ users ││music ││ video │  │   │ prod: Cloudflare R2 or   │
│  └──────┘└───────┘└──────┘└───────┘  │   │       Oracle Object Stor.│
│  ┌──────┐┌───────┐┌──────┐┌───────┐  │   │ raw uploads, HLS, art    │
│  │movies││library││search││ admin │  │   └─────────▲────────────────┘
│  └──────┘└───────┘└──────┘└───────┘  │             │ write HLS
│  ┌──────────────────────────────┐    │             │
│  │ providers: youtube, tmdb,    │    │   ┌─────────┴────────────────┐
│  │ jamendo, audius, archive     │    │   │ Media worker (Node+FFmpeg│
│  └──────────────────────────────┘    │   │ transcode → HLS, thumbs, │
└───────┬──────────────┬───────────────┘   │ waveform, ffprobe checks)│
        │              │ jobs (BullMQ)     └─────────▲────────────────┘
        │              ▼                             │
        │      ┌──────────────┐  jobs                │
        │      │ Valkey/Redis ├──────────────────────┘
        │      └──────┬───────┘
        │             │ jobs
        ▼             ▼
┌──────────────────────────┐   ┌──────────────────────────────────┐
│ PostgreSQL 18            │◄──┤ AI service (Python + FastAPI)    │
│ + pg_trgm (autocomplete) │   │ embeddings, similar items,       │
│ + full-text search       │   │ recommendations, smart playlists │
│ + pgvector (semantic)    │   │ optional: Ollama small LLM       │
└──────────────────────────┘   └──────────────────────────────────┘

External (read-only, via official APIs):
  YouTube Data API v3 + IFrame player · TMDB · Jamendo · Audius · Internet Archive
```

**Why a modular monolith:** one deployable, one database and one log stream are far easier to run on free infrastructure and to debug alone. Each module owns its own folder, services and tables, so it can be split out later if it ever needs to be.

---

## 2. Final recommended technology stack

| Layer                | Choice                                                                                                                   | Why                                                                                                                                   | Free?                                                                                 |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| Monorepo             | **pnpm workspaces + Turborepo**                                                                                          | Shared TypeScript types and API client between web, mobile and API                                                                    | Yes (OSS)                                                                             |
| Language             | **TypeScript** everywhere except AI (Python)                                                                             | One language, typed contracts end to end                                                                                              | Yes                                                                                   |
| Android              | **React Native + Expo (dev builds / prebuild)**                                                                          | Your JS skills carry over; Expo gives config plugins and an easy build flow but still lets us use native modules                      | Yes. EAS cloud builds have a limited free quota; local/GitHub Actions builds are free |
| Android audio        | **react-native-track-player**                                                                                            | Wraps native ExoPlayer/Media3 + MediaSession + foreground service, which gives background play, lock screen and notification controls | Yes (Apache-2.0)                                                                      |
| Android video        | **react-native-video** (Media3 ExoPlayer on Android)                                                                     | HLS, subtitles, quality tracks, fullscreen                                                                                            | Yes (MIT)                                                                             |
| Web                  | **Next.js (App Router) + React**                                                                                         | SEO for public pages, SSR for catalogue pages, one framework for app and admin                                                        | Yes                                                                                   |
| Web UI               | **Tailwind CSS + Radix UI primitives + Framer Motion**                                                                   | Our own premium dark design system with accessible components and smooth animation                                                    | Yes                                                                                   |
| Web players          | **hls.js** (video), HTML5 audio + Media Session API (music)                                                              | Standard HLS playback; browser lock-screen and media-key controls                                                                     | Yes                                                                                   |
| Mobile UI            | **Expo Router, Reanimated, FlashList, expo-image**                                                                       | Native navigation, 60fps animation, fast lists, image caching                                                                         | Yes                                                                                   |
| Data fetching        | **TanStack Query** (web + mobile) + **Zustand** (player state)                                                           | Caching and retries; a small, simple global store for the player                                                                      | Yes                                                                                   |
| Backend              | **NestJS**                                                                                                               | Modules, dependency injection, guards and pipes map well onto the modular monolith                                                    | Yes                                                                                   |
| ORM / migrations     | **Prisma**                                                                                                               | Readable schema and safe migrations. pgvector columns are handled with raw SQL                                                        | Yes                                                                                   |
| Database             | **PostgreSQL 18 + pgvector + pg_trgm**                                                                                   | One DB for data, full-text search, autocomplete **and** vectors, so no extra vector DB is needed                                      | Yes                                                                                   |
| Queue / cache        | **Valkey** (open-source Redis fork) + **BullMQ**                                                                         | Transcode/AI jobs, rate-limit counters, caching external API responses                                                                | Yes                                                                                   |
| Object storage       | **SeaweedFS** (dev, see ADR-0001), **Cloudflare R2** or **Oracle Object Storage** (prod)                                 | Media must not sit on the app server's disk                                                                                           | Dev: yes. Prod: free tier, then paid                                                  |
| Media                | **FFmpeg** → HLS (fMP4/CMAF), 360p/720p/1080p ladder; audio → AAC HLS + MP3 fallback                                     | Adaptive streaming that plays everywhere                                                                                              | Yes                                                                                   |
| AI                   | **Python 3.12 + FastAPI + sentence-transformers** (multilingual-e5-small), **implicit** (ALS) later, **Ollama** optional | Open models, CPU-friendly, Hindi + English                                                                                            | Yes                                                                                   |
| Validation           | **zod** schemas in a shared package (with nestjs-zod)                                                                    | One schema validates API input, web forms and mobile forms                                                                            | Yes                                                                                   |
| Auth                 | Own implementation: **Argon2id**, JWT access token + rotating refresh token                                              | No vendor lock-in, no paid auth service                                                                                               | Yes                                                                                   |
| Logging / monitoring | **pino** logs, **Sentry free tier** (optional), Uptime Kuma                                                              | Structured logs and error tracking                                                                                                    | Yes / free tier                                                                       |
| Testing              | **Vitest/Jest**, **Supertest**, **Playwright** (web), **Maestro** (mobile E2E)                                           | Unit, API and E2E coverage                                                                                                            | Yes                                                                                   |
| DevOps               | **Docker Compose**, **GitHub Actions**, **Caddy** (auto HTTPS)                                                           | Reproducible environments, CI, free TLS                                                                                               | Yes                                                                                   |

### Changes compared with your proposed stack

1. **Expo on top of React Native.** Same React Native, but less native setup pain, and Media3 is still used through native libraries.
2. **No separate vector database** (Pinecone, Qdrant…) at the start. pgvector inside PostgreSQL is enough up to millions of rows.
3. **No LangChain initially.** Our AI needs are embeddings, ranking and recommendations, which plain Python handles. LangChain adds complexity without value here. We will revisit it only if we add a chat-style assistant.
4. **Ollama is optional**, not core. A 3B model needs about 3–4 GB RAM, which your shared laptop can't spare permanently. Search and recommendations work without an LLM.
5. **Valkey + BullMQ added.** Video transcoding must run in the background, never inside an HTTP request.

---

## 3. Android application architecture

```
apps/mobile
├── app/                     Expo Router screens
│   ├── (tabs)/              home · search · music · movies · library · profile
│   ├── player/              full-screen music player (modal)
│   ├── watch/[id].tsx       video/movie player
│   └── auth/                login · register
├── src/
│   ├── features/            music, movies, videos, search, library, auth
│   ├── player/
│   │   ├── service.ts       track-player playback service (runs headless)
│   │   ├── queue.ts         queue, shuffle, repeat logic
│   │   └── store.ts         Zustand player state mirrored from native
│   ├── components/          design-system components (shared tokens)
│   └── lib/                 api client (from packages/api-client), storage
└── app.config.ts            permissions, plugins, env
```

**Background music playback (the critical feature):**

```
 JS UI ──commands──► react-native-track-player
                       │
                       ▼
          Android Foreground Service (mediaPlayback type)
                       │
          ┌────────────┼────────────────────────┐
          ▼            ▼                        ▼
   Media3 ExoPlayer  MediaSession         Media notification
   (HLS/MP3 stream)  (lock screen,        (play/pause/next/prev,
                     Bluetooth, headset,   artwork, seek bar)
                     Android Auto-ready)
```

- Playback keeps running with the screen off, because a **foreground service** with `FOREGROUND_SERVICE_MEDIA_PLAYBACK` keeps the process alive.
- Audio focus handling: pause on calls, duck for notifications.
- Next/previous on the lock screen calls the JS playback service, which works even when the UI is not mounted.
- Android 13+ needs the `POST_NOTIFICATIONS` runtime permission for the media notification.
- Some OEM battery optimisations (Xiaomi, Oppo, Vivo…) can still kill apps; we will add an in-app guide.
- **Only our own and open-licensed audio can play in the background.** YouTube content cannot (see §6).

**Offline downloads** (later phase): allowed only for our own and licence-permitting content, stored encrypted in app storage.

---

## 4. Web application architecture

```
apps/web (Next.js App Router)
├── app/
│   ├── (public)/            landing, movie/series/artist pages (SSR, SEO)
│   ├── (app)/               home, search, music, movies, library, profile
│   ├── (admin)/admin/       admin dashboard (role-guarded)
│   └── watch/[id]/          video player page
├── components/              design system (Tailwind + Radix)
├── features/                feature folders mirroring mobile
└── lib/                     api client, auth (httpOnly cookies), player
```

- A **persistent mini-player** lives in the root layout, so music keeps playing while you navigate.
- The browser **Media Session API** provides lock-screen and media-key controls.
- The admin area sits in the same app under `/admin`, protected by server-side role checks. It can be split into its own app later if needed.

---

## 5. Backend and database design

### 5.1 NestJS modules

```
apps/api/src/modules/
  auth        register, login, refresh, logout, password reset, email verify
  users       profile, avatar, preferences, roles
  catalog     unified media items, genres, artists, albums, people
  music       tracks, albums, artists, stream URLs
  movies      movies, series, seasons, episodes, trailers
  videos      uploads, channels, likes, comments, subscriptions
  library     playlists, queue sync, favorites, watchlist, history, continue-watching
  search      autocomplete, full-text, semantic (calls AI), federated providers
  providers   youtube, tmdb, jamendo, audius, archive adapters (one interface)
  media       presigned uploads, job dispatch, signed playback URLs
  recommend   proxy to AI service + fallback rules
  admin       content moderation, user management, reports, stats
  common      guards, interceptors, filters, logging, rate limiting
```

### 5.2 Core data model (simplified)

```
users(id, email, password_hash, display_name, avatar_url, role, status, created_at)
refresh_tokens(id, user_id, token_hash, family_id, expires_at, revoked_at)
channels(id, owner_id→users, handle, name, description, banner_url)

media_items(id, type[track|movie|series|episode|video], source[internal|youtube|jamendo|audius|archive|tmdb],
            external_id, title, description, duration_s, release_date, language,
            artwork_url, rating, status[draft|processing|ready|blocked], license, owner_id,
            search_tsv tsvector, embedding vector(384), created_at)
  └─ unique(source, external_id)

media_assets(id, media_id, kind[hls_master|audio_hls|mp3|thumbnail|subtitle|trailer],
             storage_key, width, height, bitrate, lang)

artists(id, name, ...)   albums(id, artist_id, title, ...)
track_details(media_id, album_id, track_no, isrc)
media_artists(media_id, artist_id, role)

series(media_id)  seasons(id, series_id, number)  episodes(media_id, season_id, number)
genres(id, name)  media_genres(media_id, genre_id)

playlists(id, owner_id, title, is_public, is_smart, rules jsonb)
playlist_items(playlist_id, media_id, position)
favorites(user_id, media_id)            watchlist(user_id, media_id)
playback_progress(user_id, media_id, position_s, completed, updated_at)   ← continue watching
play_events(id, user_id, media_id, event[play|skip|complete|like], ms_played, ts)  ← AI signal
likes(user_id, media_id, value)  comments(id, media_id, user_id, parent_id, body, status)
subscriptions(user_id, channel_id)
upload_jobs(id, media_id, status, progress, error)
reports(id, reporter_id, media_id, reason, status)   ← copyright/abuse takedowns
audit_logs(id, actor_id, action, target, meta jsonb, ts)
```

**Key idea:** one `media_items` table for every content type and every source. Search, library, history and recommendations then work across music, movies and videos without special cases.

### 5.3 API conventions

- REST, versioned under `/api/v1`, OpenAPI docs generated automatically (Swagger).
- Cursor pagination, consistent error format `{ error: { code, message, details } }`.
- The typed client in `packages/api-client` is generated from the OpenAPI spec, so web and mobile never drift from the API.

---

## 6. Streaming architecture

### 6.1 Our own content (video)

```
Client ──1. request upload──► API ──returns presigned PUT URL (expires in 15 min)
Client ──2. PUT file──────────────────────────────► Object storage /raw/...
Client ──3. "upload complete"──► API ──enqueue──► Media worker
Media worker: ffprobe (validate type, duration, codecs, size)
            → ffmpeg: 360p/720p/1080p H.264 + AAC, 6s segments, fMP4 HLS
            → thumbnails + sprite sheet, optional subtitle conversion (SRT→WebVTT)
            → upload /hls/{mediaId}/master.m3u8 → mark media READY
Player ──► CDN/object storage (signed or public URL) ──► hls.js / ExoPlayer
```

- Raw uploads are never served directly.
- FFmpeg runs in its own container with CPU/RAM limits so it can't freeze your laptop.
- Transcoding is CPU-heavy: about 1× to 3× real time per rendition on a laptop. In dev we default to 360p+720p.

### 6.2 Our own content (music)

Upload → FFmpeg → AAC 128/256 kbps HLS (+ 160 kbps MP3 fallback) → loudness normalisation (EBU R128) → waveform JSON for the player UI.

### 6.3 External sources (multi-source)

Every provider implements one interface:

```ts
interface ContentProvider {
  search(q: string, type: MediaType): Promise<MediaItem[]>;
  getDetails(externalId: string): Promise<MediaItem>;
  getPlayback(externalId: string): Promise<PlaybackDescriptor>; // { kind: 'hls'|'mp3'|'youtube-embed'|'external-link', ... }
}
```

The client player looks at `PlaybackDescriptor.kind` and picks the right player. This is how "multi-source" works without us storing the content.

| Source                  | What we get                                                         | Playback                          | Background play | Cost / terms                                                                     |
| ----------------------- | ------------------------------------------------------------------- | --------------------------------- | --------------- | -------------------------------------------------------------------------------- |
| Own uploads             | Full files                                                          | HLS, ad-free                      | ✅              | Our storage + bandwidth                                                          |
| **Jamendo API**         | ~600k Creative Commons tracks                                       | Direct MP3 stream URL             | ✅              | Free for non-commercial; commercial use needs their licence                      |
| **Audius API**          | Independent artists' tracks                                         | Stream endpoint                   | ✅              | Free, attribution required                                                       |
| **Internet Archive**    | Public-domain films, old music, audiobooks                          | MP4/MP3                           | ✅              | Free; check licence per item                                                     |
| **TMDB API**            | Movie/series metadata, posters, cast, trailer IDs, "where to watch" | Metadata only                     | –               | Free for non-commercial with attribution; commercial needs agreement             |
| **YouTube Data API v3** | Search, video metadata, channel info                                | **Official embedded player only** | ❌ not allowed  | Free quota: 10,000 units/day (one search costs 100 units ≈ **100 searches/day**) |

### 6.4 YouTube: possibilities and limitations

**Allowed:**

- Search YouTube and show results inside our unified search, with heavy caching to save quota.
- Play videos with the **IFrame Player API** (web) or the same iframe inside a WebView (`react-native-youtube-iframe` on Android).
- Movie trailers through embedded YouTube.
- "Sign in with Google" + reading a user's own YouTube playlists (OAuth), in a later phase.

**Not allowed** (YouTube API Services Terms & Developer Policies):

- Downloading, caching or re-hosting video/audio files.
- **Extracting audio only**, i.e. using YouTube as a music source with the video hidden.
- **Background playback** of YouTube content, or playing it with the screen off.
- Hiding, blocking or skipping YouTube ads; overlaying the player; making the player smaller than 200×200 px.
- Storing most API data longer than 30 days without refreshing it.

**Result:** YouTube appears in StreamHub as a **video** source, not as a music library. Background or lock-screen music works only for own and open-licensed audio. Ads may appear in YouTube playback.

**Quota note:** 100 searches/day is tiny. Strategy: autocomplete never calls YouTube (we use our own DB); YouTube search only runs when the user presses Enter or opens a "YouTube" tab; results are cached in Valkey for 24 hours. A quota increase can be requested from Google (free, but it requires a compliance audit).

---

## 7. Unified smart search

```
query ─► /search/suggest  (each keystroke, debounced 150ms)
         └─ PostgreSQL pg_trgm prefix/fuzzy on titles, artists, people   (<30ms)

query ─► /search?q=      (on submit)
         ├─ full-text (tsvector, weighted: title > artist > description)
         ├─ semantic (pgvector cosine on query embedding)      ← "sad hindi songs for rain"
         ├─ providers in parallel with 2s timeout: TMDB, Jamendo, Audius, YouTube (quota-guarded)
         └─ merge with Reciprocal Rank Fusion → grouped by type (Top result, Songs, Movies, Videos, Artists)
```

External results that users click are **upserted into `media_items`**, so the local catalogue (and autocomplete) gets smarter over time without bulk scraping.

Meilisearch (open source) is an upgrade option if PostgreSQL search becomes the bottleneck. It isn't needed at the start.

---

## 8. AI architecture

| Feature                        | Technique                                                                                                                                                                      | Model / library                                                    | Runs where                            |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------ | ------------------------------------- |
| Semantic search                | Text embeddings of title + description + genres + mood tags                                                                                                                    | `intfloat/multilingual-e5-small` (384-d, Hindi + English, ~120 MB) | AI service, CPU                       |
| Similar content                | Nearest neighbours on embeddings (pgvector HNSW index)                                                                                                                         | same                                                               | PostgreSQL                            |
| Personalised recommendations   | v1: content-based (user taste vector = weighted avg of liked/played items) + popularity. v2: collaborative filtering (implicit-feedback ALS) once we have enough `play_events` | `implicit` library                                                 | AI service, nightly batch job         |
| Smart playlists                | Seed track(s) → embedding neighbours + diversity re-ranking (MMR) + rules (mood, language, era)                                                                                | numpy                                                              | AI service                            |
| Content categorisation         | Zero-shot genre/mood tags from metadata; optional audio features later                                                                                                         | `bge-m3` or small zero-shot model; `librosa`/`essentia` later      | AI worker, async                      |
| Query understanding (optional) | Turns "90s Bollywood romantic songs" into filters                                                                                                                              | Ollama + Qwen2.5-3B / Llama-3.2-3B                                 | Only if RAM allows; otherwise skipped |

- The AI service is **stateless**. It reads and writes PostgreSQL and is called by the API with a timeout. If it is down, the API falls back to "popular/recent" lists, so the app never breaks.
- Embeddings are computed asynchronously when content is created (BullMQ job).
- Cold start: new users pick 3+ genres/artists at onboarding.

---

## 9. Development environment (protecting your laptop)

- Everything runs in **Docker Compose** under project name `streamhub`, with its **own network and volumes** and **non-default ports** so it never clashes with your other projects:

  | Service             | Host port     | mem_limit                  |
  | ------------------- | ------------- | -------------------------- |
  | postgres            | 55432         | 512 MB                     |
  | valkey              | 56379         | 128 MB                     |
  | storage (SeaweedFS) | 59000 / 59001 | 384 MB                     |
  | api (NestJS dev)    | 4100          | 768 MB                     |
  | web (Next.js dev)   | 4200          | 1 GB                       |
  | media-worker        | –             | 1 GB, cpus: 2              |
  | ai-service          | 4300          | 1.5 GB (only from Phase 7) |

- Compose **profiles** let you start only what the current phase needs (`docker compose --profile core up`). Expected footprint in Phase 1–2: about 2–2.5 GB RAM.
- **Android:** use a **physical phone over USB/Wi-Fi debugging**. The emulator needs 3–4 GB extra RAM. A Gradle build temporarily uses 3–5 GB.
- **Cloud alternative:** GitHub Codespaces' free monthly hours (personal account) can run the backend/web if your laptop is busy.

---

## 10. Free cloud infrastructure options

> Free-tier terms change often. Verify each one when we actually deploy (Phase 9).

| Need                                       | Best free option                                                                                        | Limits / catches                                                                                                         |
| ------------------------------------------ | ------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| App server (API, workers, DB, Valkey, web) | **Oracle Cloud Always Free** – Ampere ARM VM, up to 4 OCPU / 24 GB RAM, 200 GB disk, 10 TB/month egress | Needs a card for verification; ARM capacity is sometimes unavailable; idle accounts can be reclaimed. Best overall value |
| Media storage + delivery                   | **Cloudflare R2** – 10 GB storage, **zero egress fees**                                                 | Card required to activate; beyond 10 GB costs about $0.015/GB-month                                                      |
| Alternative storage                        | Oracle Object Storage (20 GB) or Backblaze B2 (10 GB)                                                   | B2 egress is free only through partner CDNs                                                                              |
| Managed Postgres (if not self-hosted)      | Neon (~0.5 GB), Supabase (500 MB, pauses when inactive)                                                 | Small; pgvector supported on both                                                                                        |
| Web hosting alternative                    | Cloudflare Pages/Workers (via OpenNext)                                                                 | **Vercel Hobby forbids commercial use**, so avoid it for a public launch                                                 |
| CI/CD                                      | GitHub Actions                                                                                          | Unlimited on public repos; limited minutes/month on private repos                                                        |
| Error tracking                             | Sentry Developer (free)                                                                                 | Limited events/month                                                                                                     |
| DNS / CDN / TLS                            | Cloudflare free + Caddy (Let's Encrypt)                                                                 | –                                                                                                                        |
| AI hosting alternative                     | Hugging Face Spaces (free CPU)                                                                          | Sleeps when idle, so not for production latency                                                                          |

**Recommended path:** develop locally in Docker → staging on **Oracle Always Free VM** (everything in Docker Compose behind Caddy) → media on **R2** → Cloudflare in front.

---

## 11. Costs, limits and honesty section

### 11.1 Unavoidable or likely costs

| Item                              | Cost                                                       | When                                                                    |
| --------------------------------- | ---------------------------------------------------------- | ----------------------------------------------------------------------- |
| **Google Play developer account** | **US$25 one-time**                                         | Only when publishing to Play Store (Phase 10). Sideloading APKs is free |
| Domain name                       | ~₹800–1,200/year                                           | Before public launch (optional earlier)                                 |
| Storage beyond free tier          | ~$0.015/GB-month (R2)                                      | When own content exceeds ~10 GB                                         |
| Licensed music/movies             | **Very expensive** (label/studio deals, IPRS/PPL in India) | Only if you ever want mainstream catalogues                             |
| Paid quota / scale                | Varies                                                     | After real user growth                                                  |

### 11.2 Bandwidth reality check

- 1 hour of 720p video ≈ 1–1.5 GB; 1 hour of 1080p ≈ 2.5–3 GB; 1 hour of music at 160 kbps ≈ 70 MB.
- 100 users × 1 hour/day of 720p ≈ **3–4.5 TB/month**. That fits Oracle's 10 TB or R2's free egress, but **1,000+ heavy video users will not stay free**.
- Unlimited storage, bandwidth and compute **cannot be guaranteed for free**. Free tiers are for development, staging and a small beta.

### 11.3 Impossible, restricted or legally problematic features → legitimate alternatives

| Requested feature                                                | Problem                                                                                                                                                                                | Legitimate alternative                                                                                                         |
| ---------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| Stream mainstream songs (Bollywood/Western label music) for free | No free legal API. Spotify's API doesn't provide audio streams; Web Playback needs Premium users and Spotify now grants wider API access only to large companies. Apple/Amazon similar | Own uploads from independent artists + Jamendo/Audius/Archive; "Open in Spotify/YouTube Music" deep links; licence deals later |
| YouTube as a music library with background/lock-screen play      | Violates YouTube API terms (audio extraction, background play)                                                                                                                         | YouTube as a visible video source; background play only for own/open content                                                   |
| Download YouTube videos/audio                                    | Prohibited                                                                                                                                                                             | Embed only                                                                                                                     |
| Skip/block YouTube ads                                           | Prohibited                                                                                                                                                                             | Accept ads in YouTube playback; own content stays ad-free                                                                      |
| Stream Netflix/Prime/Hotstar titles                              | No public APIs; DRM-protected; licensing                                                                                                                                               | TMDB "Where to watch" links (JustWatch data via TMDB, attribution required)                                                    |
| Full mainstream movies                                           | Copyright                                                                                                                                                                              | Public-domain films (Internet Archive), indie creator uploads, licensed titles later                                           |
| DRM for our own premium content                                  | Widevine needs licence-server setup and partners; not free/simple                                                                                                                      | Signed, short-lived URLs + tokenised HLS initially. DRM only if a licensor demands it                                          |
| Using TMDB/Jamendo commercially for free                         | Their free terms are non-commercial                                                                                                                                                    | Fine for development/beta; get commercial agreements before monetising                                                         |

### 11.4 Legal and compliance checklist (India-focused; confirm with a lawyer before launch)

- **Copyright Act 1957** and **IT Act 2000 + IT (Intermediary Guidelines) Rules 2021**: user uploads make us an intermediary. We need a grievance officer, takedown within mandated timelines, Terms of Service and a Privacy Policy.
- **DPDP Act 2023** (data protection): consent, purpose limitation, data deletion on request.
- Copyright-report flow + repeat-infringer policy, built into the admin module.
- Creator upload terms: the uploader confirms they own the rights; we receive a licence to stream.
- Age ratings for movies/series; NSFW moderation for uploads.

---

## 12. Security design

| Area            | Design                                                                                                                                                                                                       |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Passwords       | **Argon2id** (memory-hard), password policy + breached-password check (k-anonymity, offline list optional)                                                                                                   |
| Sessions        | Short JWT access token (15 min) + **rotating refresh token** (30 days, hashed in DB, reuse detection revokes the family). Web: httpOnly Secure SameSite cookies. Mobile: Expo SecureStore (Android Keystore) |
| Roles           | `user`, `creator`, `moderator`, `admin`, enforced with NestJS guards + per-resource ownership checks                                                                                                         |
| Validation      | zod on every request body/query; `ffprobe` checks real file type, not the extension; size/duration limits                                                                                                    |
| Uploads         | Presigned URLs (time-limited, content-type pinned), raw bucket private, optional ClamAV scan                                                                                                                 |
| Rate limiting   | `@nestjs/throttler` with Valkey store: strict on auth (5/min/IP), moderate on search, quota guard on YouTube                                                                                                 |
| Transport       | HTTPS only (Caddy), HSTS, strict CORS allow-list, Helmet headers, CSP on web                                                                                                                                 |
| Data            | Parameterised queries (Prisma), secrets in env/Docker secrets (never in git), daily `pg_dump` backups                                                                                                        |
| Logging / audit | pino JSON logs with request IDs, no secrets/PII in logs, `audit_logs` table for admin actions                                                                                                                |
| Dependencies    | Dependabot + `pnpm audit` in CI, pinned versions                                                                                                                                                             |

---

## 13. UI/UX direction (original design)

- **Brand:** our own name, logo and colour system, e.g. deep charcoal `#0B0B0F` base, a single vivid accent (violet-to-coral gradient), and per-content dynamic colour taken from artwork. No Netflix red, Spotify green or YouTube red.
- **Navigation:** bottom tabs on mobile, left rail on web: Home · Search · Music · Movies · Library · Profile.
- **Signature elements:** hero carousel with artwork blur, horizontal shelves, persistent mini-player → full-screen player with gesture swipe, skeleton loaders, shared-element transitions.
- **Accessibility:** WCAG AA contrast, focus states, captions, reduced-motion support.
- A design-token package (`packages/design-tokens`) keeps web and mobile consistent.

---

## 14. Development roadmap

| Phase  | Deliverable                                                                                                                                                                                        | Done when                                                                |
| ------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| **0**  | This blueprint                                                                                                                                                                                     | You approve §16                                                          |
| **1**  | Monorepo, Docker Compose, PostgreSQL + Prisma migrations, NestJS skeleton, auth (register/login/refresh/logout), Next.js + Expo shells, CI (lint, typecheck, test)                                 | You can register/login on web and phone against the local API; CI green  |
| **2**  | Design system + all 6 main screens with mock data, navigation, mini-player shell                                                                                                                   | Clickable UI on web and Android                                          |
| **3**  | Music: catalogue, Jamendo/Audius providers, own audio upload → HLS, player (queue/shuffle/repeat), playlists, favorites, recents, **Android background + lock-screen controls**, web Media Session | Music plays with the screen off and is controllable from the lock screen |
| **4**  | Video uploads: presigned uploads, media worker (FFmpeg→HLS), channels, player with quality/subtitles, likes/comments/subscriptions, history                                                        | An uploaded video becomes streamable HLS automatically                   |
| **5**  | Movies & series: TMDB import, seasons/episodes, trailers, watchlist, continue-watching, public-domain titles from Internet Archive                                                                 | A full Netflix-style browse → detail → play/trailer flow                 |
| **6**  | YouTube integration (search, embed, quota guard, cache), "Where to watch" links, unified multi-source search                                                                                       | One search bar returns grouped results from all sources                  |
| **7**  | AI service: embeddings, semantic search, similar items, recommendations, smart playlists, auto-tagging                                                                                             | Personalised home shelves                                                |
| **8**  | Admin dashboard: content moderation, copyright reports, user management, stats; security hardening review                                                                                          | Admin can manage everything; security checklist passed                   |
| **9**  | Test coverage, load test (k6), deploy to Oracle + R2 + Cloudflare, monitoring, backups                                                                                                             | Staging live on HTTPS                                                    |
| **10** | Legal pages, Play Store listing, privacy/data-safety forms, beta programme                                                                                                                         | Closed beta live                                                         |

**Suggested tweak:** build a thin **Phase 6 slice** (TMDB + Jamendo providers) inside Phases 3 and 5. Otherwise the music and movie screens have no real content to test against.

---

## 15. Initial GitHub repository structure

```
streamhub/
├── apps/
│   ├── api/                  NestJS modular monolith
│   │   ├── src/modules/...   (see §5.1)
│   │   ├── prisma/           schema.prisma, migrations/, seed.ts
│   │   └── test/
│   ├── web/                  Next.js (app + /admin)
│   ├── mobile/               Expo React Native (Android)
│   ├── media-worker/         Node + FFmpeg BullMQ worker
│   └── ai-service/           Python FastAPI (Phase 7)
├── packages/
│   ├── shared/               zod schemas, types, constants
│   ├── api-client/           generated typed client (OpenAPI)
│   ├── design-tokens/        colours, spacing, typography
│   ├── eslint-config/
│   └── tsconfig/
├── infra/
│   ├── docker/               Dockerfiles per app
│   ├── compose/              docker-compose.yml, .override for dev
│   ├── caddy/                Caddyfile
│   └── scripts/              backup, seed, setup
├── docs/
│   ├── 00-technical-blueprint.md
│   ├── adr/                  Architecture Decision Records (one per decision)
│   ├── api/                  generated OpenAPI
│   └── runbooks/             deploy, backup/restore, incident
├── .github/workflows/        ci.yml, deploy.yml
├── .env.example
├── package.json  pnpm-workspace.yaml  turbo.json
├── LICENSE  README.md  SECURITY.md
```

---

## 16. Decisions that require your approval

1. **Stack:** Expo (React Native) for Android, Next.js for web, NestJS + Prisma + PostgreSQL (pgvector), Valkey + BullMQ, Python FastAPI for AI. _Recommended: approve as listed._
2. **No LangChain / separate vector DB / always-on Ollama** in the first version. _Recommended: approve; revisit in Phase 7._
3. **Content strategy:** own uploads + Jamendo + Audius + Internet Archive for playable audio/video; TMDB for movie metadata; YouTube as an embedded video source only (no background play, no audio-only). _Approve, or tell me about any licensed provider you already have._
4. **Music catalogue expectation:** mainstream label songs will **not** be playable in StreamHub; we offer deep links instead. _Please confirm you accept this._
5. **Repository:** public or private on GitHub? (Public = unlimited free CI minutes; private = limited free minutes.) Also the licence (MIT / proprietary)?
6. **Commercial intent:** will StreamHub be monetised (ads/subscriptions) at launch? This affects TMDB/Jamendo terms and the hosting choice.
7. **Hosting plan:** Oracle Always Free VM + Cloudflare R2 for staging (both need a card for verification, $0 charge within limits). _Approve, or prefer another provider?_
8. **One-time costs later:** Google Play $25 and a domain (~₹1,000/yr) before launch. _Approve when we reach Phase 10._
9. **Admin dashboard** inside the web app at `/admin` (not a separate app). _Recommended: approve._
10. **Target platforms:** Android + web only (iOS skipped; Expo keeps it possible later). Minimum Android version: **Android 8.0 (API 26)**. _Confirm._
11. **Languages:** UI in English first, Hindi later? Content search in Hindi + English from day one (multilingual embeddings).
12. **Development mode:** local Docker with the resource limits in §9, physical Android phone for testing. _Do you have an Android phone with USB debugging available?_

---

_Next step after approval: Phase 1 – repository setup, Docker Compose, database, NestJS auth, and web/mobile shells._
