import { Injectable } from '@nestjs/common';
import type { MusicGenre, Track } from '@streamhub/shared';
import { z } from 'zod';

const API = 'https://api.audius.co/v1';
/** Audius asks apps without an API key to identify themselves with a name. */
const APP = 'app_name=AviStream';
const TIMEOUT_MS = 8000;

const httpsUrl = z.url({ protocol: /^https$/ });

const trackSchema = z.object({
  id: z.string().regex(/^\w+$/),
  title: z.string(),
  duration: z.number(),
  genre: z.string().nullish(),
  permalink: z.string().startsWith('/'),
  artwork: z
    .object({ '480x480': httpsUrl.nullish(), mirrors: z.array(httpsUrl).nullish() })
    .nullish(),
  is_streamable: z.boolean(),
  is_stream_gated: z.boolean(),
  is_unlisted: z.boolean(),
  allowed_api_keys: z.array(z.string()).nullish(),
  user: z.object({ handle: z.string(), name: z.string(), is_verified: z.boolean() }),
});
type AudiusTrack = z.infer<typeof trackSchema>;

/** Titles that usually mean somebody else's song is inside. */
const DERIVATIVE =
  /\b(bootleg|mash-?up|unofficial|flip|cover|remix|rework|edit|medley|dj set|live set|mix ?tape)\b/i;
/** "Summer Mix" is a DJ set; "Original Mix" is the artist's own song. */
const DJ_MIX = /(?<!\b(original|extended|short|radio|club) )\bmix\b/i;

/** Verified uploaders left out anyway, by lower-case handle. Add to this after a complaint. */
const BLOCKED_HANDLES = new Set([
  'snomad1', // piano versions of well-known songs
]);

/**
 * Anyone can upload to Audius, including songs they do not own. Only verified artists are allowed
 * in, and derivative works are left out. This lowers the risk of pirated music; it cannot remove it.
 */
export const isAllowed = (t: AudiusTrack): boolean =>
  t.user.is_verified &&
  t.is_streamable &&
  !t.is_stream_gated &&
  !t.is_unlisted &&
  !t.allowed_api_keys?.length &&
  t.duration >= 30 &&
  t.duration <= 15 * 60 &&
  !BLOCKED_HANDLES.has(t.user.handle.toLowerCase()) &&
  !DERIVATIVE.test(t.title) &&
  !DJ_MIX.test(t.title);

/** Audius image servers are often down, so the mirrors are offered as well. */
function artworkUrls(artwork: AudiusTrack['artwork']): string[] {
  const main = artwork?.['480x480'];
  if (!main) return [];
  const { pathname } = new URL(main);
  return [main, ...(artwork.mirrors ?? []).map((host) => new URL(pathname, host).href)];
}

const toTrack = (t: AudiusTrack): Track => ({
  id: `audius:${t.id}`,
  title: t.title.trim(),
  artist: t.user.name.trim(),
  seconds: t.duration,
  genre: t.genre ?? null,
  artworkUrls: artworkUrls(t.artwork),
  streamUrl: `${API}/tracks/${t.id}/stream?${APP}`,
  sourceUrl: `https://audius.co${t.permalink}`,
});

/** Keeps allowed tracks, skipping malformed ones and repeats of the same song. */
export function pickTracks(raw: unknown[]): Track[] {
  const seen = new Set<string>();
  return raw.flatMap((item) => {
    const parsed = trackSchema.safeParse(item);
    if (!parsed.success || !isAllowed(parsed.data)) return [];
    const track = toTrack(parsed.data);
    const song = `${track.artist}|${track.title}`.toLowerCase();
    if (seen.has(song)) return [];
    seen.add(song);
    return [track];
  });
}

/**
 * Verified Hindi, Urdu and Punjabi artists on Audius, by handle. Their own songs, which they share
 * there for free. Checked by hand on 2026-12-10; add more the same way.
 */
export const DESI_ARTISTS = ['omernadeem', 'pavdharia', 'vvekverma', 'lfreshthelion'];

/** One song from each list in turn, so no single artist fills the top of the list. */
export function takeTurns<T>(lists: T[][]): T[] {
  const longest = Math.max(0, ...lists.map((list) => list.length));
  return Array.from({ length: longest }, (_, i) => lists.flatMap((list) => list[i] ?? [])).flat();
}

/** Music from audius.co, streamed under the Audius Open Music License. */
@Injectable()
export class AudiusProvider {
  async trending(genre?: MusicGenre): Promise<Track[]> {
    // Verified artists are rare in a single genre's monthly chart, so genres use the all-time one.
    const query = new URLSearchParams({ limit: '100', time: genre ? 'allTime' : 'month' });
    if (genre) query.set('genre', genre);
    const body = await this.fetch(`/tracks/trending?${query}`);
    return pickTracks(z.object({ data: z.array(z.unknown()) }).parse(body).data);
  }

  async search(text: string): Promise<Track[]> {
    const query = new URLSearchParams({
      query: text,
      kind: 'tracks',
      is_verified: 'true',
      limit: '50',
    });
    const body = await this.fetch(`/search/full?${query}`);
    const schema = z.object({ data: z.object({ tracks: z.array(z.unknown()).nullish() }) });
    return pickTracks(schema.parse(body).data.tracks ?? []);
  }

  /** Songs by the given artists, taking turns. An artist that cannot be loaded is skipped. */
  async byArtists(handles: string[]): Promise<Track[]> {
    const lists = await Promise.allSettled(
      handles.map(async (handle) => {
        const body = await this.fetch(
          `/users/handle/${encodeURIComponent(handle)}/tracks?limit=50`,
        );
        return pickTracks(z.object({ data: z.array(z.unknown()) }).parse(body).data);
      }),
    );
    const found = lists.flatMap((list) => (list.status === 'fulfilled' ? [list.value] : []));
    if (!found.length) throw new Error('No artist could be loaded');
    return takeTurns(found);
  }

  private async fetch(path: string): Promise<unknown> {
    const res = await fetch(`${API}${path}&${APP}`, { signal: AbortSignal.timeout(TIMEOUT_MS) });
    if (!res.ok) throw new Error(`Audius answered ${res.status}`);
    return res.json();
  }
}
