import {
  Inject,
  Injectable,
  Logger,
  type OnApplicationBootstrap,
  type OnModuleDestroy,
} from '@nestjs/common';
import { ENV, type Env } from '../../config/env.js';
import type { YoutubeSongCreateManyInput } from '../../generated/prisma/models.js';
import { PrismaService } from '../../infra/prisma.service.js';
import { namesShow, SHOWS, type ShowSource } from './shows.catalogue.js';
import { byEpisodeNumber, inWatchingOrder } from './shows.order.js';
import {
  DISCOVER_CATEGORIES,
  DISCOVER_KEEP,
  DISCOVER_MIN_VIEWS,
  DISCOVER_PAGES,
} from './discover.js';
import { LABEL_CHANNELS, minViewsOf } from './youtube.channels.js';
import { YoutubeClient, YoutubeError } from './youtube.client.js';

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
/** YouTube API data may be kept for 30 days at most. */
export const MAX_AGE_MS = 29 * DAY;
const FULL_EVERY = 20 * DAY;
/** Whatever the full passes did not reach is looked up again at this age. */
const REFRESH_AFTER = 25 * DAY;
const SHOWS_EVERY = 10 * DAY;
const NEWEST_EVERY = 6 * HOUR;
const TERMS_EVERY = 12 * HOUR;
const TICK = 10 * 60_000;

/**
 * Copies the upload lists of the label channels into our database, so searching costs no quota.
 * A full pass over all channels uses roughly 5,000 to 6,000 of the 10,000 free daily units.
 */
@Injectable()
export class YoutubeSyncService implements OnApplicationBootstrap, OnModuleDestroy {
  private readonly logger = new Logger(YoutubeSyncService.name);
  private timer?: NodeJS.Timeout;
  private first?: NodeJS.Timeout;
  private stopped = false;
  private running = false;
  private pausedUntil = 0;
  private termsChanged = false;
  private termsAt = 0;

  constructor(
    private readonly prisma: PrismaService,
    private readonly youtube: YoutubeClient,
    @Inject(ENV) private readonly env: Env,
  ) {}

  onApplicationBootstrap(): void {
    if (this.env.NODE_ENV === 'test') return;
    if (!this.youtube.enabled) this.logger.warn('YOUTUBE_API_KEY is empty: no songs are synced');
    this.timer = setInterval(() => void this.tick(), TICK);
    // Visitors who woke up a small server go first.
    this.first = setTimeout(
      () => void this.tick(),
      this.env.NODE_ENV === 'production' ? 30_000 : 0,
    );
  }

  onModuleDestroy(): void {
    this.stopped = true;
    clearInterval(this.timer);
    clearTimeout(this.first);
  }

  async save(songs: YoutubeSongCreateManyInput[]): Promise<void> {
    if (!songs.length) return;
    await this.prisma.$transaction([
      this.prisma.youtubeSong.deleteMany({ where: { id: { in: songs.map((s) => s.id) } } }),
      this.prisma.youtubeSong.createMany({ data: songs, skipDuplicates: true }),
    ]);
  }

  private async tick(): Promise<void> {
    if (this.running) return;
    this.running = true;
    try {
      const expired = new Date(Date.now() - MAX_AGE_MS);
      const { count } = await this.prisma.youtubeSong.deleteMany({
        where: { refreshedAt: { lt: expired } },
      });
      if (count) this.termsChanged = true;
      const current = await this.prisma.showSync.findMany({ where: { syncedAt: { gt: expired } } });
      await this.prisma.showEpisode.deleteMany({
        where: { showKey: { notIn: current.map((show) => show.showKey) } },
      });
      if (this.youtube.enabled && Date.now() >= this.pausedUntil) {
        while (!this.stopped && (await this.next())) {
          // Goes on until nothing is due.
        }
      }
    } catch (error) {
      if (this.stopped) return;
      if (error instanceof YoutubeError && error.outOfQuota) this.pausedUntil = Date.now() + HOUR;
      this.logger.warn(`Sync paused: ${error instanceof Error ? error.message : error}`);
    } finally {
      await this.updateTerms();
      this.running = false;
    }
  }

  private async next(): Promise<boolean> {
    if (await this.syncShow()) return true;
    if (!(await this.refreshOldest()) && !(await this.discover()) && !(await this.step())) {
      return false;
    }
    this.termsChanged = true;
    return true;
  }

  /** Copies all episodes of the show that waited longest. Returns false when none are due. */
  async syncShow(): Promise<boolean> {
    const syncs = new Map(
      (await this.prisma.showSync.findMany()).map((s) => [s.showKey, s.syncedAt.getTime()]),
    );
    const age = (key: string) => syncs.get(key) ?? 0;
    const [show] = SHOWS.filter((s) => Date.now() - age(s.key) > SHOWS_EVERY).sort(
      (a, b) => age(a.key) - age(b.key),
    );
    if (!show) return false;
    const seasons = await Promise.all(
      show.playlists.map((season) =>
        typeof season === 'string' ? this.episodes(season) : this.joined(show, season),
      ),
    );
    for (const season of seasons) {
      for (let i = 0; i < season.length; i += 500) await this.save(season.slice(i, i + 500));
    }
    const syncedAt = new Date();
    await this.prisma.$transaction([
      this.prisma.showEpisode.deleteMany({ where: { showKey: show.key } }),
      this.prisma.showEpisode.createMany({
        data: seasons
          .filter((season) => season.length > 0)
          .flatMap((season, s) =>
            season.map(({ id }, i) => ({
              showKey: show.key,
              season: s + 1,
              position: i + 1,
              songId: id,
            })),
          ),
      }),
      this.prisma.showSync.upsert({
        where: { showKey: show.key },
        create: { showKey: show.key, syncedAt },
        update: { syncedAt },
      }),
    ]);
    this.logger.log(`${show.title}: ${seasons.flat().length} episodes`);
    return true;
  }

  /** One after another, so a small server never holds many big lists at once. */
  private async joined(
    show: ShowSource,
    playlistIds: string[],
  ): Promise<YoutubeSongCreateManyInput[]> {
    const lists: YoutubeSongCreateManyInput[][] = [];
    for (const id of playlistIds) lists.push(await this.episodes(id));
    return byEpisodeNumber(lists, (title) => namesShow(show, title));
  }

  private async episodes(playlistId: string): Promise<YoutubeSongCreateManyInput[]> {
    const found = new Map<string, YoutubeSongCreateManyInput>();
    let pageToken: string | null = null;
    try {
      do {
        const page = await this.youtube.playlist(playlistId, pageToken);
        for (const song of page.songs) if (song.kind === 'episode') found.set(song.id, song);
        pageToken = page.nextPageToken;
      } while (pageToken);
    } catch (error) {
      // The channel removed this playlist.
      if (!(error instanceof YoutubeError) || error.status !== 404) throw error;
    }
    return inWatchingOrder([...found.values()]);
  }

  /** Rebuilds the search suggestions. Takes up to half a minute, so twice a day at most. */
  private async updateTerms(): Promise<void> {
    if (this.stopped || !this.termsChanged || Date.now() - this.termsAt < TERMS_EVERY) return;
    try {
      await this.refreshTerms();
      this.termsChanged = false;
      this.termsAt = Date.now();
    } catch (error) {
      this.logger.warn(
        `Suggestions not updated: ${error instanceof Error ? error.message : error}`,
      );
    }
  }

  async refreshTerms(): Promise<void> {
    await this.prisma.$executeRaw`REFRESH MATERIALIZED VIEW CONCURRENTLY search_terms`;
  }

  /** Renews the oldest songs by id. Returns false when none are due. */
  async refreshOldest(): Promise<boolean> {
    const due = await this.prisma.youtubeSong.findMany({
      where: { refreshedAt: { lt: new Date(Date.now() - REFRESH_AFTER) } },
      orderBy: { refreshedAt: 'asc' },
      select: { id: true, category: true },
      take: 50,
    });
    if (!due.length) return false;
    const ids = due.map((song) => song.id);
    // Videos found through a most-popular list are read again the same way, or they would be dropped.
    const groups = new Map<string, string[]>();
    for (const { id, category } of due) {
      groups.set(category ?? '', [...(groups.get(category ?? '') ?? []), id]);
    }
    const songs = (
      await Promise.all(
        [...groups].map(([category, rows]) => this.youtube.songs(rows, category || undefined)),
      )
    ).flat();
    const found = new Set(songs.map((song) => song.id));
    const gone = ids.filter((id) => !found.has(id));
    await this.prisma.youtubeSong.deleteMany({ where: { id: { in: gone } } });
    await this.save(songs);
    return true;
  }

  /**
   * Once a day per category, copies the videos of YouTube's most-popular list for India that have
   * 10 lakh views or more. Videos we already have stay as they are. Returns false when none is due.
   */
  async discover(): Promise<boolean> {
    const saved = new Map(
      (
        await this.prisma.youtubeChannelSync.findMany({
          where: { channelId: { startsWith: 'popular:' } },
        })
      ).map((s) => [s.channelId, s.newestAt]),
    );
    const category = DISCOVER_CATEGORIES.find((c) => {
      const last = saved.get(`popular:${c.key}`);
      return !last || Date.now() - last.getTime() > DAY;
    });
    if (!category) return false;
    try {
      let pageToken: string | null = null;
      for (let page = 0; page < DISCOVER_PAGES; page++) {
        const found: { songs: YoutubeSongCreateManyInput[]; nextPageToken: string | null } =
          await this.youtube.popular(category.id, category.key, pageToken);
        const wanted = found.songs.filter((song) => Number(song.views) >= DISCOVER_MIN_VIEWS);
        const have = new Set(
          (
            await this.prisma.youtubeSong.findMany({
              where: { id: { in: wanted.map((song) => song.id) } },
              select: { id: true },
            })
          ).map((song) => song.id),
        );
        await this.save(wanted.filter((song) => !have.has(song.id)));
        pageToken = found.nextPageToken;
        if (!pageToken) break;
      }
      await this.trimCategory(category.key);
    } catch (error) {
      // Some lists are not offered; try again tomorrow instead of every ten minutes.
      this.logger.warn(
        `Popular ${category.key}: ${error instanceof Error ? error.message : error}`,
      );
    }
    await this.update(`popular:${category.key}`, { newestAt: new Date() });
    return true;
  }

  /** Keeps the `keep` most viewed found videos of a category and removes the rest. */
  async trimCategory(category: string, keep = DISCOVER_KEEP): Promise<void> {
    await this.prisma.$executeRaw`
      DELETE FROM youtube_songs
      WHERE category = ${category} AND NOT official AND id NOT IN (
        SELECT id FROM youtube_songs WHERE category = ${category} AND NOT official
        ORDER BY views DESC LIMIT ${keep})`;
  }

  /** Fetches one page for the channel that needs it most. Returns false when all are up to date. */
  async step(): Promise<boolean> {
    const now = Date.now();
    const saved = new Map(
      (await this.prisma.youtubeChannelSync.findMany()).map((s) => [s.channelId, s]),
    );
    const states = LABEL_CHANNELS.map((channel) => ({ channel, sync: saved.get(channel.id) }));
    const older = (date: Date | null | undefined, age: number) =>
      !date || now - date.getTime() > age;

    const stale = states.find((s) => older(s.sync?.newestAt, NEWEST_EVERY));
    if (stale) {
      const { songs } = await this.youtube.uploads(stale.channel.id);
      await this.save(popular(stale.channel.id, songs));
      await this.update(stale.channel.id, { newestAt: new Date() });
      return true;
    }

    // Take turns, so every label has songs early on.
    const [next] = states
      .filter((s) => s.sync?.nextPageToken || older(s.sync?.fullSyncedAt, FULL_EVERY))
      .sort((a, b) => (a.sync?.pagesDone ?? 0) - (b.sync?.pagesDone ?? 0));
    if (!next) return false;

    const { channel, sync } = next;
    let page;
    try {
      page = await this.youtube.uploads(channel.id, sync?.nextPageToken);
    } catch (error) {
      // An expired page token would fail forever, so start this channel again next time.
      if (error instanceof YoutubeError && error.status === 400 && sync?.nextPageToken) {
        await this.update(channel.id, { nextPageToken: null, pagesDone: 0 });
      }
      throw error;
    }
    await this.save(popular(channel.id, page.songs));
    const pagesDone = (sync?.pagesDone ?? 0) + 1;
    if (page.nextPageToken && pagesDone < channel.maxPages) {
      await this.update(channel.id, { nextPageToken: page.nextPageToken, pagesDone });
    } else {
      this.logger.log(`${channel.name}: all ${pagesDone} pages copied`);
      await this.update(channel.id, {
        nextPageToken: null,
        pagesDone: 0,
        fullSyncedAt: new Date(),
      });
    }
    return true;
  }

  private update(
    channelId: string,
    data: {
      nextPageToken?: string | null;
      pagesDone?: number;
      fullSyncedAt?: Date;
      newestAt?: Date;
    },
  ) {
    return this.prisma.youtubeChannelSync.upsert({
      where: { channelId },
      create: { channelId, ...data },
      update: data,
    });
  }
}

/** Leaves out videos with fewer views than the channel's minimum (none for most channels). */
function popular(channelId: string, songs: YoutubeSongCreateManyInput[]) {
  const min = minViewsOf(channelId);
  return min ? songs.filter((song) => Number(song.views) >= min) : songs;
}
