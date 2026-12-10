'use client';

import { useHistory } from '@/lib/history';
import { useSongsById } from '@/lib/songs';
import { Rail, railItem } from './home/rail';
import { SongCard } from './song-card';

/** Films and episodes that were started and not finished. */
export function ContinueWatching() {
  const items = useHistory((s) => s.items);
  const ids = items
    .filter((item) => item.position > 0)
    .slice(0, 12)
    .map((item) => item.id);
  const { data } = useSongsById(ids);
  const films = ids.flatMap((id) => data?.find((song) => song.id === id) ?? []);
  if (!films.length) return null;
  return (
    <Rail title="Continue watching" href="/history">
      {films.map((film) => (
        <li key={film.id} className={railItem}>
          <SongCard song={film} />
        </li>
      ))}
    </Rail>
  );
}
