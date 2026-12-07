'use client';

import { ChevronDown } from 'lucide-react';
import { usePathname } from 'next/navigation';
import { useEffect, useRef } from 'react';
import { formatTime, useCurrentTrack, usePlayer } from '@/lib/player';
import { Artwork } from './artwork';
import { LikeButton, SeekBar, Transport } from './player-controls';

/** Full-screen player, lit by the current cover. */
export function NowPlaying() {
  const ref = useRef<HTMLDialogElement>(null);
  const { open, queue, index, jumpTo } = usePlayer();
  const track = useCurrentTrack();
  const path = usePathname();
  const close = () => usePlayer.setState({ open: false });

  useEffect(() => {
    if (open) ref.current?.showModal();
    else ref.current?.close();
    document.documentElement.style.overflow = open ? 'hidden' : '';
  }, [open]);
  useEffect(() => usePlayer.setState({ open: false }), [path]);

  return (
    <dialog
      ref={ref}
      onClose={close}
      aria-label="Now playing"
      className="h-dvh max-h-none w-screen max-w-none overflow-y-auto bg-ink text-text"
    >
      {track && (
        <>
          <div
            aria-hidden="true"
            className="pointer-events-none fixed inset-0 overflow-hidden opacity-40"
          >
            <Artwork track={track} className="size-full scale-125 blur-3xl" />
          </div>
          <div className="relative mx-auto grid min-h-full max-w-6xl content-start gap-x-16 gap-y-8 px-5 pt-4 pb-10 md:grid-cols-2 md:px-10">
            <button
              type="button"
              onClick={close}
              className="-ml-2 flex h-11 items-center gap-2 justify-self-start rounded-lg px-2 font-medium md:col-span-2"
            >
              <ChevronDown className="size-6" aria-hidden />
              Close player
            </button>
            <div className="mx-auto w-full max-w-[min(26rem,52dvh)] md:max-w-[min(30rem,52dvh)]">
              <Artwork track={track} className="w-full rounded-lg" />
              <div className="mt-6 mb-3 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="truncate text-2xl font-bold">{track.title}</h2>
                  <p className="truncate text-text/75">{track.artist}</p>
                </div>
                <LikeButton track={track} />
              </div>
              <SeekBar />
              <div className="mt-3">
                <Transport large />
              </div>
              <p className="mt-5 text-center text-sm text-text/75">
                © {track.artist}.{' '}
                <a
                  href={track.sourceUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="underline underline-offset-4"
                >
                  Listen on Audius
                </a>
              </p>
            </div>
            <div className="min-w-0">
              <h3 className="mb-3 text-xl font-bold">Queue</h3>
              <ol>
                {queue.map((item, i) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => jumpTo(i)}
                      aria-current={i === index ? 'true' : undefined}
                      className="-mx-2 flex w-[calc(100%+1rem)] items-center gap-3 rounded-lg p-2 text-left hover:bg-white/8 aria-[current]:bg-white/12"
                    >
                      <Artwork track={item} className="size-11 rounded" />
                      <span className="min-w-0 flex-1 leading-snug">
                        <span className="block truncate font-medium">{item.title}</span>
                        <span className="block truncate text-sm text-text/70">{item.artist}</span>
                      </span>
                      <span className="text-sm text-text/70 tabular-nums">
                        {formatTime(item.seconds)}
                      </span>
                    </button>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </>
      )}
    </dialog>
  );
}
