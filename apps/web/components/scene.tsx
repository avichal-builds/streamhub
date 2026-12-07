import { type ReactNode, useId } from 'react';
import type { SceneKind, ScenePalette } from '@/lib/types';

interface Frame extends ScenePalette {
  w: number;
  h: number;
  /** Horizontal centre of interest. */
  f: number;
  /** Scale unit: 1 on a 400×600 poster. */
  u: number;
  uid: string;
}

/** Repeatable pseudo-random numbers, so server and browser draw the same picture. */
function dice(seed: number) {
  let n = seed;
  return (max: number) => {
    n = (n * 16807) % 2147483647;
    return Math.round((n / 2147483647) * max * 10) / 10;
  };
}
const times = <T,>(n: number, draw: (i: number) => T) =>
  Array.from({ length: n }, (_, i) => draw(i));

/** Jagged or rolling silhouette that fills everything below it. */
function ridge(w: number, h: number, base: number, height: number, step: number, seed: number) {
  const roll = dice(seed);
  let d = `M0 ${h}L0 ${base}`;
  for (let x = 0; x < w + step; x += step) {
    const peak = base - roll(height);
    d += `Q${x + step / 2} ${peak} ${x + step} ${base - roll(height / 3)}`;
  }
  return `${d}L${w + step} ${h}Z`;
}

function Train({ w, h, f, u, ink, glow, uid }: Frame) {
  const deck = h * 0.64;
  const span = 64 * u;
  const roll = dice(41);
  return (
    <>
      <path d={ridge(w, h, h * 0.56, 130 * u, 170 * u, 7)} fill={ink} opacity=".35" />
      <path d={ridge(w, h, h * 0.66, 120 * u, 120 * u, 19)} fill={ink} opacity=".55" />
      <defs>
        <linearGradient id={`${uid}b`}>
          <stop stopColor={glow} stopOpacity=".75" />
          <stop offset="1" stopColor={glow} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path
        d={`M${f + 118 * u} ${deck - 17 * u}l${330 * u} ${-34 * u}v${80 * u}z`}
        fill={`url(#${uid}b)`}
      />
      {times(4, (c) => {
        const x = f - (c * 106 - 14) * u;
        return (
          <g key={c}>
            <rect
              x={x}
              y={deck - 37 * u}
              width={102 * u}
              height={33 * u}
              rx={c ? 4 * u : 11 * u}
              fill={ink}
            />
            {times(6, (i) => (
              <rect
                key={i}
                x={x + (9 + i * 14.5) * u}
                y={deck - 29 * u}
                width={10 * u}
                height={11 * u}
                rx={u}
                fill={glow}
                opacity={c === 2 && i === 3 ? 0.12 : 0.95}
              />
            ))}
          </g>
        );
      })}
      <path
        fill={ink}
        d={`M0 ${deck - 4 * u}H${w}V${h}H0Z${times(Math.ceil(w / span) + 1, (i) => {
          const x = i * span + 9 * u;
          const r = (span - 18 * u) / 2;
          return `M${x} ${h}V${deck + 14 * u + r}a${r} ${r} 0 0 1 ${2 * r} 0V${h}Z`;
        }).join('')}`}
        fillRule="evenodd"
      />
      <rect y={h * 0.82} width={w} height={h * 0.18} fill={ink} opacity=".8" />
      <g stroke="#dff3f2" strokeWidth={0.9 * u} opacity=".28">
        {times(Math.round(w / (5 * u)), (i) => {
          const x = roll(w * 1.1);
          const y = roll(h);
          const l = (14 + (i % 5) * 7) * u;
          return <path key={i} d={`M${x} ${y}l${-l * 0.28} ${l}`} />;
        })}
      </g>
    </>
  );
}

function Sea({ w, h, f, u, ink, glow, sky }: Frame) {
  const line = h * 0.6;
  const r = 118 * u;
  return (
    <>
      <circle cx={f} cy={line - 34 * u} r={r} fill={glow} />
      <rect y={line} width={w} height={h - line} fill={sky[0]} />
      {times(11, (i) => {
        const half = (112 - i * 8 + (i % 2) * 22) * u;
        return (
          <rect
            key={i}
            x={f - half}
            y={line + (5 + i * 15) * u}
            width={half * 2}
            height={(3 + i * 0.5) * u}
            rx={2 * u}
            fill={glow}
            opacity={0.85 - i * 0.07}
          />
        );
      })}
      <g fill={ink}>
        <path
          d={`M${f - 76 * u} ${line + 12 * u}q${76 * u} ${30 * u} ${158 * u} ${-8 * u}l${-20 * u} ${38 * u}h${-112 * u}z`}
        />
        <path d={`M${f - 4 * u} ${line + 16 * u}V${line - 92 * u}h${4 * u}V${line + 16 * u}z`} />
        <path
          d={`M${f + 6 * u} ${line - 88 * u}q${58 * u} ${42 * u} ${46 * u} ${88 * u}h${-46 * u}z`}
        />
        <circle cx={f - 32 * u} cy={line - 13 * u} r={6 * u} />
        <path
          d={`M${f - 41 * u} ${line + 24 * u}v${-24 * u}q${9 * u} ${-12 * u} ${18 * u} 0v${24 * u}z`}
        />
      </g>
      <path d={ridge(w, h, h * 0.9, 34 * u, 90 * u, 5)} fill={ink} opacity=".6" />
    </>
  );
}

function Lamp({ w, h, f, u, ink, glow, sky, uid }: Frame) {
  const floor = h * 0.84;
  return (
    <>
      <rect width={w} height={h} fill={ink} />
      {times(8, (i) => {
        const half = (250 - i * 29) * u;
        const top = floor - (560 - i * 56) * u;
        const t = i / 7;
        return (
          <path
            key={i}
            d={`M${f - half} ${floor}V${top + half}Q${f - half} ${top + half * 0.35} ${f} ${top}Q${f + half} ${top + half * 0.35} ${f + half} ${top + half}V${floor}Z`}
            fill={i < 4 ? sky[1] : sky[2]}
            opacity={0.16 + t * 0.22}
          />
        );
      })}
      <rect y={floor} width={w} height={h - floor} fill={ink} />
      <defs>
        <radialGradient id={`${uid}g`}>
          <stop stopColor={glow} stopOpacity=".9" />
          <stop offset="1" stopColor={glow} stopOpacity="0" />
        </radialGradient>
      </defs>
      {times(9, (i) => {
        const x = f + (i - 4) * 38 * u;
        const odd = i === 4;
        const y = odd ? floor - 34 * u : floor + (10 + Math.abs(i - 4) * 7) * u;
        const s = odd ? 1.7 * u : u;
        return (
          <g key={i}>
            <circle
              cx={x}
              cy={y - 14 * s}
              r={(odd ? 62 : 24) * s}
              fill={`url(#${uid}g)`}
              opacity={odd ? 0.8 : 0.6}
            />
            <path
              d={`M${x} ${y - 28 * s}q${9 * s} ${15 * s} 0 ${23 * s}q${-9 * s} ${-8 * s} 0 ${-23 * s}`}
              fill={glow}
            />
            <path
              d={`M${x - 13 * s} ${y - 4 * s}h${26 * s}q${-4 * s} ${12 * s} ${-13 * s} ${12 * s}t${-13 * s} ${-12 * s}`}
              fill={odd ? sky[2] : sky[1]}
            />
          </g>
        );
      })}
    </>
  );
}

function Paper({ h, f, u, ink, glow }: Frame) {
  const bodies: [number, number, number, string][] = [
    [-122, 0.2, 30, '#3f8f86'],
    [-20, 0.43, 88, glow],
    [118, 0.24, 46, '#f0a63a'],
    [132, 0.58, 24, ink],
    [-128, 0.62, 40, ink],
  ];
  return (
    <>
      {bodies.map(([dx, fy, r, color], i) => {
        const x = f + dx * u;
        const y = fy * h;
        const R = r * u;
        return (
          <g key={i}>
            <path d={`M${x} 0V${y - R}`} stroke={ink} strokeWidth={1.2 * u} opacity=".55" />
            <circle cx={x + 7 * u} cy={y + 9 * u} r={R} fill={ink} opacity=".16" />
            <circle cx={x} cy={y} r={R} fill={color} />
            <path d={`M${x} ${y - R}a${R} ${R} 0 0 1 0 ${2 * R}z`} fill="#000" opacity=".13" />
            <path
              d={`M${x - R * 0.86} ${y - R * 0.5}L${x} ${y - R * 0.3}L${x + R * 0.86} ${y - R * 0.5}M${x - R * 0.86} ${y + R * 0.5}L${x} ${y + R * 0.7}L${x + R * 0.86} ${y + R * 0.5}`}
              stroke="#fff"
              strokeWidth={1.6 * u}
              fill="none"
              opacity=".35"
            />
            {i === 2 && (
              <ellipse
                cx={x}
                cy={y}
                rx={R * 1.6}
                ry={R * 0.34}
                fill="none"
                stroke={ink}
                strokeWidth={5 * u}
                transform={`rotate(-16 ${x} ${y})`}
              />
            )}
          </g>
        );
      })}
      <g fill={ink}>
        <circle cx={f + 34 * u} cy={h * 0.765} r={15 * u} />
        <path d={`M${f + 12 * u} ${h}V${h * 0.82}q${22 * u} ${-26 * u} ${44 * u} 0V${h}z`} />
        <path
          d={`M${f + 18 * u} ${h * 0.83}L${f - 16 * u} ${h * 0.7}l${8 * u} ${-3 * u}L${f + 34 * u} ${h * 0.82}z`}
        />
      </g>
    </>
  );
}

function Truck({ w, h, f, u, ink, glow, sky }: Frame) {
  const g = h * 0.7;
  const x = f - 112 * u;
  return (
    <>
      <circle cx={f + 40 * u} cy={g - 120 * u} r={92 * u} fill={glow} opacity=".95" />
      <path d={ridge(w, h, g - 8 * u, 70 * u, 260 * u, 11)} fill={sky[0]} opacity=".65" />
      {times(7, (i) => (
        <circle
          key={i}
          cx={x - (6 + i * 27) * u}
          cy={g - (6 + i * 4) * u}
          r={(13 + i * 5) * u}
          fill={glow}
          opacity={0.5 - i * 0.06}
        />
      ))}
      <path d={`M0 ${g}H${w}V${h}H0z`} fill={ink} />
      <g fill={ink}>
        <path d={`M${x} ${g - 14 * u}v${-84 * u}h${148 * u}v${84 * u}z`} />
        <path
          d={`M${x + 152 * u} ${g - 14 * u}v${-76 * u}q0 ${-10 * u} ${10 * u} ${-10 * u}h${38 * u}l${18 * u} ${42 * u}h${6 * u}v${44 * u}z`}
        />
      </g>
      <path
        d={`M${x + 168 * u} ${g - 84 * u}h${26 * u}l${12 * u} ${28 * u}h${-38 * u}z`}
        fill={sky[2]}
      />
      {times(6, (i) => (
        <path
          key={i}
          d={`M${x + (14 + i * 22) * u} ${g - 58 * u}l${9 * u} ${-14 * u}l${9 * u} ${14 * u}l${-9 * u} ${14 * u}z`}
          fill={i % 2 ? glow : sky[0]}
        />
      ))}
      {[28, 62, 188].map((d) => (
        <g key={d}>
          <circle cx={x + d * u} cy={g - 8 * u} r={17 * u} fill={ink} />
          <circle cx={x + d * u} cy={g - 8 * u} r={6 * u} fill={sky[1]} />
        </g>
      ))}
      {times(Math.ceil(w / (90 * u)), (i) => (
        <rect
          key={i}
          x={i * 90 * u}
          y={g + 34 * u}
          width={44 * u}
          height={4 * u}
          fill={sky[1]}
          opacity=".6"
        />
      ))}
    </>
  );
}

function Orbit({ w, h, f, u, ink, glow, sky }: Frame) {
  const roll = dice(97);
  const cy = h * 0.52;
  const R = 122 * u;
  const tilt = `rotate(-22 ${f} ${cy})`;
  const ring = (k: number) => `M${f - R * k} ${cy}A${R * k} ${R * k * 0.24} 0 0 `;
  return (
    <>
      {times(Math.round(w / (4 * u)), (i) => (
        <circle
          key={i}
          cx={roll(w)}
          cy={roll(h)}
          r={(i % 9 ? 0.8 : 1.8) * u}
          fill="#fff"
          opacity={i % 3 ? 0.35 : 0.8}
        />
      ))}
      <g transform={tilt} fill="none" stroke={glow}>
        {[1.5, 1.68, 1.86].map((k, i) => (
          <path
            key={k}
            d={`${ring(k)}1 ${f + R * k} ${cy}`}
            strokeWidth={(9 - i * 3) * u}
            opacity=".4"
          />
        ))}
      </g>
      <circle cx={f} cy={cy} r={R} fill={glow} />
      <g transform={tilt}>
        {[-0.5, -0.12, 0.3].map((k) => (
          <ellipse
            key={k}
            cx={f}
            cy={cy + R * k}
            rx={R * Math.sqrt(1 - k * k)}
            ry={R * 0.07}
            fill={sky[2]}
            opacity=".35"
          />
        ))}
      </g>
      <path
        d={`M${f + R * 0.35} ${cy - R * 0.937}A${R} ${R} 0 1 1 ${f - R * 0.9} ${cy + R * 0.436}A${R * 1.25} ${R * 1.25} 0 0 0 ${f + R * 0.35} ${cy - R * 0.937}`}
        fill={ink}
        opacity=".82"
      />
      <g transform={tilt} fill="none" stroke={glow}>
        {[1.5, 1.68, 1.86].map((k, i) => (
          <path
            key={k}
            d={`${ring(k)}0 ${f + R * k} ${cy}`}
            strokeWidth={(9 - i * 3) * u}
            opacity=".95"
          />
        ))}
      </g>
      <g transform={`translate(${f - 92 * u} ${h * 0.2}) scale(${u}) rotate(14)`}>
        <path d="M-34-6h22V6h-22zM12-6h22V6H12z" fill="#7fb5c9" />
        <rect x="-10" y="-8" width="20" height="16" rx="4" fill="#f4efe6" />
        <circle r="3.4" fill="#ff6b5e" />
      </g>
    </>
  );
}

function Kites({ w, h, f, u, ink, glow, sky }: Frame) {
  const roll = dice(23);
  const kites: [number, number, number, string][] = [
    [-20, 0.27, 54, glow],
    [108, 0.15, 32, '#e8443a'],
    [-132, 0.14, 26, '#fff'],
    [130, 0.43, 24, sky[0]],
    [-118, 0.45, 30, '#e8443a'],
  ];
  const blocks = Math.ceil(w / (62 * u));
  return (
    <>
      {kites.map(([dx, fy, r, color], i) => {
        const x = f + dx * u;
        const y = fy * h;
        const R = r * u;
        return (
          <g key={i}>
            <path
              d={`M${x} ${y + R}Q${x + 70 * u} ${h * 0.6} ${f + (i - 2) * 46 * u} ${h * 0.8}`}
              stroke={ink}
              strokeWidth={0.9 * u}
              fill="none"
              opacity=".55"
            />
            <g transform={`rotate(${i * 13 - 20} ${x} ${y})`}>
              <path
                d={`M${x} ${y - R}L${x + R * 0.86} ${y}L${x} ${y + R}L${x - R * 0.86} ${y}z`}
                fill={color}
              />
              <path
                d={`M${x} ${y - R}V${y + R}M${x - R * 0.86} ${y}Q${x} ${y - R * 0.6} ${x + R * 0.86} ${y}`}
                stroke={ink}
                strokeWidth={1.4 * u}
                fill="none"
                opacity=".6"
              />
              <path d={`M${x} ${y + R * 0.8}l${R * 0.28} ${R * 0.46}h${-R * 0.56}z`} fill={ink} />
            </g>
          </g>
        );
      })}
      <g fill={ink} opacity=".45">
        {times(blocks + 1, (i) => {
          const top = h * 0.74 - roll(70 * u);
          return <rect key={i} x={i * 62 * u - 26 * u} y={top} width={58 * u} height={h - top} />;
        })}
      </g>
      <g fill={ink}>
        {times(blocks, (i) => {
          const top = h * 0.83 - roll(56 * u);
          const x = i * 62 * u;
          return (
            <g key={i}>
              <rect x={x} y={top} width={63 * u} height={h - top} />
              {i % 3 === 0 && (
                <path
                  d={`M${x + 12 * u} ${top}v${-8 * u}h${-2 * u}v${-20 * u}h${30 * u}v${20 * u}h${-2 * u}v${8 * u}z`}
                />
              )}
              {i % 3 === 1 && (
                <>
                  <circle cx={x + 30 * u} cy={top - 27 * u} r={5.5 * u} />
                  <path
                    d={`M${x + 23 * u} ${top}v${-19 * u}l${-12 * u} ${-18 * u}l${4 * u} ${-2 * u}l${14 * u} ${15 * u}h${8 * u}v${24 * u}z`}
                  />
                </>
              )}
              {i % 2 === 0 && (
                <rect
                  x={x + 16 * u}
                  y={top + 24 * u}
                  width={9 * u}
                  height={13 * u}
                  fill={glow}
                  opacity=".8"
                />
              )}
            </g>
          );
        })}
      </g>
    </>
  );
}

function Forest({ w, h, f, u, ink, glow, sky, uid }: Frame) {
  const row = (base: number, size: number, gap: number, seed: number) => {
    const roll = dice(seed);
    let d = '';
    for (let x = -gap; x < w + gap; x += gap) {
      const s = size * (0.75 + roll(0.5));
      const cx = x + roll(gap * 0.5);
      for (let k = 0; k < 5; k++) {
        const half = s * (0.07 + k * 0.045);
        const y = base - s + k * s * 0.18;
        d += `M${cx} ${y}L${cx + half} ${y + s * 0.27}H${cx - half}z`;
      }
      d += `M${cx - s * 0.02} ${base - s * 0.2}h${s * 0.04}V${h}h${-s * 0.04}z`;
    }
    return d;
  };
  return (
    <>
      <circle cx={f + 46 * u} cy={h * 0.24} r={52 * u} fill="#f3efe0" opacity=".92" />
      <path d={row(h * 0.66, 190 * u, 46 * u, 3)} fill={sky[1]} opacity=".75" />
      <rect y={h * 0.5} width={w} height={h * 0.5} fill={sky[2]} opacity=".2" />
      <path d={row(h * 0.78, 290 * u, 78 * u, 13)} fill={sky[0]} opacity=".88" />
      <defs>
        <radialGradient id={`${uid}t`}>
          <stop stopColor={glow} stopOpacity=".85" />
          <stop offset="1" stopColor={glow} stopOpacity="0" />
        </radialGradient>
      </defs>
      <path d={`M0 ${h * 0.84}Q${f} ${h * 0.79} ${w} ${h * 0.85}V${h}H0z`} fill={ink} />
      <circle cx={f - 10 * u} cy={h * 0.785} r={84 * u} fill={`url(#${uid}t)`} />
      <path
        d={`M${f - 44 * u} ${h * 0.825}l${34 * u} ${-46 * u}l${34 * u} ${46 * u}z`}
        fill={glow}
      />
      <path d={`M${f - 17 * u} ${h * 0.825}l${7 * u} ${-46 * u}l${9 * u} ${46 * u}z`} fill={ink} />
    </>
  );
}

const scenes: Record<SceneKind, (frame: Frame) => ReactNode> = {
  train: Train,
  sea: Sea,
  lamp: Lamp,
  paper: Paper,
  truck: Truck,
  orbit: Orbit,
  kites: Kites,
  forest: Forest,
};

/** Original vector artwork that recomposes itself for posters, thumbnails and wide heroes. */
export function Scene({
  kind,
  palette,
  shape,
  focus = 0.5,
  className,
}: {
  kind: SceneKind;
  palette: ScenePalette;
  shape: 'poster' | 'wide';
  focus?: number;
  className?: string;
}) {
  const uid = useId();
  const [w, h] = shape === 'poster' ? [400, 600] : [1280, 720];
  const Art = scenes[kind];
  return (
    <svg
      viewBox={`0 0 ${w} ${h}`}
      preserveAspectRatio={focus > 0.5 ? 'xMaxYMid slice' : 'xMidYMid slice'}
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`${uid}s`} x2="0" y2="1">
          <stop stopColor={palette.sky[0]} />
          <stop offset=".45" stopColor={palette.sky[1]} />
          <stop offset=".8" stopColor={palette.sky[2]} />
        </linearGradient>
      </defs>
      <rect width={w} height={h} fill={`url(#${uid}s)`} />
      <Art {...palette} w={w} h={h} f={w * focus} u={h / 600} uid={uid} />
    </svg>
  );
}
