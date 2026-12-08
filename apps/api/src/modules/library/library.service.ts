import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import {
  type AccountLibrary,
  type LibraryImport,
  MAX_LIKES,
  MAX_PLAYLIST_SONGS,
  MAX_PLAYLISTS,
  type Playlist,
  type Track,
} from '@streamhub/shared';
import { Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from '../../infra/prisma.service.js';

const toJson = (track: Track) => ({ ...track }) satisfies Prisma.InputJsonObject;
const full = (message: string) => new ConflictException({ code: 'LIBRARY_FULL', message });

/** Every query is limited to the user's own rows. */
@Injectable()
export class LibraryService {
  constructor(private readonly prisma: PrismaService) {}

  async get(userId: string): Promise<AccountLibrary> {
    const [likes, playlists] = await Promise.all([
      this.prisma.like.findMany({
        where: { userId },
        orderBy: [{ createdAt: 'desc' }, { itemId: 'asc' }],
      }),
      this.prisma.playlist.findMany({
        where: { userId },
        orderBy: { id: 'desc' },
        include: { songs: { orderBy: [{ createdAt: 'asc' }, { songId: 'asc' }] } },
      }),
    ]);
    return {
      songs: likes.filter((like) => !like.track).map((like) => like.itemId),
      tracks: likes.flatMap((like) => (like.track ? [like.track as unknown as Track] : [])),
      playlists: playlists.map(({ id, name, songs }) => ({
        id,
        name,
        songs: songs.map((song) => song.songId),
      })),
    };
  }

  async likeSong(userId: string, id: string): Promise<void> {
    if ((await this.addLikes(userId, 'songs', [{ itemId: id }])) === 0) {
      throw full(`You can like up to ${MAX_LIKES} videos. Remove one first.`);
    }
  }

  async likeTrack(userId: string, track: Track): Promise<void> {
    const item = { itemId: track.id, track: toJson(track) };
    if ((await this.addLikes(userId, 'tracks', [item])) === 0) {
      throw full(`You can like up to ${MAX_LIKES} tracks. Remove one first.`);
    }
  }

  async unlike(userId: string, itemId: string): Promise<void> {
    await this.prisma.like.deleteMany({ where: { userId, itemId } });
  }

  /** Adds what still fits. Safe to repeat. */
  async import(userId: string, { songs, tracks }: LibraryImport): Promise<void> {
    await this.addLikes(
      userId,
      'songs',
      songs.map((itemId) => ({ itemId })),
    );
    await this.addLikes(
      userId,
      'tracks',
      tracks.map((track) => ({ itemId: track.id, track: toJson(track) })),
    );
  }

  async createPlaylist(userId: string, name: string, songId?: string): Promise<Playlist> {
    return this.locked(userId, async (tx) => {
      if ((await tx.playlist.count({ where: { userId } })) >= MAX_PLAYLISTS) {
        throw full(`You can have up to ${MAX_PLAYLISTS} playlists. Delete one first.`);
      }
      const { id } = await tx.playlist.create({
        data: { userId, name, songs: songId ? { create: { songId } } : undefined },
      });
      return { id, name, songs: songId ? [songId] : [] };
    });
  }

  async renamePlaylist(userId: string, id: string, name: string): Promise<void> {
    const { count } = await this.prisma.playlist.updateMany({
      where: { id, userId },
      data: { name },
    });
    if (!count) throw new NotFoundException('This playlist does not exist');
  }

  async deletePlaylist(userId: string, id: string): Promise<void> {
    await this.prisma.playlist.deleteMany({ where: { id, userId } });
  }

  async addToPlaylist(userId: string, playlistId: string, songId: string): Promise<void> {
    await this.locked(userId, async (tx) => {
      const playlist = await tx.playlist.findFirst({
        where: { id: playlistId, userId },
        include: { songs: true },
      });
      if (!playlist) throw new NotFoundException('This playlist does not exist');
      if (playlist.songs.some((song) => song.songId === songId)) return;
      if (playlist.songs.length >= MAX_PLAYLIST_SONGS) {
        throw full(`A playlist holds up to ${MAX_PLAYLIST_SONGS} videos.`);
      }
      await tx.playlistSong.create({ data: { playlistId, songId } });
    });
  }

  async removeFromPlaylist(userId: string, playlistId: string, songId: string): Promise<void> {
    await this.prisma.playlistSong.deleteMany({
      where: { playlistId, songId, playlist: { userId } },
    });
  }

  /** Returns how many of the items are liked afterwards. */
  private addLikes(
    userId: string,
    kind: 'songs' | 'tracks',
    items: { itemId: string; track?: Prisma.InputJsonObject }[],
  ): Promise<number> {
    if (!items.length) return Promise.resolve(0);
    return this.locked(userId, async (tx) => {
      const liked = await tx.like.findMany({
        where: {
          userId,
          track: kind === 'songs' ? { equals: Prisma.DbNull } : { not: Prisma.DbNull },
        },
        select: { itemId: true },
      });
      const known = new Set(liked.map((like) => like.itemId));
      const fresh = items
        .filter((item) => !known.has(item.itemId))
        .slice(0, MAX_LIKES - known.size);
      const now = Date.now();
      await tx.like.createMany({
        // The first item is the newest.
        data: fresh.map((item, i) => ({ ...item, userId, createdAt: new Date(now - i) })),
        skipDuplicates: true,
      });
      return items.filter((item) => known.has(item.itemId)).length + fresh.length;
    });
  }

  /** One change per user at a time, so two tabs cannot slip past a limit together. */
  private locked<T>(userId: string, work: (tx: Prisma.TransactionClient) => Promise<T>) {
    return this.prisma.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${`library:${userId}`}, 0))`;
      return work(tx);
    });
  }
}
