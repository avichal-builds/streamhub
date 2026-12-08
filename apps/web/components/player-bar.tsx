'use client';

import { usePathname } from 'next/navigation';
import { useCurrentTrack, usePlayer } from '@/lib/player';
import { useMiniPlayer } from '@/lib/watch';
import { Artwork } from './artwork';
import { LikeButton, PlayPause, SeekBar, Transport, Volume } from './player-controls';

export function PlayerBar() {
  const track = useCurrentTrack();
  // YouTube does not allow anything in front of its player, so the bar stays away from it.
  const mini = useMiniPlayer();
  const watching = usePathname() === '/watch' || mini;
  if (!track || watching) return null;
  return (
    <section
      aria-label="Player"
      className="fixed inset-x-0 bottom-[calc(4rem+1px+env(safe-area-inset-bottom))] z-30 flex items-center gap-3 border-t border-line bg-raised px-3 py-2 md:bottom-0 md:left-52 md:grid md:grid-cols-[1fr_minmax(18rem,1.6fr)_1fr] md:px-5 md:py-3"
    >
      <button
        type="button"
        onClick={() => usePlayer.setState({ open: true })}
        aria-label={`Open player: ${track.title}`}
        className="flex min-w-0 flex-1 items-center gap-3 text-left"
      >
        <Artwork track={track} className="size-12 shrink-0 rounded md:size-14" />
        <span className="min-w-0 leading-snug">
          <span className="block truncate font-semibold">{track.title}</span>
          <span className="block truncate text-sm text-muted">{track.artist}</span>
        </span>
      </button>
      <div className="hidden md:block">
        <Transport />
        <SeekBar />
      </div>
      <div className="flex items-center md:justify-end">
        <Volume />
        <LikeButton track={track} />
        <span className="md:hidden">
          <PlayPause />
        </span>
      </div>
    </section>
  );
}
