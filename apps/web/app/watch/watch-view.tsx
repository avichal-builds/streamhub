'use client';

import type { Song } from '@streamhub/shared';
import { Heart } from 'lucide-react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { SongRow } from '@/components/song-card';
import { showToast } from '@/components/toast';
import { useLibrary } from '@/lib/library';
import { usePlayer } from '@/lib/player';
import { ApiError } from '@/lib/session';
import { formatAge, formatViews, useSong } from '@/lib/songs';
import { loadYoutubeApi, PLAYING, type YoutubePlayer } from '@/lib/youtube-player';

const MAX_FAILURES = 3;

/**
 * Plays `?v=` and then the songs related to it. The queue is a normal YouTube playlist inside
 * YouTube's player; this page only follows along and keeps the address up to date.
 */
export function WatchView() {
  const id = useSearchParams().get('v') ?? '';
  const [queue, setQueue] = useState<Song[]>([]);
  const index = queue.findIndex((song) => song.id === id);
  const song = queue[index];
  const { data, error, refetch } = useSong(id, id !== '' && !song);

  const frame = useRef<HTMLDivElement>(null);
  const [player, setPlayer] = useState<YoutubePlayer | null>(null);
  const [blocked, setBlocked] = useState(false);

  // A song from outside the queue starts a new one.
  if (data && !song && data.song.id === id) setQueue([data.song, ...data.related]);

  useEffect(() => {
    usePlayer.setState({ playing: false });
    let created: YoutubePlayer | undefined;
    let closed = false;
    let failures = 0;
    loadYoutubeApi().then(
      (api) => {
        if (closed || !frame.current) return;
        const target = document.createElement('div');
        frame.current.replaceChildren(target);
        const instance = new api.Player(target, {
          width: '100%',
          height: '100%',
          playerVars: { playsinline: 1, rel: 0, origin: window.location.origin },
          events: {
            onReady: () => !closed && setPlayer(instance),
            onStateChange: ({ data: state }) => {
              if (closed) return;
              if (state === PLAYING) failures = 0;
              const now = instance.getPlaylist()?.[instance.getPlaylistIndex()];
              const shown = new URLSearchParams(window.location.search).get('v');
              if (state === PLAYING && now && now !== shown) {
                window.history.replaceState(null, '', `/watch?v=${now}`);
              }
            },
            onError: () => {
              if (closed) return;
              failures += 1;
              const last = instance.getPlaylistIndex() + 1 >= (instance.getPlaylist()?.length ?? 0);
              if (failures >= MAX_FAILURES || last) return;
              showToast('Skipped a video that can’t be played here');
              instance.nextVideo();
            },
          },
        });
        created = instance;
      },
      () => !closed && setBlocked(true),
    );
    return () => {
      closed = true;
      created?.destroy();
      setPlayer(null);
    };
  }, []);

  useEffect(() => {
    if (player && queue.length) player.loadPlaylist(queue.map((item) => item.id));
  }, [player, queue]);

  // Somebody picked another song from the queue.
  useEffect(() => {
    if (!player || index < 0) return;
    const ids = player.getPlaylist();
    if (ids?.includes(id) && ids[player.getPlaylistIndex()] !== id) {
      player.playVideoAt(ids.indexOf(id));
    }
  }, [player, id, index]);

  useEffect(() => {
    if (song) document.title = `${song.title} · StreamHub`;
  }, [song]);

  const missing = !id || (error instanceof ApiError && /NOT_FOUND|BAD_REQUEST/.test(error.code));
  if (missing) {
    return (
      <div className="px-4 pt-8 md:px-0">
        <h1 className="text-2xl font-bold">This video isn’t available</h1>
        <Link href="/" className="mt-3 inline-block underline underline-offset-4">
          Go to home
        </Link>
      </div>
    );
  }

  return (
    <div className="grid gap-x-7 gap-y-8 xl:grid-cols-[minmax(0,1fr)_25rem]">
      <div className="min-w-0">
        {/* YouTube does not allow anything on top of its player. */}
        <div
          ref={frame}
          className="aspect-video max-h-[75dvh] min-h-[200px] w-full overflow-hidden bg-black md:rounded-xl"
        />
        <div className="px-4 pt-4 md:px-0">
          {blocked && (
            <p role="alert" className="mb-3 text-coral">
              YouTube’s player can’t load. Check your connection or ad blocker, then reload.
            </p>
          )}
          {error && !song && (
            <p role="alert">
              This video can’t be loaded right now.{' '}
              <button type="button" onClick={() => void refetch()} className="underline">
                Try again
              </button>
            </p>
          )}
          {song && (
            <>
              <h1 className="text-xl leading-snug font-bold text-pretty md:text-2xl">
                {song.title}
              </h1>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                <p className="text-muted">
                  <span className="font-semibold text-text">{song.channel}</span> on YouTube
                  <br />
                  {formatViews(song.views)}, {formatAge(song.publishedAt)}
                </p>
                <SaveSong id={song.id} />
              </div>
            </>
          )}
        </div>
      </div>
      {song && (
        <section className="px-4 md:px-0">
          <h2 className="mb-4 text-xl font-bold">Up next</h2>
          <ul className="space-y-4">
            {queue.slice(index + 1).map((item) => (
              <li key={item.id}>
                <SongRow song={item} />
              </li>
            ))}
          </ul>
          {index === queue.length - 1 && <p className="text-muted">This is the last one.</p>}
        </section>
      )}
    </div>
  );
}

function SaveSong({ id }: { id: string }) {
  const saved = useLibrary((s) => s.songs.includes(id));
  const toggle = useLibrary((s) => s.toggleSong);
  return (
    <button
      type="button"
      aria-pressed={saved}
      onClick={() => toggle(id)}
      className="flex h-11 items-center gap-2 rounded-full bg-raised px-5 font-semibold hover:bg-lifted aria-pressed:text-coral"
    >
      <Heart className="size-5" fill={saved ? 'currentColor' : 'none'} aria-hidden />
      Like
    </button>
  );
}
