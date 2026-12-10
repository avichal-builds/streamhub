'use client';

import { EPISODES_PER_PAGE } from '@streamhub/shared';
import { Play } from 'lucide-react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useEffect } from 'react';
import { MusicProblem } from '@/components/music-status';
import { countEpisodes } from '@/components/show-card';
import { SongCard, songGrid, SongGridLoading } from '@/components/song-card';
import { ApiError, useSession } from '@/lib/session';
import { useResume, useShow } from '@/lib/shows';

const chip =
  'flex h-11 shrink-0 items-center rounded-full bg-raised px-5 font-medium tabular-nums hover:bg-lifted aria-[current]:bg-text aria-[current]:text-ink';

const row = 'no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 py-1';
const PAGES_PER_BLOCK = 10;

const numberFrom = (value: string | null) => Math.max(1, Math.floor(Number(value)) || 1);

export function ShowView({ id }: { id: string }) {
  const query = useSearchParams();
  const season = numberFrom(query.get('season'));
  const page = numberFrom(query.get('page'));
  const { data, error, isPlaceholderData, refetch } = useShow(id, season, page);
  const { data: resume } = useResume(
    id,
    useSession((s) => s.user?.id),
  );
  const title = data?.show.title;
  useEffect(() => {
    if (title) document.title = `${title} · StreamHub`;
  }, [title]);
  // On phones the chosen range can sit off screen in its row.
  useEffect(() => {
    for (const chip of document.querySelectorAll('main nav [aria-current="page"]')) {
      chip.scrollIntoView({ block: 'nearest', inline: 'center' });
    }
  }, [season, page, title]);

  if (error instanceof ApiError && /NOT_FOUND|VALIDATION/.test(error.code)) {
    return (
      <>
        <h1 className="text-2xl font-bold">This show isn’t available</h1>
        <Link href="/shows" className="mt-3 inline-block underline underline-offset-4">
          See all shows
        </Link>
      </>
    );
  }
  if (error) return <MusicProblem retry={refetch} />;
  if (!data) return <SongGridLoading />;

  const { show, seasons, episodes } = data;
  const total = seasons[season - 1] ?? 0;
  const pages = Math.ceil(total / EPISODES_PER_PAGE);
  // Long serials get two rows: big ranges, then the pages inside the chosen one.
  const blocks = Math.ceil(pages / PAGES_PER_BLOCK);
  const block = Math.min(blocks - 1, Math.floor((page - 1) / PAGES_PER_BLOCK));
  const range = (from: number, to: number) =>
    `${from * EPISODES_PER_PAGE + 1}–${Math.min(total, to * EPISODES_PER_PAGE)}`;
  const start = resume ?? (season === 1 && page === 1 ? episodes[0] : undefined);
  const link = (to: { season: number; page: number }, current: boolean, label: string) => (
    <Link
      key={label}
      href={`/shows/${id}?season=${to.season}&page=${to.page}`}
      replace
      scroll={false}
      prefetch={false}
      aria-current={current ? 'page' : undefined}
      className={chip}
    >
      {label}
    </Link>
  );
  return (
    <>
      <Link href="/shows" className="text-muted hover:text-text">
        Shows
      </Link>
      <h1 className="display mt-2 text-4xl break-words md:text-5xl">{show.title}</h1>
      <p className="mt-3 text-muted">{countEpisodes(show)}</p>
      {start && (
        <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-2">
          <Link
            href={`/watch?v=${start.id}`}
            prefetch={false}
            className="flex h-11 shrink-0 items-center gap-2 rounded-full bg-play px-6 font-semibold text-ink"
          >
            <Play className="size-5" fill="currentColor" aria-hidden />
            {resume ? 'Continue' : 'Start watching'}
          </Link>
          {resume && <p className="line-clamp-1 max-w-xl text-muted">{resume.title}</p>}
        </div>
      )}
      {seasons.length > 1 && (
        <nav aria-label="Season" className="mt-7 flex flex-wrap gap-2">
          {seasons.map((_, i) =>
            link({ season: i + 1, page: 1 }, i + 1 === season, `Season ${i + 1}`),
          )}
        </nav>
      )}
      {blocks > 1 && (
        <nav aria-label="Episode ranges" className={`${row} mt-4`}>
          {Array.from({ length: blocks }, (_, b) =>
            link(
              { season, page: b * PAGES_PER_BLOCK + 1 },
              b === block,
              range(b * PAGES_PER_BLOCK, (b + 1) * PAGES_PER_BLOCK),
            ),
          )}
        </nav>
      )}
      {pages > 1 && (
        <nav aria-label="Episodes" className={`${row} ${blocks > 1 ? 'mt-2' : 'mt-4'}`}>
          {Array.from(
            { length: Math.min(PAGES_PER_BLOCK, pages - block * PAGES_PER_BLOCK) },
            (_, i) => {
              const p = block * PAGES_PER_BLOCK + i;
              return link({ season, page: p + 1 }, p + 1 === page, range(p, p + 1));
            },
          )}
        </nav>
      )}
      <ul
        aria-busy={isPlaceholderData}
        className={`mt-7 transition-opacity aria-busy:opacity-50 ${songGrid}`}
      >
        {episodes.map((episode) => (
          <li key={episode.id}>
            <SongCard song={episode} />
          </li>
        ))}
      </ul>
    </>
  );
}
