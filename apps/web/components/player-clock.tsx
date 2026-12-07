'use client';

import { useEffect } from 'react';
import { useLibrary } from '@/lib/library';
import { usePlayer } from '@/lib/player';

/** Stand-in for real audio: moves the position forward. Also loads the saved library. */
export function PlayerClock() {
  const playing = usePlayer((s) => s.playing);
  useEffect(() => void useLibrary.persist.rehydrate(), []);
  useEffect(() => {
    if (!playing) return;
    const timer = setInterval(() => usePlayer.getState().tick(1), 1000);
    return () => clearInterval(timer);
  }, [playing]);
  return null;
}
