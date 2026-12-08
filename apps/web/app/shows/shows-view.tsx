'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { MusicProblem } from '@/components/music-status';
import { ShowCard } from '@/components/show-card';
import { songGrid, SongGridLoading } from '@/components/song-card';
import { useShows } from '@/lib/shows';

const chip =
  'flex h-11 shrink-0 items-center rounded-full bg-raised px-5 font-medium hover:bg-lifted aria-[current]:bg-text aria-[current]:text-ink';

/** Every show by genre, or one genre when `?show=` names it. */
export function ShowsView() {
  const { data: sections, isError, refetch } = useShows();
  const wanted = useSearchParams().get('show');
  const picked = sections?.find((section) => section.key === wanted);
  const shown = picked ? [picked] : sections;
  const genres = [{ key: '', title: 'All' }, ...(sections ?? [])];
  return (
    <>
      <nav
        aria-label="Genre"
        className="no-scrollbar -mx-4 mb-5 flex gap-2 overflow-x-auto px-4 py-1"
      >
        {genres.map(({ key, title }) => (
          <Link
            key={key}
            href={key ? `/shows?show=${key}` : '/shows'}
            replace
            scroll={false}
            aria-current={(picked?.key ?? '') === key ? 'page' : undefined}
            className={chip}
          >
            {title}
          </Link>
        ))}
      </nav>
      {isError ? (
        <MusicProblem retry={refetch} />
      ) : !shown ? (
        <SongGridLoading />
      ) : shown.length === 0 ? (
        <p className="text-lg">Shows are being added. Check back in a few minutes.</p>
      ) : (
        shown.map(({ key, title, shows }) => (
          <section key={key} className="mb-12">
            <h2 className="mb-4 text-2xl font-bold">{title}</h2>
            <ul className={songGrid}>
              {shows.map((show) => (
                <li key={show.key}>
                  <ShowCard show={show} />
                </li>
              ))}
            </ul>
          </section>
        ))
      )}
    </>
  );
}
