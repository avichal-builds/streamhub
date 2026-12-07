import type { ReactNode } from 'react';

const row = <T,>(n: number, draw: (i: number) => T) => Array.from({ length: n }, (_, i) => draw(i));

const patterns = {
  rings: (a: string, b: string): ReactNode => (
    <>
      {row(6, (i) => (
        <circle key={i} cx="62" cy="64" r={10 + i * 12} fill="none" stroke={a} strokeWidth="5" />
      ))}
      <circle cx="24" cy="24" r="11" fill={b} />
    </>
  ),
  bars: (a: string, b: string): ReactNode => (
    <>
      {[34, 58, 26, 72, 46, 64, 30].map((h, i) => (
        <rect key={i} x={10 + i * 11.8} y={100 - h} width="8" height={h} fill={i === 3 ? b : a} />
      ))}
    </>
  ),
  waves: (a: string, b: string): ReactNode => (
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
  tiles: (a: string, b: string): ReactNode => (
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
  petals: (a: string, b: string): ReactNode => (
    <g transform="translate(50 50)">
      {row(14, (i) => (
        <ellipse key={i} cy="-29" rx="7" ry="17" fill={a} transform={`rotate(${(i * 360) / 14})`} />
      ))}
      {row(9, (i) => (
        <ellipse key={i} cy="-13" rx="4.5" ry="10" fill={b} transform={`rotate(${i * 40 + 12})`} />
      ))}
    </g>
  ),
  steps: (a: string, b: string): ReactNode => (
    <>
      {row(6, (i) => (
        <rect key={i} x={i * 16.7} y={86 - i * 13} width="100" height="100" fill={i % 2 ? b : a} />
      ))}
      <circle cx="24" cy="26" r="9" fill={b} />
    </>
  ),
};

type Design = [kind: keyof typeof patterns, background: string, a: string, b: string];
const designs: Design[] = [
  ['waves', '#123c3a', '#f2b84b', '#e4643c'],
  ['bars', '#1b2a6b', '#f6d14a', '#f26a5a'],
  ['rings', '#d7e3dc', '#1f5c57', '#e98a6d'],
  ['tiles', '#2a0f2e', '#ff5d73', '#ffc145'],
  ['petals', '#7a1f1f', '#ffab2e', '#ffe1a0'],
  ['steps', '#e8d8c3', '#31456b', '#d4573b'],
];

/** Original cover art, chosen by number. Used for genres and for tracks without artwork. */
export function Pattern({ seed, className }: { seed: number; className?: string }) {
  const [kind, background, a, b] = designs[seed % designs.length]!;
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden="true">
      <rect width="100" height="100" fill={background} />
      {patterns[kind](a, b)}
    </svg>
  );
}
