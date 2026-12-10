'use client';

import { Play } from 'lucide-react';
import Link from 'next/link';
import { type CSSProperties, useEffect, useState } from 'react';

export interface Spot {
  key: string;
  kind: 'Song' | 'Movie' | 'Series';
  title: string;
  detail: string;
  image: string;
  href: string;
  action: string;
}

const SLIDE_MS = 7000;

/** The big picture at the top of the home page. Moves on by itself unless the visitor is busy with it. */
export function Spotlight({ spots }: { spots: Spot[] }) {
  const [at, setAt] = useState(0);
  const [held, setHeld] = useState(false);
  const [still, setStill] = useState(false);
  useEffect(() => setStill(matchMedia('(prefers-reduced-motion: reduce)').matches), []);
  const paused = held || still;
  useEffect(() => {
    if (paused || spots.length < 2) return;
    const timer = setTimeout(() => setAt((i) => (i + 1) % spots.length), SLIDE_MS);
    return () => clearTimeout(timer);
  }, [at, paused, spots.length]);
  const spot = spots[at];
  if (!spot) return null;
  return (
    <section
      aria-roledescription="carousel"
      aria-label="Spotlight"
      onMouseEnter={() => setHeld(true)}
      onMouseLeave={() => setHeld(false)}
      onFocus={() => setHeld(true)}
      onBlur={() => setHeld(false)}
      className="relative mb-6 h-[min(70vh,620px)] min-h-[440px] overflow-hidden rounded-2xl bg-raised md:rounded-3xl"
      style={{ '--slide': `${SLIDE_MS}ms` } as CSSProperties}
    >
      {spots.map((item, i) => (
        <img
          key={item.key}
          src={item.image}
          alt=""
          decoding="async"
          fetchPriority={i === 0 ? 'high' : 'low'}
          loading={i === 0 ? 'eager' : 'lazy'}
          className={`absolute inset-0 size-full object-cover transition-opacity duration-1000 ${i === at ? 'drift opacity-100' : 'opacity-0'}`}
        />
      ))}
      <div className="absolute inset-0 bg-gradient-to-r from-ink via-ink/70 to-transparent md:via-ink/50" />
      <div className="absolute inset-0 bg-gradient-to-t from-ink via-transparent to-ink/30" />

      <div
        key={spot.key}
        aria-live={paused ? 'polite' : 'off'}
        className="enter absolute inset-x-0 bottom-0 max-w-3xl p-6 pb-16 md:p-12 md:pb-20"
      >
        <p className="text-sm font-semibold tracking-[0.2em] text-muted uppercase">{spot.kind}</p>
        <h2 className="display mt-3 line-clamp-3 text-4xl md:text-6xl">{spot.title}</h2>
        {spot.detail && (
          <p className="mt-3 line-clamp-2 max-w-xl text-lg text-muted">{spot.detail}</p>
        )}
        <div>
          <Link
            href={spot.href}
            prefetch={false}
            className="mt-6 inline-flex h-12 items-center gap-2 rounded-full bg-play px-7 text-lg font-semibold text-ink transition-transform hover:scale-105"
          >
            <Play className="size-5" fill="currentColor" aria-hidden />
            {spot.action}
          </Link>
        </div>
      </div>

      <div className="absolute right-6 bottom-6 flex gap-2 md:right-12 md:bottom-9">
        {spots.map((item, i) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setAt(i)}
            aria-label={`Show ${i + 1} of ${spots.length}: ${item.title}`}
            aria-current={i === at ? 'true' : undefined}
            className="h-6 w-8 py-2.5 md:w-12"
          >
            <span className="block h-1 overflow-hidden rounded-full bg-text/25">
              {i === at && (
                <span
                  data-paused={paused ? '' : undefined}
                  className="fill block h-full origin-left rounded-full bg-text"
                />
              )}
              {i < at && <span className="block h-full rounded-full bg-text/60" />}
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}

export function SpotlightLoading() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading"
      className="mb-6 h-[min(70vh,620px)] min-h-[440px] rounded-2xl bg-raised md:rounded-3xl"
    />
  );
}
