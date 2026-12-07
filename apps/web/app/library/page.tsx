import type { Metadata } from 'next';
import { LibraryView } from './library-view';

export const metadata: Metadata = { title: 'Library' };

export default function LibraryPage() {
  return (
    <div className="gutter pt-8 md:pt-12">
      <h1 className="display text-5xl md:text-6xl">Library</h1>
      <LibraryView />
    </div>
  );
}
