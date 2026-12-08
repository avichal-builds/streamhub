import { Body, Controller, Delete, Get, HttpCode, Param, Put } from '@nestjs/common';
import { ApiOperation, ApiParam, ApiTags } from '@nestjs/swagger';
import {
  type HistoryItem,
  progressSchema,
  type SessionUser,
  songIdSchema,
} from '@streamhub/shared';
import { ZodValidationPipe } from '../../common/zod-validation.pipe.js';
import { CurrentUser } from '../auth/auth.decorators.js';
import { HistoryService } from './history.service.js';

/** What the signed-in user watched, and where they stopped. */
@ApiTags('history')
@Controller('history')
export class HistoryController {
  constructor(private readonly history: HistoryService) {}

  @Get()
  @ApiOperation({ summary: 'Watched videos, newest first' })
  async list(@CurrentUser() user: SessionUser): Promise<{ items: HistoryItem[] }> {
    return { items: await this.history.list(user.id) };
  }

  @Put(':id')
  @HttpCode(204)
  @ApiOperation({ summary: 'Remember that a video was watched, up to this second' })
  @ApiParam({ name: 'id', type: String })
  record(
    @CurrentUser() user: SessionUser,
    @Param('id', new ZodValidationPipe(songIdSchema)) id: string,
    @Body(new ZodValidationPipe(progressSchema)) body: { position: number },
  ): Promise<void> {
    return this.history.record(user.id, id, body.position);
  }

  @Delete()
  @HttpCode(204)
  @ApiOperation({ summary: 'Clear the history' })
  clear(@CurrentUser() user: SessionUser): Promise<void> {
    return this.history.remove(user.id);
  }

  @Delete(':id')
  @HttpCode(204)
  @ApiOperation({ summary: 'Remove one video from the history' })
  @ApiParam({ name: 'id', type: String })
  remove(
    @CurrentUser() user: SessionUser,
    @Param('id', new ZodValidationPipe(songIdSchema)) id: string,
  ): Promise<void> {
    return this.history.remove(user.id, id);
  }
}
