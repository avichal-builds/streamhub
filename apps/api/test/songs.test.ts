import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/configure-app.js';
import { PrismaService } from '../src/infra/prisma.service.js';
import { stripFiller, toPrefixQuery } from '../src/modules/songs/songs.service.js';
import { LABEL_CHANNELS } from '../src/modules/songs/youtube.channels.js';
import { parseDuration, toSongRow, YoutubeClient } from '../src/modules/songs/youtube.client.js';
import { YoutubeSyncService } from '../src/modules/songs/youtube-sync.service.js';

const DAY = 86_400_000;
const label = LABEL_CHANNELS[0]!;
const video = {
  id: 'aaaaaaaaaa1',
  snippet: {
    title: 'Tum Hi Ho Full Song | Aashiqui 2',
    description: 'Singer: Arijit Singh https://example.com',
    channelId: label.id,
    channelTitle: label.name,
    publishedAt: '2013-04-01T00:00:00Z',
    tags: ['arijit singh'],
    thumbnails: { medium: { url: 'https://i.ytimg.com/vi/a/mqdefault.jpg' } },
  },
  contentDetails: { duration: 'PT4M22S' },
  statistics: { viewCount: '900' },
  status: { embeddable: true, privacyStatus: 'public' },
};
const row = (id: string, snippet: object = {}) =>
  toSongRow({ ...video, id, snippet: { ...video.snippet, ...snippet } })!;

describe('toSongRow', () => {
  it('maps a song and marks label channels as official', () => {
    expect(toSongRow(video)).toMatchObject({ seconds: 262, views: 900, official: true });
    expect(row('aaaaaaaaaa2', { channelId: 'UCsomeone' }).official).toBe(false);
  });

  it.each([
    ['videos that cannot be embedded', { status: { ...video.status, embeddable: false } }],
    ['shorts', { contentDetails: { duration: 'PT45S' } }],
    ['jukeboxes', { contentDetails: { duration: 'PT1H2M' } }],
    ['trailers', { snippet: { ...video.snippet, title: 'Aashiqui 2 Trailer' } }],
    [
      'videos blocked in India',
      { contentDetails: { duration: 'PT4M', regionRestriction: { blocked: ['IN'] } } },
    ],
  ])('leaves out %s', (_, change) => {
    expect(toSongRow({ ...video, ...change })).toBeNull();
  });

  it('keeps full films from rights holders only', () => {
    const movies = LABEL_CHANNELS.find((c) => c.kind === 'movies')!;
    const film = (channelId: string, title = 'Omkara Full Movie', duration = 'PT2H30M') =>
      toSongRow({
        ...video,
        snippet: { ...video.snippet, channelId, title },
        contentDetails: { duration },
      })?.kind;
    expect(film(movies.id)).toBe('movie');
    expect(film(label.id)).toBe('movie');
    expect(film('UCsomeone')).toBeUndefined();
    expect(film(movies.id, 'Omkara Best Scenes')).toBeUndefined();
    expect(film(movies.id, 'Beedi', 'PT4M')).toBeUndefined();
  });

  it('keeps full talks from podcast and katha channels only', () => {
    const podcast = LABEL_CHANNELS.find((c) => c.kind === 'podcasts')!;
    const kindIn = (channelId: string, duration: string, title = 'Startup Founder | Podcast') =>
      toSongRow({
        ...video,
        snippet: { ...video.snippet, channelId, title },
        contentDetails: { duration },
      })?.kind;
    expect(kindIn(podcast.id, 'PT1H5M')).toBe('podcast');
    expect(kindIn(podcast.id, 'PT6M')).toBeUndefined(); // a clip
    expect(kindIn(podcast.id, 'PT30M', 'Episode Trailer')).toBeUndefined();
    expect(kindIn(podcast.id, 'PT6H')).toBeUndefined();
    expect(kindIn('UCsomeone', 'PT1H5M')).toBeUndefined();
  });

  it('takes videos from popular lists by their own rules', () => {
    const popular = (category: string, duration: string, title = 'My Big Vlog') =>
      toSongRow(
        {
          ...video,
          snippet: { ...video.snippet, channelId: 'UCsomeone', title },
          contentDetails: { duration },
        },
        category,
      );
    expect(popular('vlogs', 'PT25M')).toMatchObject({
      kind: 'video',
      category: 'vlogs',
      official: false,
    });
    expect(popular('music', 'PT4M', 'Big Hit (Official Video)')?.kind).toBe('song');
    expect(popular('vlogs', 'PT45S')).toBeNull(); // a short
    expect(popular('vlogs', 'PT5H')).toBeNull();
    expect(popular('vlogs', 'PT20M', 'Movie Trailer')).toBeNull();
    expect(popular('vlogs', 'PT3M', 'Funny clip #shorts')).toBeNull();
    expect(popular('music', 'PT1H', 'Big Hit')).toBeNull();
    expect(toSongRow(video)).not.toHaveProperty('category');
  });

  it('ignores filler words in a search', () => {
    expect(stripFiller('sholay full movie')).toBe('sholay');
    expect(stripFiller('full movie')).toBe('full movie');
  });

  it('parses durations and search words', () => {
    expect(parseDuration('PT1H2M3S')).toBe(3723);
    expect(toPrefixQuery("Tum hi & 'ho")).toBe('tum & hi & ho:*');
    expect(toPrefixQuery('तुम ही')).toBe('तुम & ही:*');
    expect(toPrefixQuery('!!')).toBeNull();
  });
});

describe('songs', () => {
  let app: NestExpressApplication;
  let prisma: PrismaService;
  let sync: YoutubeSyncService;
  const youtube = {
    enabled: true,
    songs: vi.fn(),
    uploads: vi.fn(),
    search: vi.fn(),
    popular: vi.fn(),
  };

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(YoutubeClient)
      .useValue(youtube)
      .compile();
    app = module.createNestApplication<NestExpressApplication>();
    configureApp(app);
    await app.init();
    prisma = app.get(PrismaService);
    sync = app.get(YoutubeSyncService);
  });
  beforeEach(async () => {
    vi.resetAllMocks();
    await prisma.youtubeSong.deleteMany();
    await prisma.youtubeChannelSync.deleteMany();
  });
  afterAll(async () => {
    await prisma?.youtubeSong.deleteMany();
    await prisma?.youtubeChannelSync.deleteMany();
    await app?.close();
  });
  const get = (path: string) => request(app.getHttpServer()).get(`/api/v1/songs${path}`);
  const ids = (res: request.Response) => res.body.songs.map((s: { id: string }) => s.id);

  it('puts the exact name first, tolerates spelling, and finds saved YouTube search results', async () => {
    await sync.save([
      { ...row('aaaaaaaaaa2', { title: 'Ho Tum Hi Mere' }), views: 5000 },
      row('aaaaaaaaaa1'),
      { ...row('aaaaaaaaaa3', { channelId: 'UCsomeone', title: 'Alfaaz Tum Hi Ho' }), views: 1 },
    ]);
    const found = ids(await get('/search?q=tum%20hi%20ho').expect(200));
    expect(found[0]).toBe('aaaaaaaaaa1');
    expect(found).toEqual(expect.arrayContaining(['aaaaaaaaaa2', 'aaaaaaaaaa3']));
    expect(ids(await get('/search?q=tum%20hee%20ho').expect(200))).toContain('aaaaaaaaaa1');
  });

  it('keeps songs from other uploaders out of the home page and out of films', async () => {
    const other = { channelId: 'UCsomeone' };
    await sync.save([
      row('aaaaaaaaaa1'),
      row('aaaaaaaaaa3', other),
      { ...row('aaaaaaaaaa4', { ...other, title: 'Sholay (1975)' }), kind: 'movie' },
    ]);
    const { sections } = (await get('/home').expect(200)).body;
    const onHome = sections.flatMap((s: { songs: { id: string }[] }) => s.songs.map((x) => x.id));
    expect(onHome).not.toContain('aaaaaaaaaa3');
    const film = await get('/search?q=sholay').expect(200);
    expect(film.body.movies).toHaveLength(0);
  });

  it('finds films separately from songs', async () => {
    const film = { ...row('aaaaaaaaaa4', { title: 'Sholay (1975)' }), kind: 'movie' };
    await sync.save([film, row('aaaaaaaaaa1')]);
    const res = await get('/search?q=sholay%20full%20movie').expect(200);
    expect(res.body.movies).toHaveLength(1);
    expect(res.body.songs).toHaveLength(0);
    const { sections } = (await get('/movies').expect(200)).body;
    expect(sections.map((s: { key: string }) => s.key)).toEqual(['popular', 'new', 'classic']);
  });

  it('suggests names while typing', async () => {
    const tags = ['Arijit Singh Songs', 'tum hi ho'];
    await sync.save(['1', '2', '3'].map((n) => row(`aaaaaaaaaa${n}`, { tags })));
    await sync.refreshTerms();
    const terms = async (q: string) => (await get(`/suggest?q=${q}`).expect(200)).body.terms;
    expect(await terms('A')).toEqual(['arijit singh']);
    expect(await terms('sing')).toEqual(['arijit singh']);
    expect(await terms('arjit%20sing')).toEqual(['arijit singh']);
    expect(await terms('%25')).toEqual([]);
  });

  it('returns one song with related ones, and 404 for unknown ids', async () => {
    await sync.save([row('aaaaaaaaaa1'), row('aaaaaaaaaa2')]);
    const res = await get('/aaaaaaaaaa1').expect(200);
    expect(res.body.song.views).toBe(900);
    expect(res.body.related).toHaveLength(1);
    await get('/zzzzzzzzzzz').expect(404);
  });

  it('keeps live YouTube search for signed-in users', async () => {
    await get('/youtube-search?q=kesariya').expect(401);
    expect(youtube.search).not.toHaveBeenCalled();
  });

  it('renews old songs and removes the ones YouTube no longer has', async () => {
    const refreshedAt = new Date(Date.now() - 26 * DAY);
    await sync.save([
      { ...row('aaaaaaaaaa1'), refreshedAt },
      { ...row('aaaaaaaaaa2'), refreshedAt },
    ]);
    youtube.songs.mockResolvedValue([row('aaaaaaaaaa1')]);
    expect(await sync.refreshOldest()).toBe(true);
    expect(await sync.refreshOldest()).toBe(false);
    expect(await prisma.youtubeSong.findMany({ select: { id: true } })).toEqual([
      { id: 'aaaaaaaaaa1' },
    ]);
  });

  it('continues a channel from the saved page', async () => {
    const newestAt = new Date();
    await prisma.youtubeChannelSync.createMany({
      data: LABEL_CHANNELS.map((c) => ({
        channelId: c.id,
        newestAt,
        fullSyncedAt: newestAt,
        nextPageToken: c === label ? 'PAGE2' : null,
      })),
    });
    youtube.uploads.mockResolvedValue({ songs: [row('aaaaaaaaaa1')], nextPageToken: null });
    expect(await sync.step()).toBe(true);
    expect(youtube.uploads).toHaveBeenCalledWith(label.id, 'PAGE2');
    expect(await sync.step()).toBe(false);
  });

  it('copies only videos above the channel minimum', async () => {
    const bhakti = LABEL_CHANNELS.find((c) => c.kind === 'bhakti' && c.minViews)!;
    const newestAt = new Date();
    await prisma.youtubeChannelSync.createMany({
      data: LABEL_CHANNELS.map((c) => ({
        channelId: c.id,
        newestAt,
        fullSyncedAt: c === bhakti ? null : newestAt,
        nextPageToken: null,
      })),
    });
    const own = { channelId: bhakti.id, channelTitle: bhakti.name };
    youtube.uploads.mockResolvedValue({
      songs: [
        { ...row('aaaaaaaaaa1', own), views: 250_000 },
        { ...row('aaaaaaaaaa2', own), views: 99_999 },
      ],
      nextPageToken: null,
    });
    expect(await sync.step()).toBe(true);
    expect((await prisma.youtubeSong.findMany()).map((s) => s.id)).toEqual(['aaaaaaaaaa1']);
  });

  it('lists podcasts, bhajans and Punjabi songs on the explore page and in search', async () => {
    const byKind = (kind: string) => LABEL_CHANNELS.find((c) => c.kind === kind)!;
    const own = (kind: string) => ({ channelId: byKind(kind).id, channelTitle: byKind(kind).name });
    await sync.save([
      toSongRow({
        ...video,
        id: 'aaaaaaaaaa1',
        snippet: { ...video.snippet, ...own('podcasts'), title: 'Startup Journey | Podcast' },
        contentDetails: { duration: 'PT1H' },
      })!,
      row('aaaaaaaaaa2', { ...own('bhakti'), title: 'Hanuman Chalisa Bhajan' }),
      row('aaaaaaaaaa3', { ...own('punjabi'), title: 'Punjabi Dhol Beats' }),
      toSongRow({
        ...video,
        id: 'aaaaaaaaaa4',
        snippet: { ...video.snippet, ...own('katha'), title: 'Ram Katha Day 1' },
        contentDetails: { duration: 'PT3H' },
      })!,
      toSongRow(
        {
          ...video,
          id: 'aaaaaaaaaa5',
          snippet: { ...video.snippet, channelId: 'UCsomeone', title: 'Delhi Vlog' },
          contentDetails: { duration: 'PT20M' },
          statistics: { viewCount: '3000000' },
        },
        'vlogs',
      )!,
    ]);
    const { sections } = (await get('/explore').expect(200)).body;
    const found = Object.fromEntries(
      sections.map((s: { key: string; songs: { id: string }[] }) => [
        s.key,
        s.songs.map((song) => song.id),
      ]),
    );
    expect(found).toMatchObject({
      podcasts: ['aaaaaaaaaa1'],
      bhakti: ['aaaaaaaaaa2'],
      punjabi: ['aaaaaaaaaa3'],
      katha: ['aaaaaaaaaa4'],
      'popular-vlogs': ['aaaaaaaaaa5'],
    });
    const res = await get('/search?q=startup%20journey').expect(200);
    expect(res.body.podcasts.map((s: { id: string }) => s.id)).toEqual(['aaaaaaaaaa1']);
    expect(res.body.songs).toHaveLength(0);
  });

  it('copies popular videos with 10 lakh views or more and leaves known ones alone', async () => {
    const other = { channelId: 'UCsomeone', channelTitle: 'Someone' };
    const vlog = (id: string, views: number) =>
      toSongRow(
        {
          ...video,
          id,
          snippet: { ...video.snippet, ...other, title: `Vlog ${id}` },
          contentDetails: { duration: 'PT20M' },
          statistics: { viewCount: String(views) },
        },
        'entertainment',
      )!;
    await sync.save([row('aaaaaaaaaa9')]); // already known, from a label
    youtube.popular.mockResolvedValue({
      songs: [
        vlog('bbbbbbbbbb1', 2_500_000),
        vlog('bbbbbbbbbb2', 900_000),
        vlog('aaaaaaaaaa9', 5_000_000),
      ],
      nextPageToken: null,
    });
    expect(await sync.discover()).toBe(true);
    const saved = await prisma.youtubeSong.findMany({ orderBy: { id: 'asc' } });
    expect(saved.map((s) => [s.id, s.category, s.official])).toEqual([
      ['aaaaaaaaaa9', null, true],
      ['bbbbbbbbbb1', 'entertainment', false],
    ]);
    expect(youtube.popular).toHaveBeenCalledWith('24', 'entertainment', null);
    expect(youtube.popular).toHaveBeenCalledTimes(1); // the first category only
  });

  it('keeps only the most viewed found videos of a category', async () => {
    const make = (id: string, views: number) =>
      toSongRow(
        {
          ...video,
          id,
          snippet: { ...video.snippet, channelId: 'UCsomeone', title: `Vlog ${id}` },
          contentDetails: { duration: 'PT20M' },
          statistics: { viewCount: String(views) },
        },
        'vlogs',
      )!;
    await sync.save([make('cccccccccc1', 3_000_000), make('cccccccccc2', 1_000_000)]);
    await sync.trimCategory('vlogs', 1);
    expect((await prisma.youtubeSong.findMany()).map((s) => s.id)).toEqual(['cccccccccc1']);
  });

  it('finds popular videos in search, but not among songs', async () => {
    await sync.save([
      toSongRow(
        {
          ...video,
          id: 'dddddddddd1',
          snippet: { ...video.snippet, channelId: 'UCsomeone', title: 'Delhi Street Food Vlog' },
          contentDetails: { duration: 'PT20M' },
          statistics: { viewCount: '3000000' },
        },
        'vlogs',
      )!,
    ]);
    const res = await get('/search?q=street%20food').expect(200);
    expect(res.body.videos.map((s: { id: string }) => s.id)).toEqual(['dddddddddd1']);
    expect(res.body.songs).toHaveLength(0);
  });

  it('renews a popular video the same way it was found', async () => {
    const found = toSongRow(
      {
        ...video,
        id: 'eeeeeeeeee1',
        snippet: { ...video.snippet, channelId: 'UCsomeone', title: 'Big Vlog' },
        contentDetails: { duration: 'PT20M' },
      },
      'vlogs',
    )!;
    await sync.save([{ ...found, refreshedAt: new Date(Date.now() - 26 * DAY) }]);
    youtube.songs.mockResolvedValue([found]);
    expect(await sync.refreshOldest()).toBe(true);
    expect(youtube.songs).toHaveBeenCalledWith(['eeeeeeeeee1'], 'vlogs');
    expect(await prisma.youtubeSong.count()).toBe(1);
  });
});
