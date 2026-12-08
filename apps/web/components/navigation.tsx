'use client';

import { Clapperboard, House, Library, Music2, Search, Tv, UserRound } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useSession } from '@/lib/session';

const items = [
  { href: '/', label: 'Home', Icon: House },
  { href: '/search', label: 'Search', Icon: Search },
  { href: '/music', label: 'Indie', Icon: Music2 },
  { href: '/movies', label: 'Movies', Icon: Clapperboard },
  { href: '/shows', label: 'Shows', Icon: Tv },
  { href: '/library', label: 'Library', Icon: Library },
  { href: '/profile', label: 'Profile', Icon: UserRound },
];

function Mark() {
  return (
    <svg viewBox="0 0 32 32" className="size-7" aria-hidden="true">
      <defs>
        <linearGradient id="mark" x2="1" y2=".3">
          <stop stopColor="var(--color-violet)" />
          <stop offset="1" stopColor="var(--color-coral)" />
        </linearGradient>
      </defs>
      <path d="M3 8h13a8 8 0 0 1 0 16H3v-5h13a3 3 0 0 0 0-6H3z" fill="url(#mark)" />
      <circle cx="27" cy="24" r="3" fill="var(--color-coral)" />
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
        StreamHub
      </Link>
      <ul className="grid grid-cols-7 md:block md:space-y-1">
        {items.map(({ href, label, Icon }) => (
          <li key={href}>
            <Link
              href={href}
              aria-current={isActive(href) ? 'page' : undefined}
              className="flex h-16 flex-col items-center justify-center gap-1 text-xs text-muted transition-colors hover:text-text aria-[current=page]:text-text md:h-11 md:flex-row md:justify-start md:gap-3.5 md:rounded-lg md:px-3 md:text-base md:aria-[current=page]:bg-raised md:aria-[current=page]:font-semibold"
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
