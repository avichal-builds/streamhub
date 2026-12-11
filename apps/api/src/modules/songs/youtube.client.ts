import { Inject, Injectable } from '@nestjs/common';
import type { Song } from '@streamhub/shared';
import { z } from 'zod';
import { ENV, type Env } from '../../config/env.js';
import type { YoutubeSongCreateManyInput } from '../../generated/prisma/models.js';
import { isShowChannel } from './shows.catalogue.js';
import { isMovieChannel, isOfficial, isPodcastChannel } from './youtube.channels.js';

const API = 'https://www.googleapis.com/youtube/v3';
const PAGE = '50';

export class YoutubeError extends Error {
  constructor(
    readonly status: number,
    readonly reason: string,
  ) {
    super(`YouTube answered ${status} (${reason})`);
  }
  get outOfQuota(): boolean {
    return /quota|rateLimit/i.test(this.reason);
  }
}

const thumb = z.object({ url: z.url() }).optional();
const videoSchema = z.object({
  id: z.string().regex(/^[\w-]{11}$/),
  snippet: z.object({
    title: z.string(),
    description: z.string().default(''),
    channelId: z.string(),
    channelTitle: z.string(),
    publishedAt: z.coerce.date(),
    tags: z.array(z.string()).default([]),
    liveBroadcastContent: z.string().default('none'),
    thumbnails: z.object({ medium: thumb, maxres: thumb }),
  }),
  contentDetails: z.object({
    duration: z.string().default(''),
    regionRestriction: z
      .object({ allowed: z.array(z.string()).optional(), blocked: z.array(z.string()).optional() })
      .optional(),
    contentRating: z.object({ ytRating: z.string().optional() }).optional(),
  }),
  statistics: z.object({ viewCount: z.coerce.number().default(0) }),
  status: z.object({ embeddable: z.boolean(), privacyStatus: z.string() }),
});

/** "PT1H2M3S" → 3723 */
export function parseDuration(iso: string): number {
  const match = /^P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/.exec(iso);
  if (!match) return 0;
  const [d = 0, h = 0, m = 0, s = 0] = match.slice(1).map((part) => Number(part ?? 0));
  return ((d * 24 + h) * 60 + m) * 60 + s;
}

const NOT_A_SONG =
  /\b(teaser|trailer|juke ?box|making of|the making|behind the|announcement|scenes?|full movie|karaoke|promo|status|interview|dialogues?|bts|reaction|press|launch|podcast|episode|ep ?\d+|comedy|motion poster|first look|non ?stop|back to back|#?shorts)\b/i;

const NOT_A_MOVIE =
  /\b(juke ?box|songs?|hits|live|episodes?|ep ?\d+|scenes?|non ?stop|back to back|best of|collection|compilation|trailers?|interview|marathon|podcast|mahaepisode|serial|natak|movies)\b|जूकबॉक्स|एपिसोड/i;
const SAYS_MOVIE = /\b(movie|film)\b|मूवी|फिल्म|फ़िल्म/i;

const NOT_AN_EPISODE =
  /\b(trailer|teaser|promo|behind the|making of|bloopers?|recap|sneak peek|glimpse|songs?|juke ?box)\b/i;

/**
 * Full films count only from rights holders: films uploaded by others are often pirated.
 * Film channels also post songs and scenes; those are left out.
 */
/**
 * Videos from a most-popular list. They come from anyone, so films and episodes are never taken,
 * only songs (music chart) and other videos from 90 seconds to 4 hours.
 */
function discoveredKind(title: string, seconds: number, category: string): Song['kind'] | null {
  if (seconds < 90 || seconds > 4 * 3600) return null;
  if (category === 'music') {
    return seconds <= 12 * 60 && !NOT_A_SONG.test(title) ? 'song' : null;
  }
  return NOT_AN_EPISODE.test(title) || /#shorts?\b/i.test(title) ? null : 'video';
}

function kindOf(title: string, channelId: string, seconds: number): Song['kind'] | null {
  // Podcast channels also post short clips; only the full talks are kept.
  if (isPodcastChannel(channelId)) {
    const full = seconds >= 15 * 60 && seconds <= 4 * 3600;
    return full && !NOT_AN_EPISODE.test(title) ? 'podcast' : null;
  }
  if (isShowChannel(channelId) && seconds >= 8 * 60) {
    return seconds <= 4 * 3600 && !NOT_AN_EPISODE.test(title) ? 'episode' : null;
  }
  const fromMovieChannel = isMovieChannel(channelId);
  if (seconds >= 75 * 60 && seconds <= 4 * 3600) {
    const trusted = fromMovieChannel || (isOfficial(channelId) && SAYS_MOVIE.test(title));
    return trusted && !NOT_A_MOVIE.test(title) ? 'movie' : null;
  }
  const isSong = seconds >= 90 && seconds <= 12 * 60 && !NOT_A_SONG.test(title);
  return isSong && !fromMovieChannel ? 'song' : null;
}

/** Turns an API video into a row, or null when it is not a song or film that can play here. */
export function toSongRow(raw: unknown, category?: string): YoutubeSongCreateManyInput | null {
  const parsed = videoSchema.safeParse(raw);
  if (!parsed.success) return null;
  const { id, snippet, contentDetails, statistics, status } = parsed.data;
  const seconds = parseDuration(contentDetails.duration);
  const region = contentDetails.regionRestriction;
  const playable =
    status.embeddable &&
    status.privacyStatus === 'public' &&
    snippet.liveBroadcastContent === 'none' &&
    !contentDetails.contentRating?.ytRating &&
    !region?.blocked?.includes('IN') &&
    (!region?.allowed || region.allowed.includes('IN'));
  const kind = category
    ? discoveredKind(snippet.title, seconds, category)
    : kindOf(snippet.title, snippet.channelId, seconds);
  if (!playable || !kind || !snippet.thumbnails.medium) return null;

  // The first lines name the film and singers; after that come links and promotion.
  const credits = snippet.description.replace(/https?:\/\/\S+/g, ' ').slice(0, 400);
  return {
    id,
    kind,
    channelId: snippet.channelId,
    channel: snippet.channelTitle,
    official: isOfficial(snippet.channelId),
    title: snippet.title,
    tags: snippet.tags.slice(0, 30),
    searchText: [snippet.title, ...snippet.tags, credits].join(' \n'),
    seconds,
    views: statistics.viewCount,
    thumbnail: snippet.thumbnails.medium.url,
    thumbnailLarge: snippet.thumbnails.maxres?.url ?? null,
    publishedAt: snippet.publishedAt,
    ...(category && { category }),
  };
}

/** Official YouTube Data API. Lists cost 1 of 10,000 daily units; searches are limited to 100 a day. */
@Injectable()
export class YoutubeClient {
  private readonly key: string;

  constructor(@Inject(ENV) env: Env) {
    this.key = env.YOUTUBE_API_KEY;
  }

  get enabled(): boolean {
    return this.key !== '';
  }

  /** One page of a channel's uploads, newest first. */
  uploads(channelId: string, pageToken?: string | null) {
    return this.playlist(channelId.replace(/^UC/, 'UU'), pageToken);
  }

  /** One page of a playlist, in its own order. */
  async playlist(playlistId: string, pageToken?: string | null) {
    const body = await this.get('playlistItems', {
      part: 'contentDetails',
      playlistId,
      maxResults: PAGE,
      ...(pageToken ? { pageToken } : {}),
    });
    const page = z
      .object({
        nextPageToken: z.string().optional(),
        items: z.array(z.object({ contentDetails: z.object({ videoId: z.string() }) })),
      })
      .parse(body);
    const ids = page.items.map((item) => item.contentDetails.videoId);
    const found = new Map((await this.songs(ids)).map((song) => [song.id, song]));
    const songs = ids.flatMap((id) => found.get(id) ?? []);
    return { songs, nextPageToken: page.nextPageToken ?? null };
  }

  async search(text: string): Promise<YoutubeSongCreateManyInput[]> {
    const body = await this.get('search', {
      part: 'id',
      type: 'video',
      q: text,
      videoCategoryId: '10', // Music
      videoEmbeddable: 'true',
      videoSyndicated: 'true',
      regionCode: 'IN',
      relevanceLanguage: 'hi',
      maxResults: PAGE,
    });
    const found = z
      .object({ items: z.array(z.object({ id: z.object({ videoId: z.string() }) })) })
      .parse(body);
    return this.songs(found.items.map((item) => item.id.videoId));
  }

  /** Details for up to 50 videos. Leaves out any that cannot play in our page. */
  async songs(ids: string[], category?: string): Promise<YoutubeSongCreateManyInput[]> {
    if (!ids.length) return [];
    const body = await this.get('videos', {
      part: 'snippet,contentDetails,statistics,status',
      id: [...new Set(ids)].join(','),
      maxResults: PAGE,
    });
    const { items } = z.object({ items: z.array(z.unknown()) }).parse(body);
    return items.flatMap((item) => toSongRow(item, category) ?? []);
  }

  /** One page of YouTube's most-popular list in India for one category. */
  async popular(categoryId: string, category: string, pageToken?: string | null) {
    const body = await this.get('videos', {
      part: 'snippet,contentDetails,statistics,status',
      chart: 'mostPopular',
      regionCode: 'IN',
      videoCategoryId: categoryId,
      maxResults: PAGE,
      ...(pageToken && { pageToken }),
    });
    const page = z
      .object({ items: z.array(z.unknown()), nextPageToken: z.string().nullish() })
      .parse(body);
    return {
      songs: page.items.flatMap((item) => toSongRow(item, category) ?? []),
      nextPageToken: page.nextPageToken ?? null,
    };
  }

  private async get(path: string, query: Record<string, string>): Promise<unknown> {
    // The key goes in a header, so it cannot end up in a logged URL.
    const res = await fetch(`${API}/${path}?${new URLSearchParams(query)}`, {
      headers: { 'x-goog-api-key': this.key },
      signal: AbortSignal.timeout(15_000),
    });
    if (res.ok) return res.json();
    const body = (await res.json().catch(() => null)) as {
      error?: { errors?: { reason?: string }[]; status?: string };
    } | null;
    const reason = body?.error?.errors?.[0]?.reason ?? body?.error?.status ?? 'unknown';
    throw new YoutubeError(res.status, reason);
  }
}
