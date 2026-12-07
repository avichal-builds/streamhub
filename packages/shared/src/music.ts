/** Genres offered in the app. Values are the provider's own genre names. */
export const MUSIC_GENRES = [
  'Lo-Fi',
  'Electronic',
  'Hip-Hop/Rap',
  'Pop',
  'House',
  'Ambient',
  'Jazz',
  'Acoustic',
  'World',
] as const;
export type MusicGenre = (typeof MUSIC_GENRES)[number];

/** A playable track from any source. */
export interface Track {
  /** "<source>:<id at the source>" */
  id: string;
  title: string;
  artist: string;
  seconds: number;
  genre: string | null;
  /** The same cover on several servers, best first. May be empty. */
  artworkUrls: string[];
  streamUrl: string;
  /** The track's page at its source. Must stay visible in the player (licence condition). */
  sourceUrl: string;
}
