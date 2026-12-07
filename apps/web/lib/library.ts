import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface LibraryState {
  watchlist: string[];
  liked: string[];
  toggleWatchlist: (titleId: string) => void;
  toggleLiked: (trackId: string) => void;
}

const flip = (list: string[], id: string) =>
  list.includes(id) ? list.filter((x) => x !== id) : [id, ...list];

/** Saved in this browser only until accounts exist. Rehydrated after mount (see PlayerClock). */
export const useLibrary = create<LibraryState>()(
  persist(
    (set) => ({
      watchlist: [],
      liked: [],
      toggleWatchlist: (id) => set((s) => ({ watchlist: flip(s.watchlist, id) })),
      toggleLiked: (id) => set((s) => ({ liked: flip(s.liked, id) })),
    }),
    { name: 'streamhub-library', skipHydration: true },
  ),
);
