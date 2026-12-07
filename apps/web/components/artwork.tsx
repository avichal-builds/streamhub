'use client';

import type { Track } from '@streamhub/shared';
import { useEffect, useState } from 'react';
import { Pattern } from './pattern';

const PATIENCE_MS = 5000;

/** A track's cover. One of our own patterns shows until it loads, or for good if it never does. */
export function Artwork({ track, className }: { track: Track; className?: string }) {
  const seed = [...track.id].reduce((sum, char) => sum + char.charCodeAt(0), 0);
  return (
    <span className={`relative block aspect-square overflow-hidden ${className ?? ''}`}>
      <Pattern seed={seed} className="size-full" />
      <Photo key={track.id} urls={track.artworkUrls} />
    </span>
  );
}

/** Tries each server in turn, giving up early on one that does not answer. */
function Photo({ urls }: { urls: string[] }) {
  const [attempt, setAttempt] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const isLast = attempt >= urls.length - 1;

  useEffect(() => {
    if (loaded || isLast) return;
    const timer = setTimeout(() => setAttempt(attempt + 1), PATIENCE_MS);
    return () => clearTimeout(timer);
  }, [attempt, loaded, isLast]);

  const src = urls[attempt];
  if (!src) return null;
  return (
    <img
      src={src}
      alt=""
      decoding="async"
      referrerPolicy="no-referrer"
      onLoad={() => setLoaded(true)}
      onError={() => setAttempt(attempt + 1)}
      className={`absolute inset-0 size-full object-cover transition-opacity duration-300 ${loaded ? '' : 'opacity-0'}`}
    />
  );
}
