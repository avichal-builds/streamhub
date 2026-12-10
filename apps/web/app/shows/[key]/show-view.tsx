'use client';

import { EPISODES_PER_PAGE } from '@streamhub/shared';
import { ChevronDown, ChevronLeft, ChevronRight, Play } from 'lucide-react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { type ReactNode, useEffect } from 'react';
import { MusicProblem } from '@/components/music-status';
import { countEpisodes } from '@/components/show-card';
import { SongCard, songGrid, SongGridLoading } from '@/components/song-card';
import { ApiError, useSession } from '@/lib/session';
import { useResume, useShow } from '@/lib/shows';

const chip =
  'flex h-11 shrink-0 items-center rounded-full bg-raised px-5 font-medium tabular-nums hover:bg-lifted aria-[current]:bg-text aria-[current]:text-ink';

const row = 'no-scrollbar -mx-4 mt-4 flex gap-2 overflow-x-auto px-4 py-1';
/** Up to this many pages show as buttons; more get a list to choose from. */
const MAX_CHIPS = 6;

const numberFrom = (value: string | null) => Math.max(1, Math.floor(Number(value)) || 1);

function PageArrow({
  to,
  label,
  children,
}: {
  to: string | null;
  label: string;
  children: ReactNode;
}) {
  const look = 'flex size-11 shrink-0 items-center justify-center rounded-full bg-raised';
  if (!to) {
    return (
      <span className={`${look} text-muted opacity-40`} aria-hidden>
        {children}
      </span>
    );
  }
  return (
    <Link
      href={to}
      replace
      scroll={false}
      prefetch={false}
      aria-label={label}
      className={`${look} hover:bg-lifted`}
    >
      {children}
    </Link>
  );
}

export function ShowView({ id }: { id: string }) {
  const query = useSearchParams();
  const router = useRouter();
  const season = numberFrom(query.get('season'));
  const page = numberFrom(query.get('page'));
  const { data, error, isPlaceholderData, refetch } = useShow(id, season, page);
  const { data: resume } = useResume(
    id,
    useSession((s) => s.user?.id),
  );
  const title = data?.show.title;
  useEffect(() => {
    if (title) document.title = `${title} · AviXstream`;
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
  const label = (i: number) => {
    // Places in the list, until the API sends episode numbers (or for an older API).
    const [first, last] = data.pages?.[i] ?? [
      i * EPISODES_PER_PAGE + 1,
      Math.min(total, (i + 1) * EPISODES_PER_PAGE),
    ];
    return first === last ? `Episode ${first}` : `Episodes ${first}–${last}`;
  };
  const href = (p: number) => `/shows/${id}?season=${season}&page=${p}`;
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
      {pages > 1 && pages <= MAX_CHIPS && (
        <nav aria-label="Episodes" className={row}>
          {Array.from({ length: pages }, (_, i) =>
            link({ season, page: i + 1 }, i + 1 === page, label(i)),
          )}
        </nav>
      )}
      {pages > MAX_CHIPS && (
        <nav aria-label="Episodes" className="mt-4 flex items-center gap-2">
          <PageArrow to={page > 1 ? href(page - 1) : null} label="Earlier episodes">
            <ChevronLeft className="size-5" aria-hidden />
          </PageArrow>
          <label className="relative min-w-0">
            <span className="sr-only">Choose episodes</span>
            <select
              value={page}
              onChange={(event) =>
                router.replace(href(Number(event.target.value)), { scroll: false })
              }
              className="h-11 w-full max-w-80 appearance-none truncate rounded-full bg-raised pr-11 pl-5 font-medium tabular-nums hover:bg-lifted"
            >
              {Array.from({ length: pages }, (_, i) => (
                <option key={i} value={i + 1}>
                  {label(i)}
                </option>
              ))}
            </select>
            <ChevronDown
              className="pointer-events-none absolute top-1/2 right-4 size-5 -translate-y-1/2 text-muted"
              aria-hidden
            />
          </label>
          <PageArrow to={page < pages ? href(page + 1) : null} label="Later episodes">
            <ChevronRight className="size-5" aria-hidden />
          </PageArrow>
          <span className="ml-1 hidden text-muted tabular-nums sm:inline">
            Page {page} of {pages}
          </span>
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
