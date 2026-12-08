import type { Metadata } from 'next';
import { PlaylistView } from './playlist-view';

export const metadata: Metadata = { title: 'Playlist' };

export default async function PlaylistPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <div className="gutter pt-8 md:pt-12">
      <PlaylistView id={id} />
    </div>
  );
}
