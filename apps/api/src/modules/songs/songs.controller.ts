import { Controller, Get, NotFoundException, Param, Query } from '@nestjs/common';
import { ApiOperation, ApiParam, ApiQuery, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import type { Song, SongSearchResult, SongSection } from '@streamhub/shared';
import { z } from 'zod';
import { ZodValidationPipe } from '../../common/zod-validation.pipe.js';
import { Public } from '../auth/auth.decorators.js';
import { SongsService } from './songs.service.js';

const textSchema = z.string().trim().min(2).max(80);
const typedSchema = z.string().trim().min(1).max(80);
const idSchema = z.string().regex(/^[\w-]{11}$/);
const idsSchema = z
  .string()
  .max(2400)
  .transform((value) => value.split(',').filter(Boolean))
  .pipe(z.array(idSchema).max(200));

@ApiTags('songs')
@Controller('songs')
export class SongsController {
  constructor(private readonly songs: SongsService) {}

  @Public()
  @Get('home')
  @ApiOperation({ summary: 'Home page rows of Bollywood songs' })
  async home(): Promise<{ sections: SongSection[] }> {
    return { sections: await this.songs.home() };
  }

  @Public()
  @Get('movies')
  @ApiOperation({ summary: 'Movies page rows of full films' })
  async movies(): Promise<{ sections: SongSection[] }> {
    return { sections: await this.songs.movieHome() };
  }

  @Public()
  @Get('search')
  @ApiOperation({ summary: 'Search the label catalogue. Costs no YouTube quota' })
  @ApiQuery({ name: 'q', type: String })
  search(@Query('q', new ZodValidationPipe(textSchema)) q: string): Promise<SongSearchResult> {
    return this.songs.search(q);
  }

  @Public()
  @Get('suggest')
  @Throttle({ default: { limit: 300, ttl: 60_000 } }) // Runs while typing
  @ApiOperation({ summary: 'Search suggestions for half-typed text' })
  @ApiQuery({ name: 'q', type: String })
  async suggest(
    @Query('q', new ZodValidationPipe(typedSchema)) q: string,
  ): Promise<{ terms: string[] }> {
    return { terms: await this.songs.suggest(q) };
  }

  // Signed-in users only: the whole site shares 100 of these a day.
  @Get('youtube-search')
  @Throttle({ default: { limit: 3, ttl: 60_000 } })
  @ApiOperation({ summary: 'Search all of YouTube. Needs an account' })
  @ApiQuery({ name: 'q', type: String })
  async youtube(
    @Query('q', new ZodValidationPipe(textSchema)) q: string,
  ): Promise<{ songs: Song[] }> {
    return { songs: await this.songs.searchYoutube(q) };
  }

  @Public()
  @Get()
  @ApiOperation({ summary: 'Songs by id, comma separated' })
  @ApiQuery({ name: 'ids', type: String })
  async list(
    @Query('ids', new ZodValidationPipe(idsSchema)) ids: string[],
  ): Promise<{ songs: Song[] }> {
    return { songs: await this.songs.byIds(ids) };
  }

  @Public()
  @Get(':id')
  @ApiOperation({ summary: 'One song and what to play after it' })
  @ApiParam({ name: 'id', type: String })
  async one(
    @Param('id', new ZodValidationPipe(idSchema)) id: string,
  ): Promise<{ song: Song; related: Song[] }> {
    const [song] = await this.songs.byIds([id]);
    if (!song) throw new NotFoundException('This song is not available');
    return { song, related: await this.songs.related(id) };
  }
}
