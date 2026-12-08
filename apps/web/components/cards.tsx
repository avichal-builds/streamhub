'use client';

import type { Track } from '@streamhub/shared';
import { Play } from 'lucide-react';
import { formatTime, useCurrentTrack, usePlayer } from '@/lib/player';
import { Artwork } from './artwork';
import { LikeButton } from './player-controls';

const art = 'transition-transform duration-300 group-hover:scale-[1.04]';

/** Plays `tracks` as a queue, starting here. */
export function TrackCard({ track, tracks }: { track: Track; tracks: Track[] }) {
  const playList = usePlayer((s) => s.playList);
  return (
    <button
      type="button"
      aria-label={`Play ${track.title} by ${track.artist}`}
      onClick={() => playList(tracks, track)}
      className="group block w-full text-left"
    >
      <span className="relative block overflow-hidden rounded-lg">
        <Artwork track={track} className={`w-full ${art}`} />
        <span className="absolute right-2.5 bottom-2.5 grid size-11 place-items-center rounded-full bg-play text-ink transition-opacity md:opacity-0 md:group-hover:opacity-100 md:group-focus-visible:opacity-100">
          <Play className="size-5" fill="currentColor" aria-hidden />
        </span>
      </span>
      <span className="mt-2 block truncate font-semibold">{track.title}</span>
      <span className="block truncate text-sm text-muted">{track.artist}</span>
    </button>
  );
}

/** Plays `tracks` as a queue, starting from the row that was pressed. */
export function TrackList({ tracks }: { tracks: Track[] }) {
  const playList = usePlayer((s) => s.playList);
  const currentId = useCurrentTrack()?.id;
  return (
    <ul className="-mx-2">
      {tracks.map((track) => (
        <li key={track.id} className="flex items-center rounded-lg pr-1 hover:bg-raised">
          <button
            type="button"
            aria-label={`Play ${track.title} by ${track.artist}`}
            aria-current={track.id === currentId ? 'true' : undefined}
            onClick={() => playList(tracks, track)}
            className="flex min-w-0 flex-1 items-center gap-3.5 rounded-lg p-2 text-left aria-[current]:text-coral"
          >
            <Artwork track={track} className="size-12 shrink-0 rounded" />
            <span className="min-w-0 flex-1 leading-snug">
              <span className="block truncate font-semibold">{track.title}</span>
              <span className="block truncate text-sm text-muted">{track.artist}</span>
            </span>
            <span className="hidden w-1/4 truncate text-muted lg:block">{track.genre}</span>
            <span className="text-sm text-muted tabular-nums">{formatTime(track.seconds)}</span>
          </button>
          <LikeButton track={track} />
        </li>
      ))}
    </ul>
  );
}
