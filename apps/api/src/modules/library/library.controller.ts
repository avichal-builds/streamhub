import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post, Put } from '@nestjs/common';
import { ApiOperation, ApiParam, ApiTags } from '@nestjs/swagger';
import {
  type AccountLibrary,
  importSchema,
  type LibraryImport,
  type Playlist,
  playlistNameSchema,
  type SessionUser,
  songIdSchema,
  type Track,
  trackIdSchema,
  trackSchema,
} from '@streamhub/shared';
import { z } from 'zod';
import { ZodValidationPipe } from '../../common/zod-validation.pipe.js';
import { CurrentUser } from '../auth/auth.decorators.js';
import { LibraryService } from './library.service.js';

const createSchema = z.object({ name: playlistNameSchema, songId: songIdSchema.optional() });
const renameSchema = z.object({ name: playlistNameSchema });

const songPipe = new ZodValidationPipe(songIdSchema);
const playlistPipe = new ZodValidationPipe(z.uuid());

/** Likes and playlists of the signed-in user. */
@ApiTags('library')
@Controller('library')
export class LibraryController {
  constructor(private readonly library: LibraryService) {}

  @Get()
  @ApiOperation({ summary: 'All likes and playlists' })
  get(@CurrentUser() user: SessionUser): Promise<AccountLibrary> {
    return this.library.get(user.id);
  }

  @Post('import')
  @HttpCode(204)
  @ApiOperation({ summary: 'Add likes that were made before signing in' })
  import(
    @CurrentUser() user: SessionUser,
    @Body(new ZodValidationPipe(importSchema)) body: LibraryImport,
  ): Promise<void> {
    return this.library.import(user.id, body);
  }

  @Put('songs/:id')
  @HttpCode(204)
  @ApiOperation({ summary: 'Like a YouTube song or film' })
  @ApiParam({ name: 'id', type: String })
  likeSong(@CurrentUser() user: SessionUser, @Param('id', songPipe) id: string): Promise<void> {
    return this.library.likeSong(user.id, id);
  }

  @Delete('songs/:id')
  @HttpCode(204)
  @ApiOperation({ summary: 'Remove a liked song or film' })
  @ApiParam({ name: 'id', type: String })
  unlikeSong(@CurrentUser() user: SessionUser, @Param('id', songPipe) id: string): Promise<void> {
    return this.library.unlike(user.id, id);
  }

  @Put('tracks')
  @HttpCode(204)
  @ApiOperation({ summary: 'Like an indie track' })
  likeTrack(
    @CurrentUser() user: SessionUser,
    @Body(new ZodValidationPipe(trackSchema)) track: Track,
  ): Promise<void> {
    return this.library.likeTrack(user.id, track);
  }

  @Delete('tracks/:id')
  @HttpCode(204)
  @ApiOperation({ summary: 'Remove a liked indie track' })
  @ApiParam({ name: 'id', type: String })
  unlikeTrack(
    @CurrentUser() user: SessionUser,
    @Param('id', new ZodValidationPipe(trackIdSchema)) id: string,
  ): Promise<void> {
    return this.library.unlike(user.id, id);
  }

  @Post('playlists')
  @ApiOperation({ summary: 'Create a playlist, optionally with a first video' })
  create(
    @CurrentUser() user: SessionUser,
    @Body(new ZodValidationPipe(createSchema)) body: z.infer<typeof createSchema>,
  ): Promise<Playlist> {
    return this.library.createPlaylist(user.id, body.name, body.songId);
  }

  @Patch('playlists/:id')
  @HttpCode(204)
  @ApiOperation({ summary: 'Rename a playlist' })
  @ApiParam({ name: 'id', type: String })
  rename(
    @CurrentUser() user: SessionUser,
    @Param('id', playlistPipe) id: string,
    @Body(new ZodValidationPipe(renameSchema)) body: z.infer<typeof renameSchema>,
  ): Promise<void> {
    return this.library.renamePlaylist(user.id, id, body.name);
  }

  @Delete('playlists/:id')
  @HttpCode(204)
  @ApiOperation({ summary: 'Delete a playlist' })
  @ApiParam({ name: 'id', type: String })
  remove(@CurrentUser() user: SessionUser, @Param('id', playlistPipe) id: string): Promise<void> {
    return this.library.deletePlaylist(user.id, id);
  }

  @Put('playlists/:id/songs/:songId')
  @HttpCode(204)
  @ApiOperation({ summary: 'Add a video to a playlist' })
  @ApiParam({ name: 'id', type: String })
  @ApiParam({ name: 'songId', type: String })
  addSong(
    @CurrentUser() user: SessionUser,
    @Param('id', playlistPipe) id: string,
    @Param('songId', songPipe) songId: string,
  ): Promise<void> {
    return this.library.addToPlaylist(user.id, id, songId);
  }

  @Delete('playlists/:id/songs/:songId')
  @HttpCode(204)
  @ApiOperation({ summary: 'Remove a video from a playlist' })
  @ApiParam({ name: 'id', type: String })
  @ApiParam({ name: 'songId', type: String })
  removeSong(
    @CurrentUser() user: SessionUser,
    @Param('id', playlistPipe) id: string,
    @Param('songId', songPipe) songId: string,
  ): Promise<void> {
    return this.library.removeFromPlaylist(user.id, id, songId);
  }
}
