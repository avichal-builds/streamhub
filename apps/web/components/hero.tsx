'use client';

import Link from 'next/link';
import { useState } from 'react';
import type { Title } from '@/lib/types';
import { WatchlistButton } from './cards';
import { Scene } from './scene';

/** Featured titles. The viewer switches between them; nothing rotates on its own. */
export function Hero({ titles }: { titles: Title[] }) {
  const [picked, setPicked] = useState(0);
  const title = titles[picked]!;
  return (
    <section
      aria-label="Featured"
      className="relative flex flex-col justify-end overflow-hidden md:min-h-[min(78dvh,46rem)]"
    >
      <Scene
        kind={title.scene}
        palette={title.palette}
        shape="poster"
        className="h-[46dvh] w-full md:hidden"
      />
      <Scene
        kind={title.scene}
        palette={title.palette}
        shape="wide"
        focus={0.66}
        className="absolute inset-0 hidden size-full md:block"
      />
      <div className="absolute inset-x-0 top-0 h-[46dvh] bg-linear-to-t from-ink to-transparent to-30% md:h-full" />
      <div className="absolute inset-0 hidden bg-linear-to-r from-ink/90 via-ink/45 via-40% to-transparent to-65% md:block" />
      <div className="gutter relative flex flex-wrap items-end justify-between gap-8 pt-2 pb-2 md:pb-12">
        <div className="max-w-xl" aria-live="polite">
          <h1 className="lettering text-[clamp(4rem,9.5vw,8.5rem)]">{title.name}</h1>
          <p className="mt-4 max-w-md text-xl leading-snug text-pretty">{title.line}</p>
          <p className="mt-2 text-text/75">
            {title.genre} {title.kind.toLowerCase()}, {title.length}, {title.rating}
          </p>
          <div className="mt-6 flex gap-3">
            <Link
              href={`/title/${title.id}`}
              className="flex h-12 items-center rounded-full bg-text px-6 font-semibold text-ink hover:bg-white"
            >
              View {title.kind.toLowerCase()}
            </Link>
            <WatchlistButton titleId={title.id} />
          </div>
        </div>
        <div className="flex gap-3">
          {titles.map((option, i) => (
            <button
              key={option.id}
              type="button"
              onClick={() => setPicked(i)}
              aria-label={`Feature ${option.name}`}
              aria-pressed={i === picked}
              className="h-14 w-24 overflow-hidden rounded-md opacity-70 ring-2 ring-transparent transition hover:opacity-100 aria-pressed:opacity-100 aria-pressed:ring-text"
            >
              <Scene
                kind={option.scene}
                palette={option.palette}
                shape="wide"
                className="size-full"
              />
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
