'use client';

import { Heart, ListPlus } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { PlaylistForm } from '@/components/playlist-form';
import { createPlaylist, setInPlaylist, toggleSong, useLibrary } from '@/lib/library';

const button =
  'flex h-11 items-center gap-2 rounded-full bg-raised px-5 font-semibold hover:bg-lifted';

/** Like, and a playlist chooser that opens in the page: nothing may cover YouTube's player. */
export function SaveButtons({ id }: { id: string }) {
  const liked = useLibrary((s) => s.songs.includes(id));
  const { playlists, owner } = useLibrary();
  const [open, setOpen] = useState(false);
  const saved = playlists.some((playlist) => playlist.songs.includes(id));
  return (
    <>
      <div className="flex gap-2">
        <button
          type="button"
          aria-pressed={liked}
          onClick={() => toggleSong(id)}
          className={`${button} aria-pressed:text-coral`}
        >
          <Heart
            key={String(liked)}
            className={`size-5 ${liked ? 'pop' : ''}`}
            fill={liked ? 'currentColor' : 'none'}
            aria-hidden
          />
          Like
        </button>
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
          className={`${button} ${saved ? 'text-coral' : ''}`}
        >
          <ListPlus className="size-5" aria-hidden />
          Playlist
        </button>
      </div>
      {open && (
        <div className="w-full rounded-xl bg-raised p-5">
          {owner ? (
            <>
              {playlists.length > 0 && (
                <ul className="-mx-2 mb-5 max-h-72 overflow-y-auto">
                  {playlists.map((playlist) => (
                    <li key={playlist.id}>
                      <label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg px-2 hover:bg-lifted">
                        <input
                          type="checkbox"
                          className="size-5 shrink-0 accent-coral"
                          checked={playlist.songs.includes(id)}
                          onChange={(event) => setInPlaylist(playlist.id, id, event.target.checked)}
                        />
                        <span className="min-w-0 flex-1 truncate">{playlist.name}</span>
                        <span className="text-sm text-muted tabular-nums">
                          {playlist.songs.length}
                        </span>
                      </label>
                    </li>
                  ))}
                </ul>
              )}
              <PlaylistForm
                label="New playlist with this video"
                action="Create"
                onSave={(name) => createPlaylist(name, id)}
              />
            </>
          ) : (
            <p>
              <Link href="/login" className="font-semibold underline underline-offset-4">
                Sign in
              </Link>{' '}
              to make playlists.
            </p>
          )}
        </div>
      )}
    </>
  );
}
