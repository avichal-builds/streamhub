'use client';

import type { Song } from '@streamhub/shared';
import { useSearchParams } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { TrackList } from '@/components/cards';
import { MusicProblem, TrackListLoading } from '@/components/music-status';
import { SearchBox } from '@/components/search-box';
import { ShowCard } from '@/components/show-card';
import { SongCard, songGrid, SongGridLoading } from '@/components/song-card';
import { YoutubeNote } from '@/components/youtube-note';
import { useTrackSearch } from '@/lib/music';
import { useSongSearch } from '@/lib/songs';
import { YoutubeSearch } from './youtube-search';

/** With fewer songs than this in our catalogue, YouTube is searched too. */
const AUTO_BELOW = 10;
const heading = 'mt-9 mb-4 text-2xl font-bold';
const chip =
  'h-11 rounded-full bg-raised px-5 font-medium hover:bg-lifted aria-pressed:bg-text aria-pressed:text-ink';
const FILTERS = ['All', 'Shows', 'Movies', 'Songs', 'Podcasts', 'Videos', 'Indie'] as const;
type Filter = (typeof FILTERS)[number];

const IDEAS = {
  Singers: [
    'Arijit Singh',
    'Kishore Kumar',
    'Lata Mangeshkar',
    'Kumar Sanu',
    'Alka Yagnik',
    'Shreya Ghoshal',
    'Sonu Nigam',
    'Badshah',
  ],
  Actors: [
    'Amitabh Bachchan',
    'Akshay Kumar',
    'Ajay Devgn',
    'Govinda',
    'Sunny Deol',
    'Allu Arjun',
    'Madhuri Dixit',
    'Mithun Chakraborty',
  ],
};

export function SearchView() {
  const [query, setQuery] = useState(useSearchParams().get('q') ?? '');
  const [filter, setFilter] = useState<Filter>('All');
  const input = useRef<HTMLInputElement>(null);
  const text = query.trim();

  // Results come from the network, so wait until typing pauses.
  const [settled, setSettled] = useState(text);
  useEffect(() => {
    const timer = setTimeout(() => {
      setSettled(text);
      // Keeps the search when coming back from a video.
      const url = text ? `/search?q=${encodeURIComponent(text)}` : '/search';
      if (window.location.pathname === '/search') window.history.replaceState(null, '', url);
    }, 300);
    return () => clearTimeout(timer);
  }, [text]);

  const videos = useSongSearch(settled);
  const indie = useTrackSearch(settled);
  const typing = settled !== text;
  const active = text.length >= 2;
  const movies = videos.data?.movies ?? [];
  const series = videos.data?.shows ?? [];
  const songs = videos.data?.songs ?? [];
  // An older API (right after a deploy) does not send podcasts yet.
  const podcasts = videos.data?.podcasts ?? [];
  const popular = videos.data?.videos ?? [];
  const tracks = indie.data ?? [];
  const loading = typing || videos.isFetching;
  const done = active && !loading && !videos.isError && !indie.isFetching;
  const counts = {
    All: 1,
    Shows: series.length,
    Movies: movies.length,
    Songs: songs.length,
    Podcasts: podcasts.length,
    Videos: popular.length,
    Indie: tracks.length,
  };
  const moviesFirst =
    /movie|film|मूवी|फिल्म/i.test(text) ||
    !!movies[0]?.title.toLowerCase().includes(text.toLowerCase());
  const shows = (part: Filter) => filter === 'All' || filter === part;

  const pick = (value: string) => {
    setQuery(value);
    setFilter('All');
    input.current?.focus();
  };

  const results = (
    name: 'Movies' | 'Songs' | 'Podcasts' | 'Videos',
    items: Song[],
    preview: number,
  ) =>
    shows(name) &&
    items.length > 0 && (
      <section>
        <div className="mt-9 mb-4 flex items-baseline justify-between gap-4">
          <h2 className="text-2xl font-bold">{name}</h2>
          {filter === 'All' && items.length > preview && (
            <button
              type="button"
              onClick={() => setFilter(name)}
              aria-label={`See all ${name.toLowerCase()}`}
              className="text-muted underline-offset-4 hover:text-text hover:underline"
            >
              See all
            </button>
          )}
        </div>
        <ul className={songGrid}>
          {(filter === 'All' ? items.slice(0, preview) : items).map((item) => (
            <li key={item.id}>
              <SongCard song={item} />
            </li>
          ))}
        </ul>
      </section>
    );

  return (
    <div className="gutter pt-5 md:pt-7">
      <h1 className="sr-only">Search</h1>
      <SearchBox ref={input} value={query} onChange={setQuery} onSearch={pick} />
      <p role="status" className="sr-only">
        {done &&
          `${series.length} shows, ${movies.length} movies, ${songs.length} songs, ${tracks.length} indie tracks`}
      </p>

      {!text &&
        Object.entries(IDEAS).map(([title, names]) => (
          <section key={title}>
            <h2 className={heading}>{title}</h2>
            <div className="flex flex-wrap gap-2">
              {names.map((name) => (
                <button key={name} type="button" className={chip} onClick={() => pick(name)}>
                  {name}
                </button>
              ))}
            </div>
          </section>
        ))}

      {active && (
        <>
          <div role="group" aria-label="Show" className="mt-5 flex flex-wrap gap-2">
            {FILTERS.filter((f) => counts[f] > 0 || f === filter).map((f) => (
              <button
                key={f}
                type="button"
                aria-pressed={f === filter}
                onClick={() => setFilter(f)}
                className={chip}
              >
                {f}
              </button>
            ))}
          </div>
          {loading ? (
            <div className="mt-9">
              <SongGridLoading />
            </div>
          ) : videos.isError ? (
            <div className="mt-9">
              <MusicProblem retry={videos.refetch} />
            </div>
          ) : (
            <>
              {done &&
                series.length +
                  movies.length +
                  songs.length +
                  podcasts.length +
                  popular.length +
                  tracks.length ===
                  0 && (
                  <p className="mt-9 text-xl">
                    Nothing matches “{text}”. Try another spelling, or an actor or singer.
                  </p>
                )}
              {shows('Shows') && series.length > 0 && (
                <section>
                  <h2 className={heading}>Shows</h2>
                  <ul className={songGrid}>
                    {(filter === 'All' ? series.slice(0, 4) : series).map((show) => (
                      <li key={show.key}>
                        <ShowCard show={show} />
                      </li>
                    ))}
                  </ul>
                </section>
              )}
              {moviesFirst && results('Movies', movies, 4)}
              {results('Songs', songs, 12)}
              {!moviesFirst && results('Movies', movies, 4)}
              {results('Podcasts', podcasts, 4)}
              {results('Videos', popular, 4)}
              {shows('Songs') && (
                <YoutubeSearch
                  key={settled}
                  text={settled}
                  auto={done && songs.length < AUTO_BELOW}
                />
              )}
              {shows('Indie') && (indie.isFetching || tracks.length > 0) && (
                <section>
                  <h2 className={heading}>Indie music on Audius</h2>
                  {indie.isFetching ? (
                    <TrackListLoading />
                  ) : (
                    <TrackList tracks={filter === 'All' ? tracks.slice(0, 5) : tracks} />
                  )}
                </section>
              )}
            </>
          )}
          <YoutubeNote />
        </>
      )}
    </div>
  );
}
