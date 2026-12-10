'use client';

import { type ComponentProps, useEffect, useRef } from 'react';

/** A section that rises into view the first time it is scrolled to. */
export function Reveal({ className = '', ...props }: ComponentProps<'section'>) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const watcher = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        node.dataset.shown = '';
        watcher.disconnect();
      },
      { rootMargin: '0px 0px -8% 0px' },
    );
    watcher.observe(node);
    return () => watcher.disconnect();
  }, []);
  return <section ref={ref} className={`reveal ${className}`} {...props} />;
}
