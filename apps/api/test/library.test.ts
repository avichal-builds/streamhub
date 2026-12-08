import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import {
  MAX_HISTORY,
  MAX_LIKES,
  MAX_PLAYLIST_SONGS,
  MAX_PLAYLISTS,
  type Track,
} from '@streamhub/shared';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/configure-app.js';
import { PrismaService } from '../src/infra/prisma.service.js';
import { ValkeyService } from '../src/infra/valkey.service.js';

const song = (n: number) => `song${String(n).padStart(7, '0')}`;
const track: Track = {
  id: 'audius:abc',
  title: 'Raat',
  artist: 'Mira',
  seconds: 200,
  genre: null,
  artworkUrls: [],
  streamUrl: 'https://api.audius.co/stream',
  sourceUrl: 'https://audius.co/mira/raat',
};

describe('library and history', () => {
  let app: NestExpressApplication;
  let prisma: PrismaService;
  let asha = '';
  let ravi = '';

  const call = (
    method: 'get' | 'post' | 'put' | 'patch' | 'delete',
    path: string,
    cookie: string,
    body?: object,
  ) => {
    const url = `/api/v1${path.startsWith('/history') ? '' : '/library'}${path}`;
    return request(app.getHttpServer())[method](url).set('Cookie', cookie).send(body);
  };
  const read = async (cookie: string) => (await call('get', '', cookie).expect(200)).body;

  const join = async (name: string) => {
    const res = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({ displayName: name, email: `${name}@example.com`, password: 'correct horse battery' })
      .expect(201);
    const cookies = res.headers['set-cookie'] as unknown as string[];
    return cookies.map((c) => c.split(';')[0]).join('; ');
  };

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = module.createNestApplication<NestExpressApplication>();
    configureApp(app);
    await app.init();
    prisma = app.get(PrismaService);
  });
  beforeEach(async () => {
    await prisma.user.deleteMany();
    const client = app.get(ValkeyService).client!;
    const keys = await client.keys('throttle:test:*');
    if (keys.length) await client.del(keys);
    asha = await join('asha');
    ravi = await join('ravi');
  });
  afterAll(async () => {
    await prisma?.user.deleteMany();
    await app?.close();
  });

  it('needs an account', async () => {
    await call('get', '', '').expect(401);
    await call('put', `/songs/${song(1)}`, '').expect(401);
  });

  it('keeps likes per user, newest first', async () => {
    await call('put', `/songs/${song(1)}`, asha).expect(204);
    await call('put', `/songs/${song(2)}`, asha).expect(204);
    await call('put', `/songs/${song(1)}`, asha).expect(204);
    await call('put', '/tracks', asha, track).expect(204);
    expect(await read(asha)).toEqual({
      songs: [song(2), song(1)],
      tracks: [track],
      playlists: [],
    });
    expect(await read(ravi)).toEqual({ songs: [], tracks: [], playlists: [] });

    await call('delete', `/songs/${song(2)}`, asha).expect(204);
    await call('delete', '/tracks/audius:abc', asha).expect(204);
    expect(await read(asha)).toMatchObject({ songs: [song(1)], tracks: [] });
  });

  it('refuses bad ids and unsafe links', async () => {
    await call('put', '/songs/short', asha).expect(400);
    await call('put', '/tracks', asha, { ...track, sourceUrl: 'javascript:alert(1)' }).expect(400);
  });

  it('merges likes made before signing in', async () => {
    await call('put', `/songs/${song(1)}`, asha).expect(204);
    const body = { songs: [song(3), song(2), song(1)], tracks: [track] };
    await call('post', '/import', asha, body).expect(204);
    await call('post', '/import', asha, body).expect(204);
    const library = await read(asha);
    expect(library.songs).toHaveLength(3);
    expect(library.songs.indexOf(song(3))).toBeLessThan(library.songs.indexOf(song(2)));
    expect(library.tracks).toEqual([track]);
  });

  it('creates, fills, renames and deletes playlists', async () => {
    const { body } = await call('post', '/playlists', asha, {
      name: ' Road trip ',
      songId: song(1),
    }).expect(201);
    expect(body).toMatchObject({ name: 'Road trip', songs: [song(1)] });
    const path = `/playlists/${body.id}`;
    await call('put', `${path}/songs/${song(2)}`, asha).expect(204);
    await call('put', `${path}/songs/${song(1)}`, asha).expect(204);
    await call('patch', path, asha, { name: 'Safar' }).expect(204);
    expect((await read(asha)).playlists).toEqual([
      { id: body.id, name: 'Safar', songs: [song(1), song(2)] },
    ]);
    await call('delete', `${path}/songs/${song(1)}`, asha).expect(204);
    expect((await read(asha)).playlists[0].songs).toEqual([song(2)]);
    await call('delete', path, asha).expect(204);
    expect((await read(asha)).playlists).toEqual([]);
    await call('post', '/playlists', asha, { name: '  ' }).expect(400);
  });

  it('never lets one user touch another user’s playlist', async () => {
    const { body } = await call('post', '/playlists', asha, { name: 'Mine', songId: song(1) });
    const path = `/playlists/${body.id}`;
    await call('put', `${path}/songs/${song(2)}`, ravi).expect(404);
    await call('patch', path, ravi, { name: 'Stolen' }).expect(404);
    await call('delete', `${path}/songs/${song(1)}`, ravi);
    await call('delete', path, ravi);
    expect((await read(asha)).playlists).toEqual([body]);
  });

  it('remembers what was watched, per user', async () => {
    const list = async (cookie: string) =>
      (await call('get', '/history', cookie).expect(200)).body.items;
    await call('get', '/history', '').expect(401);
    await call('put', `/history/${song(1)}`, asha, { position: 90 }).expect(204);
    await call('put', `/history/${song(2)}`, asha, { position: 0 }).expect(204);
    await call('put', `/history/${song(1)}`, asha, { position: 120 }).expect(204);
    await call('put', `/history/${song(1)}`, asha, { position: -1 }).expect(400);
    expect(await list(asha)).toMatchObject([
      { id: song(1), position: 120 },
      { id: song(2), position: 0 },
    ]);
    await call('delete', '/history', ravi).expect(204);
    await call('delete', `/history/${song(1)}`, asha).expect(204);
    expect(await list(asha)).toHaveLength(1);

    const user = await prisma.user.findUniqueOrThrow({ where: { email: 'asha@example.com' } });
    await prisma.watchHistory.createMany({
      data: Array.from({ length: MAX_HISTORY }, (_, i) => ({
        userId: user.id,
        songId: song(i + 10),
        watchedAt: new Date(i),
      })),
    });
    await call('put', `/history/${song(3)}`, asha, { position: 0 }).expect(204);
    expect(await prisma.watchHistory.count()).toBe(MAX_HISTORY);
    expect((await list(asha))[0].id).toBe(song(3));
    await call('delete', '/history', asha).expect(204);
    expect(await list(asha)).toEqual([]);
  });

  it('stops at the limits', async () => {
    const user = await prisma.user.findUniqueOrThrow({ where: { email: 'asha@example.com' } });
    const many = (n: number) => Array.from({ length: n }, (_, i) => song(i));
    await prisma.like.createMany({
      data: many(MAX_LIKES).map((itemId) => ({ userId: user.id, itemId })),
    });
    const refused = await call('put', `/songs/${song(MAX_LIKES)}`, asha).expect(409);
    expect(refused.body.error.code).toBe('LIBRARY_FULL');
    await call('put', `/songs/${song(1)}`, asha).expect(204);
    await call('put', '/tracks', asha, track).expect(204);

    const { body } = await call('post', '/playlists', asha, { name: 'Full' });
    await prisma.playlistSong.createMany({
      data: many(MAX_PLAYLIST_SONGS).map((songId) => ({ playlistId: body.id, songId })),
    });
    await call('put', `/playlists/${body.id}/songs/${song(900)}`, asha).expect(409);

    await prisma.playlist.createMany({
      data: many(MAX_PLAYLISTS - 1).map((name) => ({ userId: user.id, name })),
    });
    await call('post', '/playlists', asha, { name: 'One more' }).expect(409);
  });
});
