import type { ShowPage, ShowSection, Song } from '@streamhub/shared';
import { useQuery } from '@tanstack/react-query';
import { send, sendSignedIn } from './session';

export const useShows = () =>
  useQuery({
    queryKey: ['shows'],
    queryFn: () => send<{ sections: ShowSection[] }>('GET', '/shows'),
    select: (data) => data.sections,
  });

export const useShow = (key: string, season: number, page: number) =>
  useQuery({
    queryKey: ['show', key, season, page],
    queryFn: () => send<ShowPage>('GET', `/shows/${key}?season=${season}&page=${page}`),
    placeholderData: (previous) => (previous?.show.key === key ? previous : undefined),
  });

/** The episode to go on with. Always asked again, because watching changes it. */
export const useResume = (key: string, user: string | undefined) =>
  useQuery({
    queryKey: ['resume', key, user],
    queryFn: () => sendSignedIn<{ episode: Song | null }>('GET', `/shows/${key}/resume`),
    select: (data) => data.episode,
    enabled: user !== undefined,
    staleTime: 0,
  });
