'use client';

import { ChevronDown } from 'lucide-react';
import { usePathname } from 'next/navigation';
import { useEffect, useRef } from 'react';
import { formatTime, usePlayer } from '@/lib/player';
import { getAlbum, getTrack } from '@/lib/sample-data';
import { Cover } from './cover';
import { LikeButton, SeekBar, Transport, useCurrent } from './player-controls';

/** Full-screen player. Its background takes its colour from the current cover. */
export function NowPlaying() {
  const ref = useRef<HTMLDialogElement>(null);
  const { open, setOpen, queue, index, jumpTo } = usePlayer();
  const current = useCurrent();
  const path = usePathname();

  useEffect(() => {
    if (open) ref.current?.showModal();
    else ref.current?.close();
    document.documentElement.style.overflow = open ? 'hidden' : '';
  }, [open]);
  useEffect(() => setOpen(false), [path, setOpen]);

  return (
    <dialog
      ref={ref}
      onClose={() => setOpen(false)}
      aria-label="Now playing"
      className="h-dvh max-h-none w-screen max-w-none overflow-y-auto bg-ink text-text"
      style={{
        backgroundImage: current
          ? `linear-gradient(color-mix(in oklab, ${current.album.colors[0]} 55%, #0b0b0f), #0b0b0f 75%)`
          : undefined,
      }}
    >
      {current && (
        <div className="mx-auto grid min-h-full max-w-6xl content-start gap-x-16 gap-y-8 px-5 pt-4 pb-10 md:grid-cols-2 md:px-10">
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="-ml-2 flex h-11 items-center gap-2 justify-self-start rounded-lg px-2 font-medium md:col-span-2"
          >
            <ChevronDown className="size-6" aria-hidden />
            Close player
          </button>
          <div className="mx-auto w-full max-w-[min(26rem,52dvh)] md:max-w-[min(30rem,52dvh)]">
            <Cover album={current.album} className="w-full rounded-lg" />
            <div className="mt-6 mb-3 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <h2 className="truncate text-2xl font-bold">{current.track.name}</h2>
                <p className="truncate text-text/75">{current.album.artist}</p>
              </div>
              <LikeButton trackId={current.track.id} name={current.track.name} />
            </div>
            <SeekBar />
            <div className="mt-3">
              <Transport large />
            </div>
            <p className="mt-5 text-center text-sm text-text/75">
              Design preview: sound arrives with real music.
            </p>
          </div>
          <div className="min-w-0">
            <h3 className="mb-3 text-xl font-bold">Queue</h3>
            <ol>
              {queue.map((id, i) => {
                const track = getTrack(id);
                const album = getAlbum(track.albumId);
                return (
                  <li key={id}>
                    <button
                      type="button"
                      onClick={() => jumpTo(i)}
                      aria-current={i === index ? 'true' : undefined}
                      className="-mx-2 flex w-[calc(100%+1rem)] items-center gap-3 rounded-lg p-2 text-left hover:bg-white/8 aria-[current]:bg-white/12"
                    >
                      <Cover album={album} className="size-11 rounded" />
                      <span className="min-w-0 flex-1 leading-snug">
                        <span className="block truncate font-medium">{track.name}</span>
                        <span className="block truncate text-sm text-text/70">{album.artist}</span>
                      </span>
                      <span className="text-sm text-text/70 tabular-nums">
                        {formatTime(track.seconds)}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ol>
          </div>
        </div>
      )}
    </dialog>
  );
}
