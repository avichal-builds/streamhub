import { z } from 'zod';
import type { Track } from './music.js';

/** How many videos (and, separately, tracks) one account can like. */
export const MAX_LIKES = 1000;
export const MAX_PLAYLISTS = 50;
/** YouTube's player takes at most 200 videos at once. */
export const MAX_PLAYLIST_SONGS = 200;

export const songIdSchema = z.string().regex(/^[\w-]{11}$/);
export const trackIdSchema = z.string().regex(/^[a-z]+:[\w-]{1,40}$/);

const webUrl = z.url({ protocol: /^https$/ }).max(500);
export const trackSchema: z.ZodType<Track> = z.object({
  id: trackIdSchema,
  title: z.string().min(1).max(300),
  artist: z.string().max(200),
  seconds: z.number().min(0).max(86_400),
  genre: z.string().max(60).nullable(),
  artworkUrls: z.array(webUrl).max(10),
  streamUrl: webUrl,
  sourceUrl: webUrl,
});

export const playlistNameSchema = z
  .string()
  .trim()
  .min(1, 'Enter a name')
  .max(60, 'Use 60 characters or fewer');

/** Likes made before signing in, newest first. */
export const importSchema = z.object({
  songs: z.array(songIdSchema).max(200),
  tracks: z.array(trackSchema).max(50),
});
export type LibraryImport = z.infer<typeof importSchema>;

export interface Playlist {
  id: string;
  name: string;
  /** YouTube video ids in playing order */
  songs: string[];
}

export interface AccountLibrary {
  /** Liked YouTube video ids, newest first */
  songs: string[];
  /** Liked indie tracks, newest first */
  tracks: Track[];
  playlists: Playlist[];
}
