import { Suspense } from 'react';
import { VideoBrowser } from '@/components/video-browser';
import { YoutubeNote } from '@/components/youtube-note';

export default function HomePage() {
  return (
    <div className="gutter pt-5 md:pt-7">
      <h1 className="sr-only">Bollywood songs and movies</h1>
      <Suspense>
        <VideoBrowser page="home" />
      </Suspense>
      <YoutubeNote />
    </div>
  );
}
