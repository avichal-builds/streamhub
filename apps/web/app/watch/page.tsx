import type { Metadata } from 'next';
import { Suspense } from 'react';
import { YoutubeNote } from '@/components/youtube-note';
import { WatchView } from './watch-view';

export const metadata: Metadata = { title: 'Watch' };

export default function WatchPage() {
  return (
    <div className="md:px-[clamp(1rem,3.2vw,3rem)] md:pt-7">
      <Suspense>
        <WatchView />
      </Suspense>
      <div className="px-4 md:px-0">
        <YoutubeNote />
      </div>
    </div>
  );
}
