import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Terms and privacy' };
const link = 'underline underline-offset-4';
const heading = 'mt-9 mb-2 text-2xl font-bold';

export default function PrivacyPage() {
  return (
    <div className="gutter max-w-[75ch] pt-8 text-lg md:pt-12">
      <h1 className="display text-5xl">Terms and privacy</h1>
      <h2 className={heading}>YouTube</h2>
      <p>
        AviXstream uses YouTube API Services to list songs and films and plays them in YouTube’s own
        player. By using AviXstream you agree to the{' '}
        <a href="https://www.youtube.com/t/terms" className={link}>
          YouTube Terms of Service
        </a>
        . When you open one, YouTube receives your IP address and may set cookies and show ads, as
        described in the{' '}
        <a href="https://policies.google.com/privacy" className={link}>
          Google Privacy Policy
        </a>
        . AviXstream has no access to your YouTube or Google account.
      </p>
      <h2 className={heading}>Audius</h2>
      <p>
        Indie music streams straight from Audius and its image servers, which receive your IP
        address. Each song belongs to its artist.
      </p>
      <h2 className={heading}>What AviXstream keeps</h2>
      <p>
        If you create an account: your name, your email address and a scrambled (hashed) password.
        For each sign-in we also keep a session record. Sign-in uses two cookies that are needed for
        it to work. Your likes, playlists and watch history (including where you stopped in a movie)
        are saved in your account. You can clear the history at any time. Without an account, likes
        stay in your browser, and move to your account when you sign in. AviXstream itself shows no
        ads, and does not sell your data.
      </p>
      <h2 className={heading}>What you search</h2>
      <p>
        Searches go to the AviXstream server. Indie music searches are passed on to Audius, and
        “Search all of YouTube” passes your words on to YouTube, both without your name or account.
      </p>
    </div>
  );
}
