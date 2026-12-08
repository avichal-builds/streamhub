'use client';

import type { Song } from '@streamhub/shared';
import Link from 'next/link';
import { TrackList } from '@/components/cards';
import { SongCard, songGrid } from '@/components/song-card';
import { YoutubeNote } from '@/components/youtube-note';
import { useLibrary } from '@/lib/library';
import { useSongsById } from '@/lib/songs';

const heading = 'mt-10 mb-4 text-2xl font-bold';

export function LibraryView() {
  const { liked, songs: ids } = useLibrary();
  const { data, isError } = useSongsById(ids);
  const saved = data?.filter((item) => ids.includes(item.id)) ?? [];
  const list = (title: string, items: Song[]) =>
    ids.length > 0 &&
    items.length > 0 && (
      <section>
        <h2 className={heading}>{title}</h2>
        <ul className={songGrid}>
          {items.map((item) => (
            <li key={item.id}>
              <SongCard song={item} />
            </li>
          ))}
        </ul>
      </section>
    );
  return (
    <>
      {isError && (
        <p role="alert" className="mt-10 text-lg">
          Your liked videos can’t be loaded right now.
        </p>
      )}
      {ids.length + liked.length === 0 && (
        <p className="mt-10 text-lg text-muted">
          Open a song or movie from{' '}
          <Link href="/" className="font-semibold text-text underline underline-offset-4">
            home
          </Link>{' '}
          and tap Like to keep it here.
        </p>
      )}
      {list(
        'Songs',
        saved.filter((item) => item.kind === 'song'),
      )}
      {list(
        'Movies',
        saved.filter((item) => item.kind === 'movie'),
      )}
      {liked.length > 0 && (
        <section>
          <h2 className={heading}>Indie music</h2>
          <TrackList tracks={liked} />
        </section>
      )}
      {ids.length > 0 && <YoutubeNote />}
    </>
  );
}
