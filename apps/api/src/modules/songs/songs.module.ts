import { Module } from '@nestjs/common';
import { ShowsController } from './shows.controller.js';
import { ShowsService } from './shows.service.js';
import { SongsController } from './songs.controller.js';
import { SongsService } from './songs.service.js';
import { YoutubeClient } from './youtube.client.js';
import { YoutubeSyncService } from './youtube-sync.service.js';

@Module({
  controllers: [SongsController, ShowsController],
  providers: [YoutubeClient, YoutubeSyncService, SongsService, ShowsService],
})
export class SongsModule {}
