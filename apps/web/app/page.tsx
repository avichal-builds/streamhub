import { Suspense } from 'react';
import { HomePage as Home } from '@/components/home/home-page';
import { YoutubeNote } from '@/components/youtube-note';

export default function HomePage() {
  return (
    <div className="gutter pt-4 md:pt-6">
      <h1 className="sr-only">AviXstream: Bollywood songs, movies and TV shows</h1>
      <Suspense>
        <Home />
      </Suspense>
      <YoutubeNote />
    </div>
  );
}
