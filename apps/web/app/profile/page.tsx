import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = { title: 'Profile' };

export default function ProfilePage() {
  return (
    <div className="gutter pt-8 md:pt-12">
      <h1 className="display text-5xl md:text-6xl">Profile</h1>
      <p className="mt-8 max-w-[52ch] text-xl text-pretty">
        Accounts are coming next. Until then, your watchlist and liked songs are saved in this
        browser only.
      </p>
      <Link
        href="/library"
        className="mt-7 inline-flex h-12 items-center rounded-full bg-text px-6 font-semibold text-ink hover:bg-white"
      >
        Open library
      </Link>
      <p className="mt-12 max-w-[60ch] text-muted">
        This is a design preview. Every title, artist and channel shown is fictional.
      </p>
    </div>
  );
}
