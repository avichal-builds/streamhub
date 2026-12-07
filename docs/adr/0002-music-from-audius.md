# ADR-0002: Real music from Audius, verified artists only

- Status: Accepted
- Date: 2026-12-07

## Context

The first playable music should be free and legal. Audius works without an API key, and its [Open Music License](https://audius.org/open-music-license.pdf) (2 July 2025) lets music players stream royalty-free. Jamendo needs a `client_id` registered by the owner and is free for non-commercial use only.

Anyone can upload to Audius. A search for a Bollywood singer returned obvious pirated copies.

## Decision

- Use Audius first. The browser streams directly from Audius; we store no audio.
- Only show tracks from verified artists, and leave out gated tracks, covers, remixes, mashups and DJ mixes (by title). `BLOCKED_HANDLES` in `apps/api/src/modules/music/audius.provider.ts` removes an uploader after a complaint.
- Credit the artist and link to the track on Audius in the player; link the licence on the Music page.

## Consequences

- Hardly any Hindi or Bollywood music.
- The filter lowers the risk of infringing uploads but cannot remove it.
- Audius documents a free limit of 10 requests/second and 500,000/month. Answers are cached for 30 minutes.
- The Audius API Terms (https://audius.co/documents/ApiTerms.pdf) could not be fetched automatically. The owner should read them before a public or commercial launch.
