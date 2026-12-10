import { Controller, Get, Query } from '@nestjs/common';
import { ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { MUSIC_GENRES, type MusicGenre, type Track } from '@streamhub/shared';
import { z } from 'zod';
import { ZodValidationPipe } from '../../common/zod-validation.pipe.js';
import { Public } from '../auth/auth.decorators.js';
import { MusicService } from './music.service.js';

const genreSchema = z.enum(MUSIC_GENRES).optional();
const textSchema = z.string().trim().min(2).max(80);

@Public()
@ApiTags('music')
@Controller('music')
export class MusicController {
  constructor(private readonly music: MusicService) {}

  @Get('trending')
  @ApiOperation({ summary: 'Popular tracks, overall or in one genre' })
  @ApiQuery({ name: 'genre', enum: MUSIC_GENRES, required: false })
  async trending(
    @Query('genre', new ZodValidationPipe(genreSchema)) genre?: MusicGenre,
  ): Promise<{ tracks: Track[] }> {
    return { tracks: await this.music.trending(genre) };
  }

  @Get('desi')
  @ApiOperation({ summary: 'Hindi and Punjabi songs by verified independent artists' })
  async desi(): Promise<{ tracks: Track[] }> {
    return { tracks: await this.music.desi() };
  }

  @Get('search')
  @ApiOperation({ summary: 'Search tracks by title or artist' })
  @ApiQuery({ name: 'q', type: String })
  async search(
    @Query('q', new ZodValidationPipe(textSchema)) text: string,
  ): Promise<{ tracks: Track[] }> {
    return { tracks: await this.music.search(text) };
  }
}
