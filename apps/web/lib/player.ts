import type { Track } from '@streamhub/shared';
import { create } from 'zustand';

export type Repeat = 'off' | 'all' | 'one';

interface PlayerState {
  /** Order the list was started in, so shuffle can be undone. */
  original: Track[];
  queue: Track[];
  index: number;
  playing: boolean;
  /** Waiting for audio data. */
  buffering: boolean;
  position: number;
  /** Goes up whenever the audio must jump to `position`. */
  seeks: number;
  volume: number;
  shuffle: boolean;
  repeat: Repeat;
  open: boolean;
  playList: (tracks: Track[], start?: Track) => void;
  jumpTo: (index: number) => void;
  toggle: () => void;
  next: () => void;
  previous: () => void;
  seek: (seconds: number) => void;
  trackEnded: () => void;
  toggleShuffle: () => void;
  cycleRepeat: () => void;
}

function shuffled<T>(list: T[]): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}

/** Keeps the current track first and shuffles everything else behind it. */
const shuffleAround = (tracks: Track[], current: Track) => [
  current,
  ...shuffled(tracks.filter((t) => t.id !== current.id)),
];
const indexOf = (tracks: Track[], track: Track) => tracks.findIndex((t) => t.id === track.id);

/** What should be playing. The <audio> element in PlayerAudio follows this state. */
export const usePlayer = create<PlayerState>((set, get) => {
  const goTo = (index: number, playing = get().playing) =>
    set((s) => ({ index, playing, position: 0, seeks: s.seeks + 1 }));

  return {
    original: [],
    queue: [],
    index: 0,
    playing: false,
    buffering: false,
    position: 0,
    seeks: 0,
    volume: 1,
    shuffle: false,
    repeat: 'off',
    open: false,

    playList: (tracks, start = tracks[0]) => {
      if (!start) return;
      const queue = get().shuffle ? shuffleAround(tracks, start) : tracks;
      set({ original: tracks, queue });
      goTo(indexOf(queue, start), true);
    },
    jumpTo: (index) => {
      if (get().queue[index]) goTo(index, true);
    },
    toggle: () => set((s) => ({ playing: s.queue.length > 0 && !s.playing })),
    next: () => {
      const { index, queue, repeat } = get();
      if (index + 1 < queue.length) goTo(index + 1);
      else if (repeat === 'off') goTo(0, false);
      else goTo(0);
    },
    previous: () => {
      const { index, position } = get();
      // Like most players: the first press restarts the track, the second goes back.
      goTo(position > 3 ? index : Math.max(0, index - 1));
    },
    seek: (position) => set((s) => ({ position, seeks: s.seeks + 1 })),
    trackEnded: () => {
      const { repeat, index, next } = get();
      if (repeat === 'one') goTo(index);
      else next();
    },
    toggleShuffle: () => {
      const { shuffle, original, queue, index } = get();
      const current = queue[index];
      if (!current) return set({ shuffle: !shuffle });
      const order = shuffle ? original : shuffleAround(original, current);
      set({ shuffle: !shuffle, queue: order, index: indexOf(order, current) });
    },
    cycleRepeat: () =>
      set((s) => ({ repeat: s.repeat === 'off' ? 'all' : s.repeat === 'all' ? 'one' : 'off' })),
  };
});

export const useCurrentTrack = () => usePlayer((s) => s.queue[s.index]);

/** 65 → "1:05", 8585 → "2:23:05" */
export function formatTime(seconds: number): string {
  const two = (n: number) => String(Math.floor(n)).padStart(2, '0');
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  return hours
    ? `${hours}:${two(minutes)}:${two(seconds % 60)}`
    : `${minutes}:${two(seconds % 60)}`;
}
