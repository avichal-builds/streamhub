import { Module } from '@nestjs/common';
import { AudiusProvider } from './audius.provider.js';
import { MusicController } from './music.controller.js';
import { MusicService } from './music.service.js';

@Module({ controllers: [MusicController], providers: [AudiusProvider, MusicService] })
export class MusicModule {}
