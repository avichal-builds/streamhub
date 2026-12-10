import Link from 'next/link';

const link = 'underline underline-offset-4 hover:text-text';

/** Source and terms, required wherever YouTube content is shown. */
export function YoutubeNote() {
  return (
    <p className="mt-14 max-w-[70ch] text-sm text-muted">
      These videos are on YouTube and play in YouTube’s own player.{' '}
      <a href="https://www.youtube.com/t/terms" target="_blank" rel="noopener" className={link}>
        YouTube Terms
      </a>
      ,{' '}
      <a href="https://policies.google.com/privacy" target="_blank" rel="noopener" className={link}>
        Google Privacy Policy
      </a>
      ,{' '}
      <Link href="/privacy" className={link}>
        AviXstream terms and privacy
      </Link>
    </p>
  );
}
