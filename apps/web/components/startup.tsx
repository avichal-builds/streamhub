'use client';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { type ReactNode, useEffect, useState } from 'react';
import { startHistory } from '@/lib/history';
import { startLibrary } from '@/lib/library';
import { restoreSession } from '@/lib/session';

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
    return () => stops.forEach((stop) => stop());
  }, []);
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}
