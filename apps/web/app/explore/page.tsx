import type { Metadata } from 'next';
import { Suspense } from 'react';
import { VideoBrowser } from '@/components/video-browser';
import { YoutubeNote } from '@/components/youtube-note';

export const metadata: Metadata = { title: 'Explore' };

export default function ExplorePage() {
  return (
    <div className="gutter pt-5 md:pt-7">
      <h1 className="sr-only">Explore podcasts, bhajans and Punjabi songs</h1>
      <Suspense>
        <VideoBrowser page="explore" />
      </Suspense>
      <YoutubeNote />
    </div>
  );
}
