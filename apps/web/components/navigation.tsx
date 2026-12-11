'use client';

import {
  Clapperboard,
  Compass,
  Handshake,
  House,
  Library,
  Music2,
  Search,
  Tv,
  UserRound,
} from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useSession } from '@/lib/session';

const items = [
  { href: '/', label: 'Home', Icon: House },
  { href: '/search', label: 'Search', Icon: Search },
  { href: '/music', label: 'Indie', Icon: Music2 },
  { href: '/movies', label: 'Movies', Icon: Clapperboard },
  { href: '/shows', label: 'Shows', Icon: Tv },
  { href: '/explore', label: 'Explore', Icon: Compass },
  { href: '/library', label: 'Library', Icon: Library },
  { href: '/profile', label: 'Profile', Icon: UserRound },
  { href: '/connect', label: 'Connect', Icon: Handshake },
];

/** An A with an S across it, on the brand gradient. */
function Mark() {
  const s = 'M65 45c-5-7-24-8-27 1-3 9 26 6 24 16-2 9-22 9-29 2';
  return (
    <svg viewBox="0 0 100 100" className="size-7" aria-hidden="true">
      <defs>
        <linearGradient id="mark" gradientUnits="userSpaceOnUse" x2="100" y2="100">
          <stop stopColor="var(--color-violet)" />
          <stop offset="1" stopColor="var(--color-coral)" />
        </linearGradient>
      </defs>
      <rect width="100" height="100" rx="24" fill="url(#mark)" />
      <path
        d="M21 81 46 20h8l25 61"
        fill="none"
        stroke="var(--color-ink)"
        strokeWidth="11"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      {/* The wide gradient line lets the S pass over the legs of the A. */}
      <path d={s} fill="none" stroke="url(#mark)" strokeWidth="17" strokeLinecap="round" />
      <path d={s} fill="none" stroke="var(--color-text)" strokeWidth="8.5" strokeLinecap="round" />
    </svg>
  );
}

/** Left rail on wide screens, bottom tabs on phones. */
export function Navigation() {
  const path = usePathname();
  const guest = useSession((s) => s.status === 'guest');
  const isActive = (href: string) =>
    href === '/'
      ? path === '/' || path === '/watch'
      : path.startsWith(href) || (href === '/library' && path === '/history');
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-ink pb-[env(safe-area-inset-bottom)] md:inset-y-0 md:right-auto md:w-52 md:border-t-0 md:border-r md:px-3 md:pt-6"
    >
      <Link
        href="/"
        className="mb-8 hidden items-center gap-2.5 px-3 text-xl font-bold [font-stretch:112%] md:flex"
      >
        <Mark />
        AviStream
      </Link>
      <ul className="grid grid-cols-9 md:block md:space-y-1">
        {items.map(({ href, label, Icon }) => (
          <li key={href}>
            <Link
              href={href}
              aria-current={isActive(href) ? 'page' : undefined}
              className="flex h-16 flex-col items-center justify-center gap-1 text-[10px] text-muted min-[400px]:text-xs transition-colors hover:text-text aria-[current=page]:text-text md:h-11 md:flex-row md:justify-start md:gap-3.5 md:rounded-lg md:px-3 md:text-base md:aria-[current=page]:bg-raised md:aria-[current=page]:font-semibold"
            >
              <Icon className="size-5" strokeWidth={isActive(href) ? 2.4 : 1.8} aria-hidden />
              {label}
            </Link>
          </li>
        ))}
      </ul>
      {guest && (
        <Link
          href="/login"
          className="mx-3 mt-6 hidden h-11 items-center justify-center rounded-full bg-text font-semibold text-ink hover:bg-white md:flex"
        >
          Sign in
        </Link>
      )}
    </nav>
  );
}
