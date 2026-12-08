import type { Metadata } from 'next';
import { Suspense } from 'react';
import { YoutubeNote } from '@/components/youtube-note';
import { ShowView } from './show-view';

export const metadata: Metadata = { title: 'Show' };

export default async function ShowPage({ params }: { params: Promise<{ key: string }> }) {
  const { key } = await params;
  return (
    <div className="gutter pt-8 md:pt-12">
      <Suspense>
        <ShowView id={key} />
      </Suspense>
      <YoutubeNote />
    </div>
  );
}
