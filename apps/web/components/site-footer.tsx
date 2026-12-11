import Link from 'next/link';

/** One quiet line at the bottom of every page. */
export function SiteFooter() {
  return (
    <footer className="gutter mt-20 pb-2 text-sm text-muted">
      <Link
        href="/connect"
        className="group inline-flex items-center gap-1.5 underline-offset-4 hover:text-text hover:underline"
      >
        Made by Avichal
        <span
          aria-hidden="true"
          className="inline-block transition-transform duration-300 group-hover:translate-x-1"
        >
          →
        </span>
      </Link>
    </footer>
  );
}
