import type { Song } from '@streamhub/shared';
import Link from 'next/link';
import { splitTitle } from '@/lib/songs';
import { Rail } from './rail';

/** The ten most played, each beside a large outlined number. */
export function TopTen({ songs }: { songs: Song[] }) {
  return (
    <Rail title="Top 10 today">
      {songs.slice(0, 10).map((song, i) => (
        <li key={song.id} className="w-[82vw] shrink-0 snap-start sm:w-[22rem]">
          <Link
            href={`/watch?v=${song.id}`}
            prefetch={false}
            aria-label={`Number ${i + 1}: ${song.title}`}
            className="group flex items-end"
          >
            <span
              aria-hidden
              className="-mr-5 w-24 shrink-0 text-right text-[7.5rem] leading-[0.8] font-extrabold tracking-tighter text-ink transition-colors [-webkit-text-stroke:3px_var(--color-line)] [font-stretch:80%] group-hover:[-webkit-text-stroke-color:var(--color-text)]"
            >
              {i + 1}
            </span>
            <span className="relative min-w-0 flex-1">
              <span className="block aspect-video overflow-hidden rounded-lg bg-raised shadow-xl shadow-black/50">
                <img
                  src={song.thumbnail}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  className="size-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
              </span>
              <span className="mt-2 block truncate font-semibold">{splitTitle(song.title)[0]}</span>
            </span>
          </Link>
        </li>
      ))}
    </Rail>
  );
}
