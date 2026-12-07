'use client';

import Link from 'next/link';
import { Poster, TrackList } from '@/components/cards';
import { useLibrary } from '@/lib/library';
import { titles, tracks } from '@/lib/sample-data';

const link = 'font-semibold text-text underline underline-offset-4';

/** Looks saved ids up, skipping any that no longer exist. */
const pick = <T extends { id: string }>(ids: string[], list: T[]) =>
  ids.flatMap((id) => list.find((item) => item.id === id) ?? []);

export function LibraryView() {
  const { watchlist, liked } = useLibrary();
  return (
    <>
      <h2 className="mt-10 mb-4 text-2xl font-bold">Watchlist</h2>
      {watchlist.length ? (
        <ul className="grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-6">
          {pick(watchlist, titles).map((t) => (
            <li key={t.id}>
              <Poster title={t} />
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-lg text-muted">
          Save something to watch later from{' '}
          <Link href="/movies" className={link}>
            movies and series
          </Link>
          .
        </p>
      )}
      <h2 className="mt-12 mb-3 text-2xl font-bold">Liked songs</h2>
      {liked.length ? (
        <TrackList tracks={pick(liked, tracks)} />
      ) : (
        <p className="text-lg text-muted">
          Tap the heart on any song in{' '}
          <Link href="/music" className={link}>
            music
          </Link>{' '}
          to keep it here.
        </p>
      )}
    </>
  );
}
