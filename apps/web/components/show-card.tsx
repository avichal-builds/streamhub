import type { Show } from '@streamhub/shared';
import Link from 'next/link';

export const countEpisodes = ({ episodes, seasons }: Pick<Show, 'episodes' | 'seasons'>) =>
  `${seasons > 1 ? `${seasons} seasons, ` : ''}${episodes} ${episodes === 1 ? 'episode' : 'episodes'}`;

export function ShowCard({ show }: { show: Show }) {
  return (
    <Link href={`/shows/${show.key}`} prefetch={false} className="group block">
      <span className="block aspect-video overflow-hidden rounded-lg bg-raised">
        <img
          src={show.thumbnailLarge ?? show.thumbnail}
          alt=""
          loading="lazy"
          decoding="async"
          className="size-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
      </span>
      <span className="mt-2.5 block truncate font-semibold group-hover:underline">
        {show.title}
      </span>
      <span className="block text-sm text-muted">{countEpisodes(show)}</span>
    </Link>
  );
}
