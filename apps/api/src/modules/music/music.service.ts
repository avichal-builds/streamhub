import { Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';
import type { MusicGenre, Track } from '@streamhub/shared';
import { StaleCache } from '../../common/stale-cache.js';
import { AudiusProvider, DESI_ARTISTS } from './audius.provider.js';

const MINUTE = 60_000;

@Injectable()
export class MusicService {
  private readonly logger = new Logger(MusicService.name);
  private readonly charts = new StaleCache<Track[]>(30 * MINUTE, 20);
  private readonly searches = new StaleCache<Track[]>(30 * MINUTE, 300);

  constructor(private readonly audius: AudiusProvider) {}

  trending(genre?: MusicGenre): Promise<Track[]> {
    return this.guard(this.charts.get(genre ?? '', () => this.audius.trending(genre)));
  }

  /** Hindi and Punjabi songs by verified independent artists. */
  desi(): Promise<Track[]> {
    return this.guard(this.charts.get('desi:', () => this.audius.byArtists(DESI_ARTISTS)));
  }

  search(text: string): Promise<Track[]> {
    const key = text.toLowerCase().replace(/\s+/g, ' ');
    return this.guard(this.searches.get(key, () => this.audius.search(key)));
  }

  private async guard(tracks: Promise<Track[]>): Promise<Track[]> {
    try {
      return await tracks;
    } catch (error) {
      this.logger.warn(`Music source failed: ${error instanceof Error ? error.message : error}`);
      throw new ServiceUnavailableException();
    }
  }
}
