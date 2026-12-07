'use client';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { type ReactNode, useEffect, useState } from 'react';
import { useLibrary } from '@/lib/library';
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
    void useLibrary.persist.rehydrate();
    void restoreSession();
  }, []);
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}
