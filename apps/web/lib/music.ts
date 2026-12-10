import type { MusicGenre, Track } from '@streamhub/shared';
import { useQuery } from '@tanstack/react-query';

async function load(path: string, signal: AbortSignal): Promise<Track[]> {
  const res = await fetch(`/api/v1/music/${path}`, { signal });
  if (!res.ok) throw new Error(`Music request failed: ${res.status}`);
  return ((await res.json()) as { tracks: Track[] }).tracks;
}

export const useTrending = (genre?: MusicGenre) =>
  useQuery({
    queryKey: ['trending', genre ?? 'all'],
    queryFn: ({ signal }) =>
      load(`trending${genre ? `?genre=${encodeURIComponent(genre)}` : ''}`, signal),
  });

/** Waits for two characters, the minimum the API accepts. */
export const useTrackSearch = (text: string) =>
  useQuery({
    queryKey: ['track-search', text],
    queryFn: ({ signal }) => load(`search?q=${encodeURIComponent(text)}`, signal),
    enabled: text.length >= 2,
  });

export const useDesi = () =>
  useQuery({
    queryKey: ['desi'],
    queryFn: ({ signal }) => load('desi', signal),
    staleTime: 30 * 60_000,
  });
