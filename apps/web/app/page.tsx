import { AlbumCard, Poster, ResumeCard, VideoCard } from '@/components/cards';
import { Hero } from '@/components/hero';
import { Shelf } from '@/components/shelf';
import { albums, continueWatching, featuredIds, getTitle, titles, videos } from '@/lib/sample-data';

export default function HomePage() {
  return (
    <>
      <Hero titles={featuredIds.map(getTitle)} />
      <Shelf title="Continue watching">
        {continueWatching.map((item) => (
          <li key={item.titleId} className="w-64 shrink-0 snap-start md:w-80">
            <ResumeCard title={getTitle(item.titleId)} note={item.note} progress={item.progress} />
          </li>
        ))}
      </Shelf>
      <Shelf title="Albums for tonight" href="/music">
        {albums.map((album) => (
          <li key={album.id} className="w-40 shrink-0 snap-start md:w-52">
            <AlbumCard album={album} />
          </li>
        ))}
      </Shelf>
      <Shelf title="Movies and series" href="/movies">
        {titles.map((title) => (
          <li key={title.id} className="w-40 shrink-0 snap-start md:w-52">
            <Poster title={title} />
          </li>
        ))}
      </Shelf>
      <Shelf title="From creators">
        {videos.map((video) => (
          <li key={video.id} className="w-64 shrink-0 snap-start md:w-80">
            <VideoCard video={video} />
          </li>
        ))}
      </Shelf>
    </>
  );
}
