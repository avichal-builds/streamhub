'use client';

import { ChevronLeft, ChevronRight } from 'lucide-react';
import Link from 'next/link';
import { type ReactNode, useEffect, useRef, useState } from 'react';

/** Horizontally scrolling row. The arrows appear only when there is more to see. */
export function Shelf({
  title,
  href,
  children,
}: {
  title: string;
  href?: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLUListElement>(null);
  const [edge, setEdge] = useState({ left: false, right: false });

  useEffect(() => {
    const list = ref.current;
    if (!list) return;
    const measure = () =>
      setEdge({
        left: list.scrollLeft > 4,
        right: list.scrollLeft + list.clientWidth < list.scrollWidth - 4,
      });
    const observer = new ResizeObserver(measure);
    observer.observe(list);
    list.addEventListener('scroll', measure, { passive: true });
    return () => {
      observer.disconnect();
      list.removeEventListener('scroll', measure);
    };
  }, []);

  const move = (direction: 1 | -1) =>
    ref.current?.scrollBy({ left: direction * ref.current.clientWidth * 0.8, behavior: 'smooth' });
  const arrow =
    'grid size-10 place-items-center rounded-full bg-raised hover:bg-lifted disabled:opacity-35';

  return (
    <section className="mt-12">
      <div className="gutter mb-4 flex min-h-10 items-center justify-between gap-4">
        <h2 className="text-2xl font-bold">
          {href ? (
            <Link href={href} className="decoration-2 underline-offset-4 hover:underline">
              {title}
            </Link>
          ) : (
            title
          )}
        </h2>
        {(edge.left || edge.right) && (
          <div className="hidden gap-2 md:flex">
            <button
              type="button"
              className={arrow}
              disabled={!edge.left}
              onClick={() => move(-1)}
              aria-label={`Scroll ${title} back`}
            >
              <ChevronLeft className="size-5" aria-hidden />
            </button>
            <button
              type="button"
              className={arrow}
              disabled={!edge.right}
              onClick={() => move(1)}
              aria-label={`Scroll ${title} forward`}
            >
              <ChevronRight className="size-5" aria-hidden />
            </button>
          </div>
        )}
      </div>
      <ul
        ref={ref}
        className="no-scrollbar gutter flex snap-x scroll-px-4 gap-4 overflow-x-auto py-1 md:scroll-px-12"
      >
        {children}
      </ul>
    </section>
  );
}
