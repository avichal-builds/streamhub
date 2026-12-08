'use client';

import { useHistory } from '@/lib/history';
import { useSongsById } from '@/lib/songs';
import { SongCard, songGrid } from './song-card';

/** Films and episodes that were started and not finished. */
export function ContinueWatching() {
  const items = useHistory((s) => s.items);
  const ids = items
    .filter((item) => item.position > 0)
    .slice(0, 4)
    .map((item) => item.id);
  const { data } = useSongsById(ids);
  const films = ids.flatMap((id) => data?.find((song) => song.id === id) ?? []);
  if (!films.length) return null;
  return (
    <section className="mb-12">
      <h2 className="mb-4 text-2xl font-bold">Continue watching</h2>
      <ul className={songGrid}>
        {films.map((film) => (
          <li key={film.id}>
            <SongCard song={film} />
          </li>
        ))}
      </ul>
    </section>
  );
}
