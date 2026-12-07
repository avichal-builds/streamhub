'use client';

import { useEffect } from 'react';
import { useLibrary } from '@/lib/library';
import { usePlayer } from '@/lib/player';
import { restoreSession } from '@/lib/session';

/** Stand-in for real audio: moves the position forward. Also loads the saved library and session. */
export function PlayerClock() {
  const playing = usePlayer((s) => s.playing);
  useEffect(() => {
    void useLibrary.persist.rehydrate();
    void restoreSession();
  }, []);
  useEffect(() => {
    if (!playing) return;
    const timer = setInterval(() => usePlayer.getState().tick(1), 1000);
    return () => clearInterval(timer);
  }, [playing]);
  return null;
}
