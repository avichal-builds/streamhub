import { Injectable, NotFoundException } from '@nestjs/common';
import {
  EPISODES_PER_PAGE,
  type Show,
  type ShowPage,
  type ShowSection,
  type Song,
} from '@streamhub/shared';
import { StaleCache } from '../../common/stale-cache.js';
import { PrismaService } from '../../infra/prisma.service.js';
import { SHOW_GENRES, SHOWS } from './shows.catalogue.js';
import { SongsService } from './songs.service.js';
import { episodeNumber } from './shows.order.js';
import { MAX_AGE_MS } from './youtube-sync.service.js';

const FILLER = /^(full|all|episodes?|ep|serial|shows?|tv|web|series|season|sab|ke|ka|ki|\d{1,2})$/;
const wordsOf = (text: string) => text.toLowerCase().match(/[\p{L}\p{M}\p{N}]+/gu) ?? [];

/** Shared letter pairs, 0 to 1. Forgives spellings like "tarak mehta". */
function likeness(a: string, b: string): number {
  const pairs = (text: string) =>
    new Set(Array.from({ length: text.length - 1 }, (_, i) => text.slice(i, i + 2)));
  const [x, y] = [pairs(a), pairs(b)];
  return (2 * [...x].filter((pair) => y.has(pair)).length) / (x.size + y.size || 1);
}

/** Shows whose name has every typed word, also half-typed or slightly misspelt. */
export function matchShows<T extends { title: string }>(shows: T[], text: string): T[] {
  const typed = wordsOf(text);
  const names = typed.filter((word) => !FILLER.test(word));
  const wanted = names.length ? names : typed;
  if (!wanted.length) return [];
  return shows.filter(({ title }) => {
    const words = wordsOf(title);
    return wanted.every((want) =>
      words.some(
        (word) => word.startsWith(want) || (want.length > 3 && likeness(word, want) > 0.6),
      ),
    );
  });
}

@Injectable()
export class ShowsService {
  private readonly cache = new StaleCache<Map<string, Show>>(5 * 60_000, 1);

  constructor(
    private readonly prisma: PrismaService,
    private readonly songs: SongsService,
  ) {}

  async sections(): Promise<ShowSection[]> {
    const shows = await this.all();
    return Object.entries(SHOW_GENRES)
      .map(([key, title]) => ({
        key,
        title,
        shows: SHOWS.flatMap((s) => (s.genre === key ? (shows.get(s.key) ?? []) : [])),
      }))
      .filter((section) => section.shows.length > 0);
  }

  async search(text: string): Promise<Show[]> {
    return matchShows([...(await this.all()).values()], text);
  }

  async page(key: string, season: number, page: number): Promise<ShowPage> {
    const show = (await this.all()).get(key);
    if (!show) throw new NotFoundException('This show is not available');
    const [seasons, rows, pages] = await Promise.all([
      this.prisma.showEpisode.groupBy({
        by: ['season'],
        where: { showKey: key },
        _count: true,
        orderBy: { season: 'asc' },
      }),
      this.prisma.showEpisode.findMany({
        where: { showKey: key, season },
        orderBy: { position: 'asc' },
        skip: (page - 1) * EPISODES_PER_PAGE,
        take: EPISODES_PER_PAGE,
      }),
      this.pages(key, season),
    ]);
    const episodes = await this.songs.byIds(rows.map((row) => row.songId));
    return { show, seasons: seasons.map((s) => s._count), episodes, pages };
  }

  /**
   * The episode numbers each page starts and ends with, read from the titles. Where a title has
   * no number, or the numbers do not rise, the place in the list stands in.
   */
  private async pages(key: string, season: number): Promise<[number, number][]> {
    const rows = await this.prisma.$queryRaw<{ position: number; title: string }[]>`
      SELECT e.position, s.title FROM show_episodes e JOIN youtube_songs s ON s.id = e.song_id
      WHERE e.show_key = ${key} AND e.season = ${season}
        AND (e.position % ${EPISODES_PER_PAGE} IN (0, 1)
          OR e.position = (SELECT max(position) FROM show_episodes
            WHERE show_key = ${key} AND season = ${season}))
      ORDER BY e.position`;
    const at = new Map(rows.map((row) => [row.position, row.title]));
    const total = rows.at(-1)?.position ?? 0;
    const number = (position: number) => episodeNumber(at.get(position) ?? '') ?? position;
    return Array.from({ length: Math.ceil(total / EPISODES_PER_PAGE) }, (_, i) => {
      const from = i * EPISODES_PER_PAGE + 1;
      const to = Math.min(total, from + EPISODES_PER_PAGE - 1);
      const [first, last] = [number(from), number(to)];
      return first <= last ? [first, last] : [from, to];
    });
  }

  /** The show an episode belongs to, and the episodes after it. */
  async after(songId: string): Promise<{ show: Show; next: Song[] } | null> {
    const here = await this.prisma.showEpisode.findFirst({ where: { songId } });
    const show = here && (await this.all()).get(here.showKey);
    if (!show) return null;
    const rows = await this.prisma.showEpisode.findMany({
      where: {
        showKey: here.showKey,
        OR: [
          { season: here.season, position: { gt: here.position } },
          { season: { gt: here.season } },
        ],
      },
      orderBy: [{ season: 'asc' }, { position: 'asc' }],
      take: 50,
    });
    return { show, next: await this.songs.byIds(rows.map((row) => row.songId)) };
  }

  /** Where this user should go on: the episode they left, or the one after a finished one. */
  async resume(userId: string, key: string): Promise<Song | null> {
    const [last] = await this.prisma.$queryRaw<{ id: string; position: number }[]>`
      SELECT h.song_id AS id, h.position FROM watch_history h
      JOIN show_episodes e ON e.song_id = h.song_id AND e.show_key = ${key}
      WHERE h.user_id = ${userId}::uuid ORDER BY h.watched_at DESC LIMIT 1`;
    if (!last) return null;
    if (last.position > 0) return (await this.songs.byIds([last.id]))[0] ?? null;
    return (await this.after(last.id))?.next[0] ?? null;
  }

  private all(): Promise<Map<string, Show>> {
    return this.cache.get('all', async () => {
      const rows = await this.prisma.$queryRaw<(Omit<Show, 'title'> & { key: string })[]>`
        SELECT DISTINCT ON (e.show_key) e.show_key AS key, s.thumbnail,
          s.thumbnail_large AS "thumbnailLarge",
          (count(*) OVER (PARTITION BY e.show_key))::int AS episodes,
          (max(e.season) OVER (PARTITION BY e.show_key))::int AS seasons
        FROM show_episodes e JOIN youtube_songs s ON s.id = e.song_id
        WHERE s.refreshed_at > ${new Date(Date.now() - MAX_AGE_MS)}
        ORDER BY e.show_key, e.season, e.position`;
      const found = new Map(rows.map((row) => [row.key, row]));
      return new Map(
        SHOWS.flatMap(({ key, title }) => {
          const row = found.get(key);
          return row ? [[key, { ...row, title }] as const] : [];
        }),
      );
    });
  }
}
