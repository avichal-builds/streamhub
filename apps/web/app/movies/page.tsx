import type { Metadata } from 'next';
import { Suspense } from 'react';
import { VideoBrowser } from '@/components/video-browser';
import { YoutubeNote } from '@/components/youtube-note';

export const metadata: Metadata = { title: 'Movies' };

export default function MoviesPage() {
  return (
    <div className="gutter pt-5 md:pt-7">
      <h1 className="sr-only">Full Hindi movies</h1>
      <Suspense>
        <VideoBrowser page="movies" />
      </Suspense>
      <YoutubeNote />
    </div>
  );
}
