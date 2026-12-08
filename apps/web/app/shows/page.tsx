import type { Metadata } from 'next';
import { Suspense } from 'react';
import { YoutubeNote } from '@/components/youtube-note';
import { ShowsView } from './shows-view';

export const metadata: Metadata = { title: 'Shows' };

export default function ShowsPage() {
  return (
    <div className="gutter pt-5 md:pt-7">
      <h1 className="sr-only">Web series and TV shows</h1>
      <Suspense>
        <ShowsView />
      </Suspense>
      <YoutubeNote />
    </div>
  );
}
