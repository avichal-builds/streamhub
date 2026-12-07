import type { Metadata } from 'next';
import { AlbumCard, TrackList } from '@/components/cards';
import { albums, tracks } from '@/lib/sample-data';

export const metadata: Metadata = { title: 'Music' };

export default function MusicPage() {
  return (
    <div className="gutter pt-8 md:pt-12">
      <h1 className="display text-5xl md:text-6xl">Music</h1>
      <h2 className="mt-10 mb-4 text-2xl font-bold">Albums</h2>
      <ul className="grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-3 xl:grid-cols-6">
        {albums.map((album) => (
          <li key={album.id}>
            <AlbumCard album={album} />
          </li>
        ))}
      </ul>
      <h2 className="mt-12 mb-3 text-2xl font-bold">All songs</h2>
      <TrackList tracks={tracks} />
    </div>
  );
}
