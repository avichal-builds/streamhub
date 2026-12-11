import type { Show } from './shows.js';

/** A song, full film, episode or podcast on YouTube. Only ever played in YouTube's own embedded player. */
export interface Song {
  /** YouTube video id */
  id: string;
  kind: 'song' | 'movie' | 'episode' | 'podcast';
  title: string;
  channel: string;
  views: number;
  seconds: number;
  publishedAt: string;
  thumbnail: string;
  /** 1280×720, when YouTube has it */
  thumbnailLarge: string | null;
}

export interface SongSection {
  key: string;
  title: string;
  songs: Song[];
}

export interface SongSearchResult {
  songs: Song[];
  movies: Song[];
  podcasts: Song[];
  shows: Show[];
}
