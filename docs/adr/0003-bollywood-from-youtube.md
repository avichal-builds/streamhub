# ADR-0003: Bollywood songs and full films through YouTube

- Status: Accepted
- Date: 2026-12-08

## Context

The owner's main goal is Hindi/Bollywood content with a familiar video-grid feel. Licensing it directly is expensive. Labels and film companies publish it on their own YouTube channels.

## Decision

- Use the official YouTube Data API (free key, server-side only) and YouTube's embedded player. Nothing is downloaded.
- Copy the upload lists of official channels (`apps/api/src/modules/songs/youtube.channels.ts`) into PostgreSQL. Our own search then costs no quota.
- Full films are accepted from those channels only, because films uploaded by others are often pirated.
- Web series and TV serials are a hand-picked list of playlists (`shows.catalogue.ts`), copied every 10 days for roughly 1,500 units. Star and Colors block their episodes in India, so they are left out.
- Long serials are split over many playlists, some on the producer's own channel (Taarak Mehta). Such a season joins several playlists by episode number; each number counts once, and a video only counts if its title names the show.
- "Search all of YouTube" is for signed-in users and runs only on request: the whole site gets 100 such searches a day.
- The "Up next" queue is a normal playlist inside YouTube's player.
- One player lives in the layout. It sits in the watch page, or small (at least 200 px high) in the corner on other pages; its title and close button are below the video, never on it.

## Limits set by YouTube's policies

- No background or screen-off playback, no audio-only mode, no ad blocking, nothing drawn over the player (at least 200×200 px).
- API data is kept for 30 days at most: rows are refreshed at 20 to 25 days and deleted at 29.
- Do not copy YouTube's look or core experience, and do not charge for watching.
- YouTube must be named as the source, with links to its terms and Google's privacy policy (`/privacy`).

## Consequences

- A full pass over all channels is estimated at 8,000 of the 10,000 free daily units. It runs about every 20 days; check the estimate before adding many channels.
- A film disappears when its channel removes it. The sync only runs while the API runs.
- Have `/privacy` checked before a public launch.
