import type { Song } from '@streamhub/shared';
import Link from 'next/link';
import { formatTime } from '@/lib/player';
import { formatAge, formatViews } from '@/lib/songs';

export const songGrid =
  'grid gap-x-4 gap-y-8 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 min-[1900px]:grid-cols-5';

function Thumbnail({ song, className }: { song: Song; className: string }) {
  return (
    <span
      className={`relative block aspect-video overflow-hidden rounded-lg bg-raised ${className}`}
    >
      <img
        src={song.thumbnail}
        srcSet={
          song.thumbnailLarge ? `${song.thumbnail} 320w, ${song.thumbnailLarge} 1280w` : undefined
        }
        sizes="(min-width: 640px) 320px, 100vw"
        alt=""
        loading="lazy"
        decoding="async"
        className="size-full object-cover"
      />
      <span className="absolute right-2 bottom-2 rounded bg-black/80 px-1.5 text-sm font-medium tabular-nums">
        {formatTime(song.seconds)}
      </span>
    </span>
  );
}

export function SongCard({ song }: { song: Song }) {
  return (
    <Link href={`/watch?v=${song.id}`} prefetch={false} className="group block">
      <Thumbnail song={song} className="w-full" />
      <span className="mt-2.5 line-clamp-2 leading-snug font-semibold group-hover:underline">
        {song.title}
      </span>
      <span className="mt-1 block truncate text-sm text-muted">{song.channel}</span>
      <span className="block text-sm text-muted">
        {formatViews(song.views)}, {formatAge(song.publishedAt)}
      </span>
    </Link>
  );
}

/** One line of the "Up next" list. */
export function SongRow({ song }: { song: Song }) {
  return (
    <Link
      href={`/watch?v=${song.id}`}
      prefetch={false}
      replace
      scroll={false}
      className="group flex gap-3"
    >
      <Thumbnail song={song} className="w-40 shrink-0 self-start" />
      <span className="min-w-0">
        <span className="line-clamp-2 leading-snug font-semibold group-hover:underline">
          {song.title}
        </span>
        <span className="mt-1 block truncate text-sm text-muted">{song.channel}</span>
        <span className="block text-sm text-muted">{formatViews(song.views)}</span>
      </span>
    </Link>
  );
}

export function SongGridLoading() {
  return (
    <div aria-busy="true" aria-label="Loading songs" className={songGrid}>
      {Array.from({ length: 8 }, (_, i) => (
        <div key={i}>
          <div className="aspect-video rounded-lg bg-raised" />
          <div className="mt-3 h-4 w-4/5 rounded bg-raised" />
          <div className="mt-2 h-4 w-2/5 rounded bg-raised" />
        </div>
      ))}
    </div>
  );
}
