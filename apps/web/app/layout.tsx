import '@fontsource-variable/anek-latin/wdth.css';
import './globals.css';
import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { Navigation } from '@/components/navigation';
import { InstallWatcher } from '@/components/install-app';
import { NowPlaying } from '@/components/now-playing';
import { PlayerAudio } from '@/components/player-audio';
import { PlayerBar } from '@/components/player-bar';
import { Startup } from '@/components/startup';
import { Toast } from '@/components/toast';
import { YoutubePlayer } from '@/components/youtube-player';

const site = process.env.VERCEL_PROJECT_PRODUCTION_URL
  ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
  : 'http://localhost:4200';
const description = 'Bollywood songs, full movies and TV serials, free.';

export const metadata: Metadata = {
  // Share previews (WhatsApp, Telegram, X) need full image addresses.
  metadataBase: new URL(site),
  title: { default: 'AviXstream', template: '%s · AviXstream' },
  description,
  openGraph: {
    type: 'website',
    siteName: 'AviXstream',
    title: 'AviXstream',
    description,
    locale: 'en_IN',
  },
  twitter: { card: 'summary_large_image', title: 'AviXstream', description },
  applicationName: 'AviXstream',
  appleWebApp: { capable: true, title: 'AviXstream', statusBarStyle: 'black' },
};
export const viewport: Viewport = { themeColor: '#0b0b0f' };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:z-50 focus:bg-text focus:p-3 focus:text-ink"
        >
          Skip to content
        </a>
        <Startup>
          <Navigation />
          {/* Bottom padding leaves room for the player bar, plus the tab bar on phones. */}
          <main id="main" className="min-h-dvh overflow-x-clip pb-44 md:pl-52 md:pb-32">
            {children}
          </main>
          <PlayerBar />
          <NowPlaying />
          <Toast />
          <PlayerAudio />
          <YoutubePlayer />
          <InstallWatcher />
        </Startup>
      </body>
    </html>
  );
}
