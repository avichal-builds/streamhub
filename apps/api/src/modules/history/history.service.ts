import { Injectable } from '@nestjs/common';
import { type HistoryItem, MAX_HISTORY } from '@streamhub/shared';
import { PrismaService } from '../../infra/prisma.service.js';

@Injectable()
export class HistoryService {
  constructor(private readonly prisma: PrismaService) {}

  /** Newest first. */
  async list(userId: string): Promise<HistoryItem[]> {
    const rows = await this.prisma.watchHistory.findMany({
      where: { userId },
      orderBy: { watchedAt: 'desc' },
      take: MAX_HISTORY,
    });
    return rows.map(({ songId, position, watchedAt }) => ({
      id: songId,
      position,
      watchedAt: watchedAt.toISOString(),
    }));
  }

  async record(userId: string, songId: string, position: number): Promise<void> {
    const watchedAt = new Date();
    await this.prisma.watchHistory.upsert({
      where: { userId_songId: { userId, songId } },
      create: { userId, songId, position, watchedAt },
      update: { position, watchedAt },
    });
    await this.prisma.$executeRaw`
      DELETE FROM watch_history WHERE user_id = ${userId}::uuid AND song_id IN (
        SELECT song_id FROM watch_history WHERE user_id = ${userId}::uuid
        ORDER BY watched_at DESC OFFSET ${MAX_HISTORY})`;
  }

  /** Removes one video, or everything. */
  async remove(userId: string, songId?: string): Promise<void> {
    await this.prisma.watchHistory.deleteMany({ where: { userId, songId } });
  }
}
