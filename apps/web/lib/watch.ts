import type { Song } from '@streamhub/shared';
import { create } from 'zustand';

interface WatchState {
  /** Plays as a playlist inside YouTube's player. Empty means nothing is open. */
  queue: Song[];
  currentId: string | null;
  /** The space the watch page keeps free for the player. Without it the player is small. */
  slot: HTMLElement | null;
  /** YouTube's player script could not load. */
  blocked: boolean;
  /** Starts with the first song unless told otherwise. */
  start: (queue: Song[], id?: string) => void;
  play: (id: string) => void;
  close: () => void;
}

/** What the YouTube player should play. YoutubePlayer follows this state. */
export const useWatch = create<WatchState>((set) => ({
  queue: [],
  currentId: null,
  slot: null,
  blocked: false,
  start: (queue, id = queue[0]?.id) => set({ queue, currentId: id ?? null }),
  play: (currentId) => set({ currentId }),
  close: () => set({ queue: [], currentId: null }),
}));

/** The small player is showing. */
export const useMiniPlayer = () => useWatch((s) => s.queue.length > 0 && !s.slot);
