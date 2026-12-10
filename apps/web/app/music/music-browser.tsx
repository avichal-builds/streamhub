'use client';

import { MUSIC_GENRES } from '@streamhub/shared';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { TrackCard, TrackList } from '@/components/cards';
import { DesiIndie } from '@/components/desi-indie';
import { MusicProblem, TrackListLoading } from '@/components/music-status';
import { useTrending } from '@/lib/music';

const FEATURED = 6;

export function MusicBrowser() {
  const wanted = useSearchParams().get('genre');
  const genre = MUSIC_GENRES.find((g) => g === wanted);
  const { data: tracks, isError, refetch } = useTrending(genre);
  return (
    <>
      {!genre && (
        <div className="mt-7">
          <DesiIndie />
        </div>
      )}
      <nav aria-label="Genre" className="mt-7 mb-9 flex flex-wrap gap-2">
        {[undefined, ...MUSIC_GENRES].map((g) => (
          <Link
            key={g ?? 'all'}
            href={g ? `/music?genre=${encodeURIComponent(g)}` : '/music'}
            replace
            scroll={false}
            aria-current={g === genre ? 'page' : undefined}
            className="flex h-11 items-center rounded-full bg-raised px-5 font-medium hover:bg-lifted aria-[current]:bg-text aria-[current]:text-ink"
          >
            {g ?? 'Trending'}
          </Link>
        ))}
      </nav>
      {isError ? (
        <MusicProblem retry={refetch} />
      ) : !tracks ? (
        <TrackListLoading />
      ) : (
        <>
          <ul className="mb-9 grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-3 xl:grid-cols-6">
            {tracks.slice(0, FEATURED).map((track) => (
              <li key={track.id}>
                <TrackCard track={track} tracks={tracks} />
              </li>
            ))}
          </ul>
          <TrackList tracks={tracks.slice(FEATURED)} />
        </>
      )}
    </>
  );
}
