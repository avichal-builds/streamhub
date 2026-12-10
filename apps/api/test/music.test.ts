import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/configure-app.js';
import { DESI_ARTISTS, pickTracks, takeTurns } from '../src/modules/music/audius.provider.js';

const raw = {
  id: 'abc1',
  title: 'Slow Rain ',
  duration: 200,
  genre: 'Lo-Fi',
  permalink: '/neem/slow-rain',
  artwork: { '480x480': 'https://node.example/a.jpg', mirrors: ['https://two.example'] },
  is_streamable: true,
  is_stream_gated: false,
  is_unlisted: false,
  allowed_api_keys: null,
  user: { handle: 'neem', name: 'Neem', is_verified: true },
};

describe('pickTracks', () => {
  it('maps a track', () => {
    expect(pickTracks([raw])).toEqual([
      {
        id: 'audius:abc1',
        title: 'Slow Rain',
        artist: 'Neem',
        seconds: 200,
        genre: 'Lo-Fi',
        artworkUrls: ['https://node.example/a.jpg', 'https://two.example/a.jpg'],
        streamUrl: 'https://api.audius.co/v1/tracks/abc1/stream?app_name=AviStream',
        sourceUrl: 'https://audius.co/neem/slow-rain',
      },
    ]);
  });

  it.each([
    ['unverified uploaders', { user: { ...raw.user, is_verified: false } }],
    ['gated tracks', { is_stream_gated: true }],
    ['unlisted tracks', { is_unlisted: true }],
    ['tracks closed to other apps', { allowed_api_keys: ['key'] }],
    ['mashups', { title: 'Bollywood Mashup 2026' }],
    ['DJ mixes', { title: 'Crunkin 140 Mix' }],
    ['blocked uploaders', { user: { ...raw.user, handle: 'SNOmad1' } }],
    ['covers', { title: 'Big Hit (Cover)' }],
    ['hour-long mixes', { duration: 3600 }],
    ['malformed ids', { id: '../users' }],
  ])('leaves out %s', (_, change) => {
    expect(pickTracks([{ ...raw, ...change }])).toEqual([]);
  });

  it('keeps an original mix', () => {
    expect(pickTracks([{ ...raw, title: 'Rain (Original Mix)' }])).toHaveLength(1);
  });

  it('drops repeats of the same song', () => {
    expect(pickTracks([raw, { ...raw, id: 'abc2' }])).toHaveLength(1);
  });
});

describe('takeTurns', () => {
  it('takes one from each list in turn', () => {
    expect(takeTurns([[1, 2, 3], [4], [5, 6]])).toEqual([1, 4, 5, 2, 6, 3]);
    expect(takeTurns([])).toEqual([]);
  });
});

describe('music routes', () => {
  let app: NestExpressApplication;
  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = module.createNestApplication<NestExpressApplication>();
    configureApp(app);
    await app.init();
  });
  afterEach(() => vi.restoreAllMocks());
  afterAll(() => app?.close());

  const get = (path: string) => request(app.getHttpServer()).get(`/api/v1/music/${path}`);

  it('searches without an account and caches the answer', async () => {
    const audius = vi
      .spyOn(globalThis, 'fetch')
      .mockImplementation(async () => Response.json({ data: { tracks: [raw] } }));
    const res = await get('search?q=Slow%20%20Rain').expect(200);
    expect(res.body.tracks[0].title).toBe('Slow Rain');
    await get('search?q=slow%20rain').expect(200);
    expect(audius).toHaveBeenCalledTimes(1);
    expect(String(audius.mock.calls[0]![0])).toContain('is_verified=true');
  });

  it('lists desi artists and skips one that fails', async () => {
    const audius = vi
      .spyOn(globalThis, 'fetch')
      .mockImplementation(async (url) =>
        String(url).includes('/users/handle/omernadeem/')
          ? Response.json({ data: [raw] })
          : new Response('down', { status: 500 }),
      );
    const res = await get('desi').expect(200);
    expect(res.body.tracks.map((t: { title: string }) => t.title)).toEqual(['Slow Rain']);
    expect(audius).toHaveBeenCalledTimes(DESI_ARTISTS.length);
  });

  it('answers 503 when the music source is down', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('down'));
    await get('trending').expect(503);
  });

  it('rejects unknown genres and empty searches', async () => {
    await get('trending?genre=Nope').expect(400);
    await get('search?q=%20').expect(400);
    await get('search').expect(400);
  });
});
