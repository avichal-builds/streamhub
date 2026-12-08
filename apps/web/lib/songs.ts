import type { Song, SongSearchResult, SongSection } from '@streamhub/shared';
import { useQuery } from '@tanstack/react-query';
import { ApiError, restoreSession } from './session';

async function load<T>(path: string, signal?: AbortSignal): Promise<T> {
  const res = await fetch(`/api/v1/songs${path}`, { signal });
  const body = await res.json().catch(() => null);
  if (res.ok && body) return body as T;
  throw new ApiError(body?.error?.message ?? 'Songs request failed', body?.error?.code ?? 'ERROR');
}

export const useSections = (page: 'home' | 'movies') =>
  useQuery({
    queryKey: ['sections', page],
    queryFn: ({ signal }) => load<{ sections: SongSection[] }>(`/${page}`, signal),
    select: (data) => data.sections,
  });

/** Waits for two characters, the minimum the API accepts. */
export const useSongSearch = (text: string) =>
  useQuery({
    queryKey: ['song-search', text],
    queryFn: ({ signal }) =>
      load<SongSearchResult>(`/search?q=${encodeURIComponent(text)}`, signal),
    enabled: text.length >= 2,
  });

export const useSuggestions = (text: string, enabled: boolean) =>
  useQuery({
    queryKey: ['suggest', text],
    queryFn: ({ signal }) =>
      load<{ terms: string[] }>(`/suggest?q=${encodeURIComponent(text)}`, signal),
    select: (data) => data.terms,
    placeholderData: (previous) => previous,
    enabled: enabled && text !== '',
  });

export const useSong = (id: string, enabled: boolean) =>
  useQuery({
    queryKey: ['song', id],
    queryFn: ({ signal }) =>
      load<{ song: Song; related: Song[] }>(`/${encodeURIComponent(id)}`, signal),
    enabled,
  });

export const useSongsById = (ids: string[]) =>
  useQuery({
    queryKey: ['songs', ids],
    queryFn: ({ signal }) => load<{ songs: Song[] }>(`?ids=${ids.join(',')}`, signal),
    select: (data) => data.songs,
    placeholderData: (previous) => previous,
    enabled: ids.length > 0,
  });

/** Searches all of YouTube. Needs an account, so an expired session is renewed once. */
export async function searchYoutube(text: string): Promise<Song[]> {
  const path = `/youtube-search?q=${encodeURIComponent(text)}`;
  try {
    return (await load<{ songs: Song[] }>(path)).songs;
  } catch (error) {
    if (!(error instanceof ApiError) || error.code !== 'UNAUTHORIZED') throw error;
    await restoreSession();
    return (await load<{ songs: Song[] }>(path)).songs;
  }
}

const compact = new Intl.NumberFormat('en-IN', { notation: 'compact', maximumFractionDigits: 1 });
/** 12500000 → "1.3Cr views" */
export const formatViews = (views: number) => `${compact.format(views)} views`;

const relative = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });
export function formatAge(iso: string): string {
  const days = Math.floor((Date.now() - Date.parse(iso)) / 86_400_000);
  if (days < 1) return 'today';
  if (days < 30) return relative.format(-days, 'day');
  if (days < 365) return relative.format(-Math.floor(days / 30), 'month');
  return relative.format(-Math.floor(days / 365), 'year');
}
