import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/configure-app.js';
import { PrismaService } from '../src/infra/prisma.service.js';
import { namesShow, SHOWS } from '../src/modules/songs/shows.catalogue.js';
import {
  byEpisodeNumber,
  episodeNumber,
  inWatchingOrder,
} from '../src/modules/songs/shows.order.js';
import { matchShows, ShowsService } from '../src/modules/songs/shows.service.js';
import { toSongRow, YoutubeClient } from '../src/modules/songs/youtube.client.js';
import { YoutubeSyncService } from '../src/modules/songs/youtube-sync.service.js';

const video = (id: string, title: string) =>
  toSongRow({
    id,
    snippet: {
      title,
      channelId: 'UCNJcSUSzUeFm8W9P7UUlSeQ',
      channelTitle: 'The Viral Fever',
      publishedAt: '2021-04-01T00:00:00Z',
      thumbnails: { medium: { url: 'https://i.ytimg.com/vi/a/mqdefault.jpg' } },
    },
    contentDetails: { duration: 'PT25M' },
    statistics: {},
    status: { embeddable: true, privacyStatus: 'public' },
  });

describe('episodes', () => {
  it.each([
    ["TVF's Aspirants | S01 E02 | Teacher", 2],
    ['Girls Hostel S2 EP03 | The Mistake', 3],
    ['Girls Hostel | S1EP04 | Friends', 4],
    ['रामायण - EP 12 - राम', 12],
    ['CID Season 1 - Episode 630 - Case', 630],
    ['Pavitra Rishta | Ep. 819 | Arjun', 819],
    ['FULL EPISODE! 3960 - Taarak Mehta', 3960],
    ['The Season Finale', null],
  ])('reads the number in %s', (title, number) => {
    expect(episodeNumber(title)).toBe(number);
  });

  it('puts newest-first playlists in watching order', () => {
    const order = (...titles: string[]) =>
      inWatchingOrder(titles.map((title) => ({ title }))).map((item) => item.title);
    expect(order('Finale', 'Ep 10', 'Ep 2', 'Ep 1')).toEqual(['Ep 1', 'Ep 2', 'Ep 10', 'Finale']);
    expect(order('B', 'A', 'Ep 1')).toEqual(['B', 'A', 'Ep 1']);
  });

  it('joins split playlists by episode number', () => {
    const list = (...titles: string[]) => titles.map((title) => ({ title }));
    const joined = byEpisodeNumber([
      list('Ep 3 - official', 'Ep 1 - official', 'Best of'),
      list('Ep 2 - other', 'Ep 3 - other'),
    ]);
    expect(joined.map((item) => item.title)).toEqual([
      'Ep 1 - official',
      'Ep 2 - other',
      'Ep 3 - official',
    ]);
  });

  it('knows which titles name a show', () => {
    const cid = { key: 'cid', title: 'CID' };
    expect(namesShow(cid, 'Officer Abhijeet | (सीआईडी) Season 1 - Episode 674')).toBe(true);
    expect(namesShow(cid, 'Crime Patrol Satark Season 2 - Ep 354')).toBe(false);
    expect(namesShow(cid, 'Acid attack')).toBe(false);
    const hero = { key: 'hero-gayab-mode-on', title: 'Hero: Gayab Mode On' };
    expect(namesShow(hero, 'Baalveer Returns - Ep 327')).toBe(false);
    expect(namesShow(hero, 'Hero - Gayab Mode On - Ep 236')).toBe(true);
    const baalveer = { key: 'baalveer', title: 'Baalveer' };
    expect(namesShow(baalveer, 'Baal Veer | Full Episode | Episode 1')).toBe(true);
    expect(namesShow(baalveer, 'Baalveer Returns | Episode 52')).toBe(false);
  });

  it('keeps full episodes only', () => {
    expect(video('aaaaaaaaaa1', 'Aspirants Ep 1')?.kind).toBe('episode');
    expect(video('aaaaaaaaaa1', 'Aspirants Trailer')).toBeNull();
  });

  it('has unique, well-formed shows', () => {
    expect(new Set(SHOWS.map((s) => s.key)).size).toBe(SHOWS.length);
    for (const show of SHOWS) {
      expect(show.key).toMatch(/^[a-z0-9-]{1,48}$/);
      expect(show.playlists.length).toBeGreaterThan(0);
    }
  });

  it('finds shows by half-typed and misspelt names', () => {
    const find = (text: string) => matchShows(SHOWS, text).map((s) => s.key);
    expect(find('tarak mehta')).toEqual(['taarak-mehta-ka-ooltah-chashmah']);
    expect(find('kota fac')).toEqual(['kota-factory']);
    expect(find('cid full episode')).toEqual(['cid', 'cid-season-2']);
    expect(find('tum hi ho')).toEqual([]);
  });
});

describe('shows', () => {
  let app: NestExpressApplication;
  let prisma: PrismaService;
  const youtube = { enabled: true, playlist: vi.fn() };
  const clean = async () => {
    await prisma?.user.deleteMany();
    await prisma?.showEpisode.deleteMany();
    await prisma?.showSync.deleteMany();
    await prisma?.youtubeSong.deleteMany();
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
    await clean();
  });
  afterAll(async () => {
    await clean();
    await app?.close();
  });

  it('copies a show, lists its episodes and continues with the next one', async () => {
    const show = SHOWS[0]!;
    youtube.playlist
      .mockResolvedValueOnce({ songs: [video('aaaaaaaaaa2', 'Ep 2')], nextPageToken: 'P2' })
      .mockResolvedValueOnce({ songs: [video('aaaaaaaaaa1', 'Ep 1')], nextPageToken: null });
    expect(await app.get(YoutubeSyncService).syncShow()).toBe(true);
    expect(youtube.playlist).toHaveBeenLastCalledWith(show.playlists[0], 'P2');

    const get = (path: string) => request(app.getHttpServer()).get(`/api/v1${path}`);
    const { sections } = (await get('/shows').expect(200)).body;
    expect(sections).toMatchObject([{ key: 'web', shows: [{ key: show.key, episodes: 2 }] }]);

    const page = (await get(`/shows/${show.key}`).expect(200)).body;
    expect(page.seasons).toEqual([2]);
    expect(page.pages).toEqual([[1, 2]]);
    expect(page.episodes.map((e: { title: string }) => e.title)).toEqual(['Ep 1', 'Ep 2']);
    await get('/shows/unknown').expect(404);
    await get(`/shows/${show.key}/resume`).expect(401);

    const one = (await get('/songs/aaaaaaaaaa1').expect(200)).body;
    expect(one.show.key).toBe(show.key);
    expect(one.related).toMatchObject([{ id: 'aaaaaaaaaa2' }]);

    const search = (await get('/songs/search?q=aspirants').expect(200)).body;
    expect(search).toMatchObject({ songs: [], movies: [], shows: [{ key: show.key }] });

    const { id: userId } = await prisma.user.create({
      data: { email: 'show@example.com', passwordHash: 'x', displayName: 'Show' },
    });
    const resume = async () => (await app.get(ShowsService).resume(userId, show.key))?.id;
    expect(await resume()).toBeUndefined();
    const where = { userId_songId: { userId, songId: 'aaaaaaaaaa1' } };
    await prisma.watchHistory.create({ data: { ...where.userId_songId, position: 300 } });
    expect(await resume()).toBe('aaaaaaaaaa1');
    await prisma.watchHistory.update({ where, data: { position: 0 } });
    expect(await resume()).toBe('aaaaaaaaaa2');
  });
});
