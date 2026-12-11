'use client';

import type { Song } from '@streamhub/shared';
import { History } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { TrackList } from '@/components/cards';
import { Pattern } from '@/components/pattern';
import { PlaylistForm } from '@/components/playlist-form';
import { SongCard, songGrid } from '@/components/song-card';
import { YoutubeNote } from '@/components/youtube-note';
import { createPlaylist, loadAccount, useLibrary } from '@/lib/library';
import { useSession } from '@/lib/session';
import { useSongsById } from '@/lib/songs';

const heading = 'mt-10 mb-4 text-2xl font-bold';
const link = 'font-semibold text-text underline underline-offset-4';

export function LibraryView() {
  const { tracks, songs: ids, playlists, owner, status } = useLibrary();
  const session = useSession((s) => s.status);
  const { data, isError } = useSongsById(ids);
  const saved = data?.filter((item) => ids.includes(item.id)) ?? [];
  const list = (title: string, items: Song[]) =>
    ids.length > 0 &&
    items.length > 0 && (
      <section>
        <h2 className={heading}>{title}</h2>
        <ul className={songGrid}>
          {items.map((item) => (
            <li key={item.id}>
              <SongCard song={item} />
            </li>
          ))}
        </ul>
      </section>
    );
  if (owner && status === 'error') {
    return (
      <p role="alert" className="mt-10 text-lg">
        Your library can’t be loaded right now.{' '}
        <button type="button" onClick={() => void loadAccount(owner)} className="underline">
          Try again
        </button>
      </p>
    );
  }
  return (
    <>
      {owner && (
        <Link
          href="/history"
          className="mt-6 inline-flex h-11 items-center gap-2 rounded-full bg-raised px-5 font-semibold hover:bg-lifted"
        >
          <History className="size-5" aria-hidden />
          History
        </Link>
      )}
      {!owner && session !== 'loading' && (
        <p className="mt-4 text-lg text-muted">
          <Link href="/login" className={link}>
            Sign in
          </Link>{' '}
          to make playlists and see your likes on every device.
        </p>
      )}
      {owner && (status === 'ready' || playlists.length > 0) && <Playlists />}
      {isError && (
        <p role="alert" className="mt-10 text-lg">
          Your liked videos can’t be loaded right now.
        </p>
      )}
      {status === 'ready' && session !== 'loading' && ids.length + tracks.length === 0 && (
        <p className="mt-10 text-lg text-muted">
          Open a song or movie from{' '}
          <Link href="/" className={link}>
            home
          </Link>{' '}
          and tap Like to keep it here.
        </p>
      )}
      {list(
        'Liked songs',
        saved.filter((item) => item.kind === 'song'),
      )}
      {list(
        'Liked movies',
        saved.filter((item) => item.kind === 'movie'),
      )}
      {list(
        'Liked episodes',
        saved.filter((item) => item.kind === 'episode'),
      )}
      {list(
        'Liked podcasts',
        saved.filter((item) => item.kind === 'podcast'),
      )}
      {list(
        'Liked videos',
        saved.filter((item) => item.kind === 'video'),
      )}
      {tracks.length > 0 && (
        <section>
          <h2 className={heading}>Liked indie music</h2>
          <TrackList tracks={tracks} />
        </section>
      )}
      {(ids.length > 0 || playlists.length > 0) && <YoutubeNote />}
    </>
  );
}

function Playlists() {
  const playlists = useLibrary((s) => s.playlists);
  const [adding, setAdding] = useState(false);
  const { data: covers } = useSongsById(playlists.flatMap((p) => p.songs.slice(0, 1)));
  return (
    <section>
      <div className="mt-10 mb-4 flex items-center justify-between gap-4">
        <h2 className="text-2xl font-bold">Playlists</h2>
        <button
          type="button"
          aria-expanded={adding}
          onClick={() => setAdding(!adding)}
          className="h-11 rounded-full bg-raised px-5 font-semibold hover:bg-lifted"
        >
          New playlist
        </button>
      </div>
      {adding && (
        <div className="mb-6">
          <PlaylistForm
            label="Playlist name"
            action="Create"
            autoFocus
            onSave={async (name) => {
              const created = await createPlaylist(name);
              if (created) setAdding(false);
              return created;
            }}
          />
        </div>
      )}
      {playlists.length === 0 && !adding && <p className="text-lg text-muted">No playlists yet.</p>}
      <ul className={songGrid}>
        {playlists.map((playlist) => {
          const cover = covers?.find((song) => song.id === playlist.songs[0]);
          return (
            <li key={playlist.id}>
              <Link href={`/library/${playlist.id}`} className="group block">
                <span className="block aspect-video overflow-hidden rounded-lg bg-raised">
                  {cover ? (
                    <img
                      src={cover.thumbnailLarge ?? cover.thumbnail}
                      alt=""
                      className="size-full object-cover"
                    />
                  ) : (
                    <Pattern
                      seed={parseInt(playlist.id.slice(-4), 16)}
                      className="mx-auto h-full"
                    />
                  )}
                </span>
                <span className="mt-2.5 block truncate font-semibold group-hover:underline">
                  {playlist.name}
                </span>
                <span className="block text-sm text-muted">{countVideos(playlist.songs)}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export const countVideos = (songs: string[]) =>
  `${songs.length} ${songs.length === 1 ? 'video' : 'videos'}`;
