'use client';

import { Search, X } from 'lucide-react';
import { useDeferredValue, useRef, useState } from 'react';
import { AlbumCard, Poster, TrackList, VideoCard } from '@/components/cards';
import { Cover } from '@/components/cover';
import { Scene } from '@/components/scene';
import { albums, titles } from '@/lib/sample-data';
import { searchAll } from '@/lib/search';

const grid = 'grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-6';
const heading = 'mt-10 mb-4 text-2xl font-bold';

export function SearchView() {
  const [query, setQuery] = useState('');
  const input = useRef<HTMLInputElement>(null);
  const found = searchAll(useDeferredValue(query));
  const total = Object.values(found).flat().length;

  const pick = (value: string) => {
    setQuery(value);
    input.current?.focus();
  };
  const tile = 'relative h-28 w-full overflow-hidden rounded-lg text-left';
  const tileName =
    'absolute inset-0 flex items-end bg-linear-to-t from-black/75 to-black/5 p-3 text-xl leading-tight font-bold';

  return (
    <div className="gutter pt-8 md:pt-12">
      <h1 className="sr-only">Search</h1>
      <div className="relative max-w-3xl">
        <Search
          className="pointer-events-none absolute top-1/2 left-5 size-6 -translate-y-1/2 text-muted"
          aria-hidden
        />
        <input
          ref={input}
          type="text"
          inputMode="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Songs, movies, creators"
          aria-label="Search songs, movies and creators"
          className="h-16 w-full rounded-full bg-raised pr-14 pl-14 text-xl placeholder:text-muted"
        />
        {query && (
          <button
            type="button"
            onClick={() => pick('')}
            aria-label="Clear search"
            className="absolute top-2.5 right-2.5 grid size-11 place-items-center rounded-full hover:bg-lifted"
          >
            <X className="size-5" aria-hidden />
          </button>
        )}
      </div>
      <p role="status" className="sr-only">
        {query.trim() && `${total} results`}
      </p>

      {!query.trim() && (
        <>
          <h2 className={heading}>Watch by genre</h2>
          <ul className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {titles
              .filter((t, i) => titles.findIndex((other) => other.genre === t.genre) === i)
              .map((t) => (
                <li key={t.id}>
                  <button type="button" className={tile} onClick={() => pick(t.genre)}>
                    <Scene kind={t.scene} palette={t.palette} shape="wide" className="size-full" />
                    <span className={tileName}>{t.genre}</span>
                  </button>
                </li>
              ))}
          </ul>
          <h2 className={heading}>Listen by mood</h2>
          <ul className="grid grid-cols-2 gap-3 md:grid-cols-3">
            {albums.map((a) => (
              <li key={a.id}>
                <button type="button" className={tile} onClick={() => pick(a.mood)}>
                  <Cover album={a} className="absolute top-1/2 w-full -translate-y-1/2" />
                  <span className={tileName}>{a.mood}</span>
                </button>
              </li>
            ))}
          </ul>
        </>
      )}

      {query.trim() && total === 0 && (
        <p className="mt-10 text-xl">
          Nothing matches “{query.trim()}”. Try a genre like thriller, or a mood like rainy.
        </p>
      )}
      {found.titles.length > 0 && (
        <section>
          <h2 className={heading}>Movies and series</h2>
          <ul className={grid}>
            {found.titles.map((t) => (
              <li key={t.id}>
                <Poster title={t} />
              </li>
            ))}
          </ul>
        </section>
      )}
      {found.tracks.length > 0 && (
        <section>
          <h2 className={heading}>Songs</h2>
          <TrackList tracks={found.tracks} />
        </section>
      )}
      {found.albums.length > 0 && (
        <section>
          <h2 className={heading}>Albums</h2>
          <ul className={grid}>
            {found.albums.map((a) => (
              <li key={a.id}>
                <AlbumCard album={a} />
              </li>
            ))}
          </ul>
        </section>
      )}
      {found.videos.length > 0 && (
        <section>
          <h2 className={heading}>Videos</h2>
          <ul className="grid gap-x-4 gap-y-7 sm:grid-cols-2 lg:grid-cols-3">
            {found.videos.map((v) => (
              <li key={v.id}>
                <VideoCard video={v} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
