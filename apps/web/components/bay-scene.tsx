'use client';

import { Pause, Play } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { type BayTime, startBay } from '@/lib/bay';

const still = {
  night: 'linear-gradient(#070a1f, #2a1c4d 45%, #a14a5c 57%, #0d1230 59%, #060818)',
  sunset: 'linear-gradient(#34386f, #c4606b 40%, #ffb066 57%, #7c4058 59%, #1c1836)',
};

/** A live, drawn-in-the-browser view of a bay like Mumbai's Marine Drive. Decoration only. */
export function BayScene({ time, className }: { time: BayTime; className: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const bay = useRef<ReturnType<typeof startBay>>(null);
  const [moving, setMoving] = useState<boolean | null>(null);

  useEffect(() => {
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    bay.current = startBay(canvas.current!, time, !calm);
    setMoving(bay.current && !calm);
    return () => bay.current?.stop();
  }, [time]);

  return (
    <div className={`overflow-hidden ${className}`} style={{ background: still[time] }}>
      <canvas ref={canvas} aria-hidden="true" className="block size-full" />
      {/* Keeps the form readable: the picture fades out below it on phones, beside it on desktop. */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[38dvh] min-h-56 bg-linear-to-t from-ink to-transparent to-60% lg:inset-y-0 lg:right-auto lg:h-full lg:w-[52rem] lg:bg-linear-to-r lg:from-ink lg:from-45% lg:to-100%" />
      {moving !== null && (
        <button
          type="button"
          aria-label={moving ? 'Pause background' : 'Play background'}
          onClick={() => {
            bay.current?.move(!moving);
            setMoving(!moving);
          }}
          className="absolute top-3 right-3 grid size-11 place-items-center rounded-full bg-ink/60 hover:bg-ink lg:top-5 lg:right-5"
        >
          {moving ? (
            <Pause className="size-5" aria-hidden />
          ) : (
            <Play className="size-5" aria-hidden />
          )}
        </button>
      )}
    </div>
  );
}
