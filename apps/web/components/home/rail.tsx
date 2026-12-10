'use client';

import { ChevronLeft, ChevronRight } from 'lucide-react';
import Link from 'next/link';
import { type ReactNode, useEffect, useRef, useState } from 'react';
import { Reveal } from './reveal';

export const railItem = 'w-[72vw] shrink-0 snap-start sm:w-72 xl:w-80';

/** A titled row of cards that scrolls sideways, with arrows on wide screens. */
export function Rail({
  title,
  href,
  children,
}: {
  title: string;
  /** "See all" goes here */
  href?: string;
  children: ReactNode;
}) {
  const list = useRef<HTMLUListElement>(null);
  const [ends, setEnds] = useState({ start: true, end: false });
  useEffect(() => {
    const node = list.current;
    if (!node) return;
    const update = () =>
      setEnds({
        start: node.scrollLeft < 8,
        end: node.scrollLeft + node.clientWidth > node.scrollWidth - 8,
      });
    update();
    node.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    return () => {
      node.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, []);
  const move = (direction: 1 | -1) => {
    const node = list.current;
    node?.scrollBy({ left: direction * node.clientWidth * 0.85, behavior: 'smooth' });
  };
  const arrow =
    'absolute top-[calc(50%-1.75rem)] z-10 hidden size-11 -translate-y-1/2 items-center justify-center rounded-full bg-text text-ink shadow-xl shadow-black/60 transition-opacity group-hover/rail:opacity-100 focus-visible:opacity-100 disabled:pointer-events-none disabled:opacity-0! md:flex md:opacity-0';
  return (
    <Reveal aria-label={title} className="mb-10">
      <div className="mb-3 flex items-baseline justify-between gap-4">
        <h3 className="text-xl font-bold md:text-2xl">{title}</h3>
        {href && (
          <Link
            href={href}
            aria-label={`See all: ${title}`}
            className="shrink-0 text-muted underline-offset-4 hover:text-text hover:underline"
          >
            See all
          </Link>
        )}
      </div>
      <div className="group/rail relative">
        <button
          type="button"
          onClick={() => move(-1)}
          disabled={ends.start}
          aria-label={`Scroll back: ${title}`}
          className={`${arrow} -left-3`}
        >
          <ChevronLeft className="size-6" aria-hidden />
        </button>
        <ul ref={list} className="no-scrollbar bleed flex snap-x gap-4 overflow-x-auto py-1">
          {children}
        </ul>
        <button
          type="button"
          onClick={() => move(1)}
          disabled={ends.end}
          aria-label={`Scroll on: ${title}`}
          className={`${arrow} -right-3`}
        >
          <ChevronRight className="size-6" aria-hidden />
        </button>
      </div>
    </Reveal>
  );
}

export function RailLoading() {
  return (
    <div aria-busy="true" aria-label="Loading" className="mb-10">
      <div className="mb-3 h-7 w-48 rounded bg-raised" />
      <div className="flex gap-4 overflow-hidden">
        {Array.from({ length: 5 }, (_, i) => (
          <div key={i} className={railItem}>
            <div className="aspect-video rounded-lg bg-raised" />
            <div className="mt-3 h-4 w-4/5 rounded bg-raised" />
          </div>
        ))}
      </div>
    </div>
  );
}
