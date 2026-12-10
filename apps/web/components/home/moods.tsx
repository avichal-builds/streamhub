import type { SongSection } from '@streamhub/shared';
import Link from 'next/link';
import type { CSSProperties } from 'react';
import { Reveal } from './reveal';

/** Two colours for each mood, so every tile looks different. */
const COLOURS: Record<string, [string, string]> = {
  romantic: ['#ff5f8f', '#7a2a6b'],
  nineties: ['#ffb347', '#8a3b12'],
  party: ['#8f6bff', '#2a1f7a'],
  punjabi: ['#ffd23f', '#8a5a00'],
  sad: ['#5aa9e6', '#1d3557'],
  classics: ['#c9a66b', '#4a3520'],
  bhakti: ['#ff8c42', '#7a2e0e'],
  new: ['#3ddc97', '#0f5e3e'],
};
const fallback: [string, string] = ['#ff6f61', '#5a1f2a'];
const fan = [
  'rotate-[-10deg] group-hover:rotate-[-16deg] group-hover:-translate-x-5',
  'rotate-[2deg] group-hover:rotate-[0deg] group-hover:-translate-y-2',
  'rotate-[12deg] group-hover:rotate-[18deg] group-hover:translate-x-5',
];

/** Coloured tiles, one for each kind of song, with three pictures that fan out on hover. */
export function Moods({ sections }: { sections: SongSection[] }) {
  if (!sections.length) return null;
  return (
    <Reveal aria-label="Pick a mood" className="mb-12">
      <h3 className="mb-3 text-xl font-bold md:text-2xl">Pick a mood</h3>
      <ul className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
        {sections.map(({ key, title, songs }) => {
          const [from, to] = COLOURS[key] ?? fallback;
          return (
            <li key={key}>
              <Link
                href={`/?show=${key}`}
                className="group relative block h-32 overflow-hidden rounded-xl p-4 transition-transform duration-300 hover:-translate-y-1 md:h-40 md:p-5"
                style={{ background: `linear-gradient(135deg, ${from}, ${to})` } as CSSProperties}
              >
                <span className="relative z-10 block max-w-[60%] text-xl leading-tight font-bold [font-stretch:112%] md:text-2xl">
                  {title}
                </span>
                <span aria-hidden className="absolute -right-2 -bottom-4 flex">
                  {songs.slice(0, 3).map((song, i) => (
                    <img
                      key={song.id}
                      src={song.thumbnail}
                      alt=""
                      loading="lazy"
                      decoding="async"
                      className={`-ml-12 aspect-video w-24 rounded-md object-cover shadow-lg shadow-black/50 transition-transform duration-500 md:w-28 ${fan[i]}`}
                    />
                  ))}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </Reveal>
  );
}
