'use client';

import type { Song } from '@streamhub/shared';
import { Play, X } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { PlaylistForm } from '@/components/playlist-form';
import { SongRow } from '@/components/song-card';
import { YoutubeNote } from '@/components/youtube-note';
import {
  deletePlaylist,
  loadAccount,
  renamePlaylist,
  setInPlaylist,
  useLibrary,
} from '@/lib/library';
import { useSession } from '@/lib/session';
import { useSongsById } from '@/lib/songs';
import { useWatch } from '@/lib/watch';
import { countVideos } from '../library-view';

const quiet = 'h-11 rounded-full bg-raised px-5 font-semibold hover:bg-lifted';

export function PlaylistView({ id }: { id: string }) {
  const router = useRouter();
  const session = useSession((s) => s.status);
  const { playlists, owner, status } = useLibrary();
  const playlist = playlists.find((p) => p.id === id);
  const ids = playlist?.songs ?? [];
  const { data, isError, refetch } = useSongsById(ids);
  const [panel, setPanel] = useState<'rename' | 'delete' | null>(null);

  if (!playlist) {
    if (session === 'loading' || status === 'loading') {
      return <div className="h-32" aria-busy="true" />;
    }
    return (
      <>
        <h1 className="text-2xl font-bold">
          {!owner
            ? 'Sign in to see this playlist'
            : status === 'error'
              ? 'This playlist can’t be loaded right now'
              : 'This playlist doesn’t exist'}
        </h1>
        {owner && status === 'error' ? (
          <button type="button" onClick={() => void loadAccount(owner)} className={`mt-4 ${quiet}`}>
            Try again
          </button>
        ) : (
          <Link
            href={owner ? '/library' : '/login'}
            className="mt-3 inline-block underline underline-offset-4"
          >
            {owner ? 'Go to library' : 'Sign in'}
          </Link>
        )}
      </>
    );
  }

  // While a change loads, `data` is still the previous list.
  const songs = ids.flatMap((songId) => data?.find((song) => song.id === songId) ?? []);
  const missing = data && songs.length < ids.length ? ids.length - songs.length : 0;
  const play = (song: Song) => {
    useWatch.getState().start(songs, song.id);
    router.push(`/watch?v=${song.id}`);
  };

  return (
    <>
      <Link href="/library" className="text-muted hover:text-text">
        Library
      </Link>
      <h1 className="display mt-2 text-4xl break-words md:text-5xl">{playlist.name}</h1>
      <p className="mt-3 text-muted">{countVideos(ids)}</p>
      <div className="mt-6 flex flex-wrap gap-3">
        {songs[0] && (
          <button
            type="button"
            onClick={() => play(songs[0]!)}
            className="flex h-11 items-center gap-2 rounded-full bg-play px-6 font-semibold text-ink"
          >
            <Play className="size-5" fill="currentColor" aria-hidden />
            Play all
          </button>
        )}
        <button
          type="button"
          aria-expanded={panel === 'rename'}
          onClick={() => setPanel(panel === 'rename' ? null : 'rename')}
          className={quiet}
        >
          Rename
        </button>
        <button
          type="button"
          aria-expanded={panel === 'delete'}
          onClick={() => setPanel(panel === 'delete' ? null : 'delete')}
          className={quiet}
        >
          Delete
        </button>
      </div>
      {panel === 'rename' && (
        <div className="mt-5">
          <PlaylistForm
            label="New name"
            action="Save"
            initial={playlist.name}
            autoFocus
            onSave={(name) => {
              renamePlaylist(id, name);
              setPanel(null);
              return true;
            }}
          />
        </div>
      )}
      {panel === 'delete' && (
        <div role="alert" className="mt-5 flex flex-wrap items-center gap-3">
          <p>Delete “{playlist.name}”? This can’t be undone.</p>
          <button
            type="button"
            onClick={() => {
              router.replace('/library');
              deletePlaylist(id);
            }}
            className="h-11 rounded-full bg-coral px-5 font-semibold text-ink"
          >
            Delete playlist
          </button>
        </div>
      )}
      {isError && (
        <p role="alert" className="mt-8">
          These videos can’t be loaded right now.{' '}
          <button type="button" onClick={() => void refetch()} className="underline">
            Try again
          </button>
        </p>
      )}
      {ids.length === 0 && (
        <p className="mt-8 text-lg text-muted">
          This playlist is empty. Open a song or movie and tap Playlist to add it.
        </p>
      )}
      <ul className="mt-8 max-w-3xl space-y-4">
        {songs.map((song) => (
          <li key={song.id} className="flex items-start gap-2">
            <div className="min-w-0 flex-1">
              <SongRow song={song} onPlay={() => play(song)} />
            </div>
            <button
              type="button"
              aria-label={`Remove ${song.title}`}
              onClick={() => setInPlaylist(id, song.id, false)}
              className="grid size-11 shrink-0 place-items-center rounded-full text-muted hover:bg-raised hover:text-text"
            >
              <X className="size-5" aria-hidden />
            </button>
          </li>
        ))}
      </ul>
      {missing > 0 && (
        <p className="mt-6 text-muted">
          {missing === 1 ? '1 video is' : `${missing} videos are`} not available at the moment.
        </p>
      )}
      {ids.length > 0 && <YoutubeNote />}
    </>
  );
}
