'use client';

import { usePlayer } from '@/lib/player';
import { Cover } from './cover';
import { LikeButton, PlayPause, SeekBar, Transport, useCurrent } from './player-controls';

export function PlayerBar() {
  const current = useCurrent();
  const setOpen = usePlayer((s) => s.setOpen);
  if (!current) return null;
  const { track, album } = current;
  return (
    <section
      aria-label="Player"
      className="fixed inset-x-0 bottom-[calc(4rem+1px+env(safe-area-inset-bottom))] z-30 flex items-center gap-3 border-t border-line bg-raised px-3 py-2 md:bottom-0 md:left-52 md:grid md:grid-cols-[1fr_minmax(18rem,1.6fr)_1fr] md:px-5 md:py-3"
    >
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={`Open player: ${track.name}`}
        className="flex min-w-0 flex-1 items-center gap-3 text-left"
      >
        <Cover album={album} className="size-12 shrink-0 rounded md:size-14" />
        <span className="min-w-0 leading-snug">
          <span className="block truncate font-semibold">{track.name}</span>
          <span className="block truncate text-sm text-muted">{album.artist}</span>
        </span>
      </button>
      <div className="hidden md:block">
        <Transport />
        <SeekBar />
      </div>
      <div className="flex items-center md:justify-end">
        <LikeButton trackId={track.id} name={track.name} />
        <span className="md:hidden">
          <PlayPause />
        </span>
      </div>
    </section>
  );
}
