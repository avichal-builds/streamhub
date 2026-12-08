import type { Track } from '@streamhub/shared';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface LibraryState {
  liked: Track[];
  /** Songs and films on YouTube. Ids only: YouTube does not allow keeping its titles and pictures for long. */
  songs: string[];
  toggleLiked: (track: Track) => void;
  toggleSong: (id: string) => void;
}

/** Saved in this browser only, not in the account yet. Rehydrated after mount (see Startup). */
export const useLibrary = create<LibraryState>()(
  persist(
    (set) => ({
      liked: [],
      songs: [],
      toggleSong: (id) =>
        set((s) => ({
          // The API looks up at most 200 at a time.
          songs: s.songs.includes(id)
            ? s.songs.filter((x) => x !== id)
            : [id, ...s.songs].slice(0, 200),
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
