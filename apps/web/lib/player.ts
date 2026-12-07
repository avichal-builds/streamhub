import { create } from 'zustand';
import { getTrack } from './sample-data';

export type Repeat = 'off' | 'all' | 'one';

interface PlayerState {
  /** Order the list was started in, so shuffle can be undone. */
  original: string[];
  queue: string[];
  index: number;
  playing: boolean;
  position: number;
  shuffle: boolean;
  repeat: Repeat;
  open: boolean;
  playList: (ids: string[], startId?: string) => void;
  jumpTo: (index: number) => void;
  toggle: () => void;
  next: () => void;
  previous: () => void;
  seek: (seconds: number) => void;
  tick: (seconds: number) => void;
  toggleShuffle: () => void;
  cycleRepeat: () => void;
  setOpen: (open: boolean) => void;
}

function shuffled(ids: string[]): string[] {
  const out = [...ids];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}

/** Keeps the current track first and shuffles everything else behind it. */
const shuffleAround = (ids: string[], current: string) => [
  current,
  ...shuffled(ids.filter((id) => id !== current)),
];

/**
 * Queue, shuffle and repeat logic. There is no audio yet: PlayerClock calls `tick`
 * once a second. In Phase 3 the real audio element drives `position` instead.
 */
export const usePlayer = create<PlayerState>((set, get) => ({
  original: [],
  queue: [],
  index: 0,
  playing: false,
  position: 0,
  shuffle: false,
  repeat: 'off',
  open: false,

  playList: (ids, startId) => {
    const start = startId ?? ids[0];
    if (!start) return;
    const queue = get().shuffle ? shuffleAround(ids, start) : ids;
    set({ original: ids, queue, index: queue.indexOf(start), position: 0, playing: true });
  },
  jumpTo: (index) => {
    if (get().queue[index]) set({ index, position: 0, playing: true });
  },
  toggle: () => set((s) => ({ playing: s.queue.length > 0 && !s.playing })),
  next: () => {
    const { index, queue, repeat } = get();
    if (index + 1 < queue.length) set({ index: index + 1, position: 0 });
    else if (repeat === 'off') set({ index: 0, position: 0, playing: false });
    else set({ index: 0, position: 0 });
  },
  previous: () => {
    const { index, position } = get();
    // Like most players: the first press restarts the track, the second goes back.
    set({ index: position > 3 ? index : Math.max(0, index - 1), position: 0 });
  },
  seek: (position) => set({ position }),
  tick: (seconds) => {
    const { playing, queue, index, position, repeat, next } = get();
    const id = queue[index];
    if (!playing || !id) return;
    if (position + seconds < getTrack(id).seconds) set({ position: position + seconds });
    else if (repeat === 'one') set({ position: 0 });
    else next();
  },
  toggleShuffle: () => {
    const { shuffle, original, queue, index } = get();
    const current = queue[index];
    if (!current) return set({ shuffle: !shuffle });
    const order = shuffle ? original : shuffleAround(original, current);
    set({ shuffle: !shuffle, queue: order, index: order.indexOf(current) });
  },
  cycleRepeat: () =>
    set((s) => ({ repeat: s.repeat === 'off' ? 'all' : s.repeat === 'all' ? 'one' : 'off' })),
  setOpen: (open) => set({ open }),
}));

export const formatTime = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;
