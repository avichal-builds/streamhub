'use client';

import { MoonStar } from 'lucide-react';
import Link from 'next/link';
import { useDesi } from '@/lib/music';
import { TrackCard } from './cards';
import { Reveal } from './home/reveal';

/**
 * Hindi and Punjabi songs from independent artists on Audius. Unlike YouTube videos, these play in
 * our own audio player, so they keep going with the screen off and show on the lock screen.
 */
export function DesiIndie({ more = false }: { more?: boolean }) {
  const { data: tracks } = useDesi();
  if (!tracks?.length) return null;
  return (
    <Reveal
      aria-labelledby="desi-title"
      className="relative mb-12 overflow-hidden rounded-2xl border border-line bg-raised p-5 md:rounded-3xl md:p-8"
    >
      <div
        aria-hidden
        className="pointer-events-none absolute -top-32 -right-24 size-80 rounded-full bg-play opacity-25 blur-3xl"
      />
      <div className="relative mb-5 flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div>
          <p className="inline-flex items-center gap-2 rounded-full bg-ink/60 px-3 py-1 text-sm font-semibold">
            <MoonStar className="size-4" aria-hidden />
            Keeps playing with the screen off
          </p>
          <h2 id="desi-title" className="display mt-3 text-3xl md:text-4xl">
            Hindi and Punjabi indie
          </h2>
          <p className="mt-2 max-w-xl text-muted">
            Songs by independent artists, in our own player. Lock your phone and the music goes on,
            with controls on the lock screen.
          </p>
        </div>
        {more && (
          <Link
            href="/music"
            className="shrink-0 font-semibold text-muted underline-offset-4 hover:text-text hover:underline"
          >
            More indie music
          </Link>
        )}
      </div>
      <ul className="no-scrollbar relative -mx-5 flex snap-x gap-4 overflow-x-auto px-5 scroll-px-5 md:-mx-8 md:px-8 md:scroll-px-8">
        {tracks.map((track) => (
          <li key={track.id} className="w-36 shrink-0 snap-start sm:w-44">
            <TrackCard track={track} tracks={tracks} />
          </li>
        ))}
      </ul>
    </Reveal>
  );
}
