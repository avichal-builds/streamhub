import type { Song } from './songs.js';

/** A web series or TV serial from an official YouTube channel. */
export interface Show {
  key: string;
  title: string;
  seasons: number;
  episodes: number;
  /** From the first episode */
  thumbnail: string;
  thumbnailLarge: string | null;
}

export interface ShowSection {
  key: string;
  title: string;
  shows: Show[];
}

export const EPISODES_PER_PAGE = 48;

export interface ShowPage {
  show: Show;
  /** Number of episodes in each season */
  seasons: number[];
  /** One page of the chosen season */
  episodes: Song[];
  /** First and last episode number on each page of the chosen season */
  pages: [first: number, last: number][];
}
