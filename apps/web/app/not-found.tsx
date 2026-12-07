import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="gutter pt-24">
      <h1 className="display text-5xl">This page doesn’t exist</h1>
      <Link
        href="/"
        className="mt-8 inline-flex h-12 items-center rounded-full bg-text px-6 font-semibold text-ink"
      >
        Go to Home
      </Link>
    </div>
  );
}
