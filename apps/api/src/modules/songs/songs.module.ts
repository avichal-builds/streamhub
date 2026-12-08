import { Module } from '@nestjs/common';
import { SongsController } from './songs.controller.js';
import { SongsService } from './songs.service.js';
import { YoutubeClient } from './youtube.client.js';
import { YoutubeSyncService } from './youtube-sync.service.js';

@Module({
  controllers: [SongsController],
  providers: [YoutubeClient, YoutubeSyncService, SongsService],
})
export class SongsModule {}
