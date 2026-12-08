'use client';

import { Search } from 'lucide-react';
import Form from 'next/form';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useSections } from '@/lib/songs';
import { MusicProblem } from './music-status';
import { SongCard, songGrid, SongGridLoading } from './song-card';

const PER_SECTION = 8;
const chip =
  'flex h-11 shrink-0 items-center rounded-full bg-raised px-5 font-medium hover:bg-lifted aria-[current]:bg-text aria-[current]:text-ink';

/** All sections of a page, or a single one when `?show=` names it. */
export function VideoBrowser({ page }: { page: 'home' | 'movies' }) {
  const path = page === 'home' ? '/' : '/movies';
  const { data: sections, isError, refetch } = useSections(page);
  const wanted = useSearchParams().get('show');
  const picked = sections?.find((section) => section.key === wanted);
  const shown = picked ? [picked] : sections;
  return (
    <>
      <Form action="/search" role="search" className="relative mx-auto max-w-2xl">
        <Search
          className="pointer-events-none absolute top-1/2 left-5 size-5 -translate-y-1/2 text-muted"
          aria-hidden
        />
        <input
          name="q"
          type="text"
          inputMode="search"
          required
          placeholder="Search songs, movies, singers or actors"
          aria-label="Search songs, movies, singers or actors"
          className="h-13 w-full rounded-full bg-raised pr-5 pl-13 text-lg placeholder:text-muted"
        />
      </Form>

      <nav
        aria-label="Category"
        className="no-scrollbar -mx-4 my-5 flex gap-2 overflow-x-auto px-4 py-1"
      >
        <Link
          href={path}
          replace
          scroll={false}
          aria-current={picked ? undefined : 'page'}
          className={chip}
        >
          All
        </Link>
        {sections?.map(({ key, title }) => (
          <Link
            key={key}
            href={`${path}?show=${key}`}
            replace
            scroll={false}
            aria-current={picked?.key === key ? 'page' : undefined}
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
        <p className="text-lg">Videos are being added. Check back in a few minutes.</p>
      ) : (
        shown.map(({ key, title, songs }) => (
          <section key={key} className="mb-12">
            <div className="mb-4 flex items-baseline justify-between gap-4">
              <h2 className="text-2xl font-bold">{title}</h2>
              {!picked && songs.length > PER_SECTION && (
                <Link
                  href={`${path}?show=${key}`}
                  aria-label={`See all: ${title}`}
                  className="text-muted underline-offset-4 hover:text-text hover:underline"
                >
                  See all
                </Link>
              )}
            </div>
            <ul className={songGrid}>
              {(picked ? songs : songs.slice(0, PER_SECTION)).map((song) => (
                <li key={song.id}>
                  <SongCard song={song} />
                </li>
              ))}
            </ul>
          </section>
        ))
      )}
    </>
  );
}
