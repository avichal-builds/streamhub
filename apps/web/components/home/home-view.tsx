'use client';

import type { Show, Song, SongSection } from '@streamhub/shared';
import { ArrowRight, Search } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { useShows } from '@/lib/shows';
import { splitTitle, useSections } from '@/lib/songs';
import { ContinueWatching } from '../continue-watching';
import { DesiIndie } from '../desi-indie';
import { InstallBanner } from '../install-app';
import { MusicProblem } from '../music-status';
import { countEpisodes, ShowCard } from '../show-card';
import { SongCard } from '../song-card';
import { Moods } from './moods';
import { Rail, RailLoading, railItem } from './rail';
import { type Spot, Spotlight, SpotlightLoading } from './spotlight';
import { TopTen } from './top-ten';

const SONG_ROWS = ['new', 'romantic', 'nineties', 'party'];
const MOODS = ['romantic', 'party', 'nineties', 'punjabi', 'sad', 'classics', 'bhakti', 'new'];
const MOVIE_ROWS = ['popular', 'action', 'comedy', 'south', 'romance'];
const SHOW_ROWS = ['web', 'comedy', 'crime', 'myth', 'drama'];
const PER_ROW = 16;

const pick = <T extends { key: string }>(list: T[] | undefined, keys: string[]) =>
  keys.flatMap((key) => list?.find((item) => item.key === key) ?? []);

const songSpot = (song: Song, kind: 'Song' | 'Movie'): Spot => {
  const [title, detail] = splitTitle(song.title);
  return {
    key: song.id,
    kind,
    title,
    detail: detail || song.channel,
    image: song.thumbnailLarge ?? song.thumbnail,
    href: `/watch?v=${song.id}`,
    action: kind === 'Song' ? 'Play now' : 'Watch now',
  };
};
const showSpot = (show: Show): Spot => ({
  key: show.key,
  kind: 'Series',
  title: show.title,
  detail: countEpisodes(show),
  image: show.thumbnailLarge ?? show.thumbnail,
  href: `/shows/${show.key}`,
  action: 'Start watching',
});

/** Two songs, two films and two shows, taking turns. */
function spotsFrom(songs?: SongSection[], movies?: SongSection[], shows?: Show[][]): Spot[] {
  const trending = songs?.find((s) => s.key === 'trending')?.songs ?? [];
  const films = movies?.find((s) => s.key === 'popular')?.songs ?? [];
  const series = shows?.map((list) => list[0]).filter((show) => show !== undefined) ?? [];
  const spots = [
    trending[0] && songSpot(trending[0], 'Song'),
    films[0] && songSpot(films[0], 'Movie'),
    series[1] && showSpot(series[1]),
    trending[1] && songSpot(trending[1], 'Song'),
    films[1] && songSpot(films[1], 'Movie'),
    series[0] && showSpot(series[0]),
  ];
  return spots.filter((spot) => spot !== undefined);
}

function Block({
  id,
  title,
  link,
  children,
}: {
  id: string;
  title: string;
  link: { href: string; label: string };
  children: ReactNode;
}) {
  return (
    <div id={id} className="scroll-mt-20 pt-8">
      <div className="mb-6 flex items-end justify-between gap-4 border-b border-line pb-3">
        <h2 className="display text-3xl md:text-5xl">{title}</h2>
        <Link
          href={link.href}
          className="group flex shrink-0 items-center gap-1.5 font-semibold text-muted hover:text-text"
        >
          {link.label}
          <ArrowRight
            className="size-4 transition-transform group-hover:translate-x-1"
            aria-hidden
          />
        </Link>
      </div>
      {children}
    </div>
  );
}

const jump = 'flex h-10 shrink-0 items-center rounded-full px-4 font-medium hover:bg-raised';

/** The home page: a spotlight, then songs, films and shows, each in rows of their own. */
export function HomeView() {
  const songs = useSections('home');
  const movies = useSections('movies');
  const shows = useShows();
  const spots = spotsFrom(
    songs.data,
    movies.data,
    shows.data?.map((section) => section.shows),
  );
  const ready = songs.data && movies.data && shows.data;
  if (songs.isError) return <MusicProblem retry={songs.refetch} />;
  return (
    <>
      <InstallBanner />
      {ready ? <Spotlight spots={spots} /> : <SpotlightLoading />}

      <nav
        aria-label="Jump to"
        className="bleed sticky top-0 z-20 mb-4 flex items-center gap-1 bg-ink/85 py-2 backdrop-blur-md"
      >
        <a href="#songs" className={jump}>
          Songs
        </a>
        <a href="#movies" className={jump}>
          Movies
        </a>
        <a href="#shows" className={jump}>
          Shows
        </a>
        <a href="#indie" className={jump}>
          Indie
        </a>
        <Link href="/search" aria-label="Search" className={`${jump} ml-auto md:hidden`}>
          <Search className="size-5" aria-hidden />
        </Link>
      </nav>

      <ContinueWatching />

      {songs.data ? (
        <TopTen songs={songs.data.find((s) => s.key === 'trending')?.songs ?? []} />
      ) : (
        <RailLoading />
      )}

      <Block id="songs" title="Songs" link={{ href: '/?show=trending', label: 'All trending' }}>
        {!songs.data && <RailLoading />}
        {pick(songs.data, SONG_ROWS.slice(0, 2)).map((section) => (
          <SongRail key={section.key} section={section} href={`/?show=${section.key}`} />
        ))}
        <Moods sections={pick(songs.data, MOODS)} />
        {pick(songs.data, SONG_ROWS.slice(2)).map((section) => (
          <SongRail key={section.key} section={section} href={`/?show=${section.key}`} />
        ))}
      </Block>

      <div id="indie" className="scroll-mt-20 pt-4">
        <DesiIndie more />
      </div>

      <Block id="movies" title="Movies" link={{ href: '/movies', label: 'All movies' }}>
        {!movies.data && <RailLoading />}
        {pick(movies.data, MOVIE_ROWS).map((section) => (
          <SongRail key={section.key} section={section} href={`/movies?show=${section.key}`} />
        ))}
      </Block>

      <Block id="shows" title="Web series and TV" link={{ href: '/shows', label: 'All shows' }}>
        {!shows.data && <RailLoading />}
        {pick(shows.data, SHOW_ROWS).map(({ key, title, shows: list }) => (
          <Rail key={key} title={title} href={`/shows?show=${key}`}>
            {list.slice(0, PER_ROW).map((show) => (
              <li key={show.key} className={railItem}>
                <ShowCard show={show} />
              </li>
            ))}
          </Rail>
        ))}
      </Block>
    </>
  );
}

function SongRail({ section, href }: { section: SongSection; href: string }) {
  return (
    <Rail title={section.title} href={href}>
      {section.songs.slice(0, PER_ROW).map((song) => (
        <li key={song.id} className={railItem}>
          <SongCard song={song} />
        </li>
      ))}
    </Rail>
  );
}
