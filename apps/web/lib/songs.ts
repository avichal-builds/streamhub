import type { Show, Song, SongSearchResult, SongSection } from '@streamhub/shared';
import { useQuery } from '@tanstack/react-query';
import { ApiError, sendSignedIn } from './session';

async function load<T>(path: string, signal?: AbortSignal): Promise<T> {
  const res = await fetch(`/api/v1/songs${path}`, { signal });
  const body = await res.json().catch(() => null);
  if (res.ok && body) return body as T;
  throw new ApiError(body?.error?.message ?? 'Songs request failed', body?.error?.code ?? 'ERROR');
}

export const useSections = (page: 'home' | 'movies' | 'explore') =>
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
      load<{ song: Song; related: Song[]; show?: Show }>(`/${encodeURIComponent(id)}`, signal),
    enabled,
  });

export const useSongsById = (ids: string[]) =>
  useQuery({
    queryKey: ['songs', ids],
    queryFn: async ({ signal }) => {
      // The API looks up at most 200 at a time.
      const parts = Array.from({ length: Math.ceil(ids.length / 200) }, (_, i) =>
        load<{ songs: Song[] }>(`?ids=${ids.slice(i * 200, (i + 1) * 200).join(',')}`, signal),
      );
      return (await Promise.all(parts)).flatMap((part) => part.songs);
    },
    placeholderData: (previous) => previous,
    enabled: ids.length > 0,
  });

/** Searches all of YouTube. Needs an account. */
export async function searchYoutube(text: string): Promise<Song[]> {
  const path = `/songs/youtube-search?q=${encodeURIComponent(text)}`;
  return (await sendSignedIn<{ songs: Song[] }>('GET', path)).songs;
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

/** "Kesariya - Brahmastra | Ranbir Kapoor | Pritam" → ["Kesariya - Brahmastra", "Ranbir Kapoor · Pritam"] */
export function splitTitle(title: string): [main: string, rest: string] {
  const [main = title, ...rest] = title.split(/\s*[|｜]\s*/).filter(Boolean);
  return [main, rest.slice(0, 3).join(' · ')];
}
