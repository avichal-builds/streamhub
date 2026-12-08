'use client';

import { Heart } from 'lucide-react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useCallback, useEffect } from 'react';
import { SongRow } from '@/components/song-card';
import { useLibrary } from '@/lib/library';
import { ApiError } from '@/lib/session';
import { formatAge, formatViews, useSong } from '@/lib/songs';
import { useWatch } from '@/lib/watch';

/** Shows `?v=` and what comes after it. The player itself lives in YoutubePlayer. */
export function WatchView() {
  const id = useSearchParams().get('v') ?? '';
  const { queue, blocked, start, play } = useWatch();
  const index = queue.findIndex((song) => song.id === id);
  const song = queue[index];
  const { data, error, refetch } = useSong(id, id !== '' && !song);

  // A song from outside the queue starts a new one.
  useEffect(() => {
    if (data?.song.id === id && !song) start([data.song, ...data.related]);
  }, [data, id, song, start]);

  // Only a new address means somebody picked a song; the player also moves on by itself.
  const known = index >= 0;
  useEffect(() => {
    if (known && useWatch.getState().currentId !== id) play(id);
  }, [id, known, play]);

  // A stable function, so React only calls it when the element comes or goes.
  const keepSlot = useCallback((slot: HTMLDivElement | null) => useWatch.setState({ slot }), []);

  useEffect(() => {
    if (song) document.title = `${song.title} · StreamHub`;
  }, [song]);

  const missing = !id || (error instanceof ApiError && /NOT_FOUND|BAD_REQUEST/.test(error.code));
  if (missing) {
    return (
      <div className="px-4 pt-8 md:px-0">
        <h1 className="text-2xl font-bold">This video isn’t available</h1>
        <Link href="/" className="mt-3 inline-block underline underline-offset-4">
          Go to home
        </Link>
      </div>
    );
  }

  return (
    <div className="grid gap-x-7 gap-y-8 xl:grid-cols-[minmax(0,1fr)_25rem]">
      <div className="min-w-0">
        {/* YoutubePlayer places the video exactly here. */}
        <div
          ref={keepSlot}
          className="aspect-video max-h-[75dvh] min-h-[200px] w-full overflow-hidden bg-black md:rounded-xl"
        />
        <div className="px-4 pt-4 md:px-0">
          {blocked && (
            <p role="alert" className="mb-3 text-coral">
              YouTube’s player can’t load. Check your connection or ad blocker, then reload.
            </p>
          )}
          {error && !song && (
            <p role="alert">
              This video can’t be loaded right now.{' '}
              <button type="button" onClick={() => void refetch()} className="underline">
                Try again
              </button>
            </p>
          )}
          {song && (
            <>
              <h1 className="text-xl leading-snug font-bold text-pretty md:text-2xl">
                {song.title}
              </h1>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                <p className="text-muted">
                  <span className="font-semibold text-text">{song.channel}</span> on YouTube
                  <br />
                  {formatViews(song.views)}, {formatAge(song.publishedAt)}
                </p>
                <SaveSong id={song.id} />
              </div>
            </>
          )}
        </div>
      </div>
      {song && (
        <section className="px-4 md:px-0">
          <h2 className="mb-4 text-xl font-bold">Up next</h2>
          <ul className="space-y-4">
            {queue.slice(index + 1).map((item) => (
              <li key={item.id}>
                <SongRow song={item} />
              </li>
            ))}
          </ul>
          {index === queue.length - 1 && <p className="text-muted">This is the last one.</p>}
        </section>
      )}
    </div>
  );
}

function SaveSong({ id }: { id: string }) {
  const saved = useLibrary((s) => s.songs.includes(id));
  const toggle = useLibrary((s) => s.toggleSong);
  return (
    <button
      type="button"
      aria-pressed={saved}
      onClick={() => toggle(id)}
      className="flex h-11 items-center gap-2 rounded-full bg-raised px-5 font-semibold hover:bg-lifted aria-pressed:text-coral"
    >
      <Heart className="size-5" fill={saved ? 'currentColor' : 'none'} aria-hidden />
      Like
    </button>
  );
}
