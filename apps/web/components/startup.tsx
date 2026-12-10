'use client';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { type ReactNode, useEffect, useState } from 'react';
import { startHistory } from '@/lib/history';
import { startLibrary } from '@/lib/library';
import { restoreSession, useSession } from '@/lib/session';
import { showToast } from './toast';

/** Provides data fetching and loads the saved library and session once. */
export function Startup({ children }: { children: ReactNode }) {
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: { staleTime: 10 * 60_000, retry: 1, refetchOnWindowFocus: false },
        },
      }),
  );
  useEffect(() => {
    const stops = [startLibrary(), startHistory()];
    void restoreSession();
    // Free hosting sleeps when nobody visits. The repeat keeps the message on screen.
    const waking = setInterval(() => {
      if (useSession.getState().status !== 'loading') clearInterval(waking);
      else showToast('Waking up AviXstream. This can take a minute.');
    }, 3000);
    return () => {
      clearInterval(waking);
      stops.forEach((stop) => stop());
    };
  }, []);
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}
