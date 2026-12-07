import type { ReactNode } from 'react';
import type { Album, CoverKind } from '@/lib/types';

const row = <T,>(n: number, draw: (i: number) => T) => Array.from({ length: n }, (_, i) => draw(i));

const patterns: Record<CoverKind, (a: string, b: string) => ReactNode> = {
  rings: (a, b) => (
    <>
      {row(6, (i) => (
        <circle key={i} cx="62" cy="64" r={10 + i * 12} fill="none" stroke={a} strokeWidth="5" />
      ))}
      <circle cx="24" cy="24" r="11" fill={b} />
    </>
  ),
  bars: (a, b) => (
    <>
      {[34, 58, 26, 72, 46, 64, 30].map((h, i) => (
        <rect key={i} x={10 + i * 11.8} y={100 - h} width="8" height={h} fill={i === 3 ? b : a} />
      ))}
    </>
  ),
  waves: (a, b) => (
    <>
      <circle cx="68" cy="34" r="17" fill={b} />
      {row(5, (i) => (
        <path
          key={i}
          d={`M-10 ${48 + i * 12}q15-13 30 0t30 0 30 0 30 0`}
          fill="none"
          stroke={a}
          strokeWidth="4.5"
        />
      ))}
    </>
  ),
  tiles: (a, b) => (
    <>
      {row(16, (i) => {
        const x = (i % 4) * 25;
        const y = Math.floor(i / 4) * 25;
        const turn = (i * 7 + Math.floor(i / 4) * 3) % 4;
        return (
          <path
            key={i}
            d="M0 0h25a25 25 0 0 1-25 25z"
            transform={`translate(${x} ${y}) rotate(${turn * 90} 12.5 12.5)`}
            fill={i % 5 === 1 ? b : a}
          />
        );
      })}
    </>
  ),
  petals: (a, b) => (
    <g transform="translate(50 50)">
      {row(14, (i) => (
        <ellipse key={i} cy="-29" rx="7" ry="17" fill={a} transform={`rotate(${(i * 360) / 14})`} />
      ))}
      {row(9, (i) => (
        <ellipse key={i} cy="-13" rx="4.5" ry="10" fill={b} transform={`rotate(${i * 40 + 12})`} />
      ))}
    </g>
  ),
  steps: (a, b) => (
    <>
      {row(6, (i) => (
        <rect key={i} x={i * 16.7} y={86 - i * 13} width="100" height="100" fill={i % 2 ? b : a} />
      ))}
      <circle cx="24" cy="26" r="9" fill={b} />
    </>
  ),
};

export function Cover({ album, className }: { album: Album; className?: string }) {
  const [background, a, b] = album.colors;
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden="true">
      <rect width="100" height="100" fill={background} />
      {patterns[album.cover](a, b)}
    </svg>
  );
}
