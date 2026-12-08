import type { Metadata } from 'next';
import { Suspense } from 'react';
import { MusicBrowser } from './music-browser';

export const metadata: Metadata = { title: 'Indie music' };

export default function MusicPage() {
  return (
    <div className="gutter pt-8 md:pt-12">
      <h1 className="display text-5xl md:text-6xl">Indie music</h1>
      <Suspense>
        <MusicBrowser />
      </Suspense>
      <p className="mt-14 max-w-[70ch] text-muted">
        Music by verified artists on{' '}
        <a
          href="https://audius.co"
          target="_blank"
          rel="noreferrer"
          className="underline underline-offset-4"
        >
          Audius
        </a>
        , streamed under the{' '}
        <a
          href="https://audius.org/open-music-license.pdf"
          target="_blank"
          rel="noreferrer"
          className="underline underline-offset-4"
        >
          Open Music License
        </a>
        . Each song belongs to its artist.
      </p>
    </div>
  );
}
