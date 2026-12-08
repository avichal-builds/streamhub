import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiOperation, ApiParam, ApiQuery, ApiTags } from '@nestjs/swagger';
import type { SessionUser, ShowPage, ShowSection, Song } from '@streamhub/shared';
import { z } from 'zod';
import { ZodValidationPipe } from '../../common/zod-validation.pipe.js';
import { CurrentUser, Public } from '../auth/auth.decorators.js';
import { ShowsService } from './shows.service.js';

const keyPipe = new ZodValidationPipe(z.string().regex(/^[a-z0-9-]{1,48}$/));
const pagePipe = new ZodValidationPipe(z.coerce.number().int().min(1).max(200).default(1));

@ApiTags('shows')
@Controller('shows')
export class ShowsController {
  constructor(private readonly shows: ShowsService) {}

  @Public()
  @Get()
  @ApiOperation({ summary: 'Web series and TV serials by genre' })
  async sections(): Promise<{ sections: ShowSection[] }> {
    return { sections: await this.shows.sections() };
  }

  @Public()
  @Get(':key')
  @ApiOperation({ summary: 'One show with a page of episodes' })
  @ApiParam({ name: 'key', type: String })
  @ApiQuery({ name: 'season', type: Number, required: false })
  @ApiQuery({ name: 'page', type: Number, required: false })
  one(
    @Param('key', keyPipe) key: string,
    @Query('season', pagePipe) season: number,
    @Query('page', pagePipe) page: number,
  ): Promise<ShowPage> {
    return this.shows.page(key, season, page);
  }

  @Get(':key/resume')
  @ApiOperation({ summary: 'The episode the signed-in user should watch next' })
  @ApiParam({ name: 'key', type: String })
  async resume(
    @CurrentUser() user: SessionUser,
    @Param('key', keyPipe) key: string,
  ): Promise<{ episode: Song | null }> {
    return { episode: await this.shows.resume(user.id, key) };
  }
}
