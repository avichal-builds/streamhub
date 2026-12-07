'use client';

import { useTrending } from '@/lib/music';
import { TrackCard } from './cards';
import { MusicProblem } from './music-status';
import { Shelf } from './shelf';

export function TrackShelf() {
  const { data, isError, refetch } = useTrending();
  const tracks = data?.slice(0, 12);
  return (
    <Shelf title="Trending music" href="/music">
      {isError && (
        <li>
          <MusicProblem retry={refetch} />
        </li>
      )}
      {!isError &&
        (tracks ?? Array.from({ length: 8 }, () => null)).map((track, i) => (
          <li key={track?.id ?? i} className="w-40 shrink-0 snap-start md:w-52">
            {track && tracks ? (
              <TrackCard track={track} tracks={tracks} />
            ) : (
              <div className="mb-13 aspect-square rounded-lg bg-raised" />
            )}
          </li>
        ))}
    </Shelf>
  );
}
