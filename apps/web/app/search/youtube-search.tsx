'use client';

import type { Song } from '@streamhub/shared';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { SongCard, songGrid } from '@/components/song-card';
import { ApiError, useSession } from '@/lib/session';
import { searchYoutube } from '@/lib/songs';

/**
 * Extra search through all of YouTube. The site gets 100 of these a day, so it starts by itself
 * only for signed-in people and only when our own catalogue found little (`auto`). Answers are
 * saved on the server, so the same song is found without YouTube the next time.
 */
export function YoutubeSearch({ text, auto }: { text: string; auto: boolean }) {
  const signedIn = useSession((s) => s.status === 'user');
  const started = useRef(false);
  const [songs, setSongs] = useState<Song[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');

  async function run() {
    if (busy) return;
    setBusy(true);
    setProblem('');
    try {
      setSongs(await searchYoutube(text));
    } catch (error) {
      setProblem(
        error instanceof ApiError && error.code === 'DAILY_LIMIT'
          ? 'Today’s YouTube searches are used up. They reset tomorrow.'
          : 'YouTube can’t be searched right now. Try again in a minute.',
      );
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    if (auto && signedIn && !started.current) {
      started.current = true;
      void run();
    }
    // Starts once per search (see `started`); `run` is not a dependency on purpose.
  }, [auto, signedIn]);

  if (songs) {
    return (
      <>
        <h3 className="mt-10 mb-4 text-xl font-bold">
          {songs.length ? 'More from all of YouTube' : 'Nothing more on YouTube'}
        </h3>
        <ul className={songGrid}>
          {songs.map((song) => (
            <li key={song.id}>
              <SongCard song={song} />
            </li>
          ))}
        </ul>
      </>
    );
  }
  return (
    <div className="mt-8 text-muted">
      {signedIn ? (
        <button
          type="button"
          onClick={() => void run()}
          aria-disabled={busy}
          className="h-11 rounded-full bg-raised px-5 font-semibold text-text hover:bg-lifted"
        >
          {busy ? 'Searching…' : 'Search all of YouTube'}
        </button>
      ) : (
        <p>
          Not here?{' '}
          <Link href="/login" className="text-text underline underline-offset-4">
            Sign in
          </Link>{' '}
          to search all of YouTube.
        </p>
      )}
      <p role="alert" className="mt-3 text-coral empty:hidden">
        {problem}
      </p>
    </div>
  );
}
