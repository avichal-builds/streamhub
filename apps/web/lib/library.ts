import type { Track } from '@streamhub/shared';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface LibraryState {
  watchlist: string[];
  liked: Track[];
  toggleWatchlist: (titleId: string) => void;
  toggleLiked: (track: Track) => void;
}

/** Saved in this browser only, not in the account yet. Rehydrated after mount (see Startup). */
export const useLibrary = create<LibraryState>()(
  persist(
    (set) => ({
      watchlist: [],
      liked: [],
      toggleWatchlist: (id) =>
        set((s) => ({
          watchlist: s.watchlist.includes(id)
            ? s.watchlist.filter((x) => x !== id)
            : [id, ...s.watchlist],
        })),
      toggleLiked: (track) =>
        set((s) => ({
          liked: s.liked.some((t) => t.id === track.id)
            ? s.liked.filter((t) => t.id !== track.id)
            : [track, ...s.liked],
        })),
    }),
    {
      name: 'streamhub-library',
      skipHydration: true,
      version: 2,
      // Older versions saved liked songs in a different shape.
      migrate: (old) => ({ ...(old as LibraryState), liked: [] }),
    },
  ),
);
