'use client';

import { X } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { recordProgress, resumeAt } from '@/lib/history';
import { usePlayer } from '@/lib/player';
import { trackProgress } from '@/lib/progress';
import { useWatch } from '@/lib/watch';
import {
  CUED,
  ENDED,
  loadYoutubeApi,
  PAUSED,
  PLAYING,
  type YoutubePlayer as Player,
} from '@/lib/youtube-player';
import { showToast } from './toast';

const MAX_FAILURES = 3;

export function YoutubePlayer() {
  const open = useWatch((s) => s.queue.length > 0 || s.slot !== null);
  return open ? <OpenPlayer /> : null;
}

/**
 * The one YouTube player. Moving an iframe in the page would restart the video, so it always stays
 * here and is only positioned: over the watch page's slot, or small in the corner elsewhere.
 * YouTube's rules: at least 200×200 px, always visible, and nothing on top of it.
 */
function OpenPlayer() {
  const { queue, currentId, slot, close } = useWatch();
  const watching = usePathname() === '/watch';
  const audioPlaying = usePlayer((s) => s.playing);
  const frame = useRef<HTMLDivElement>(null);
  const [player, setPlayer] = useState<Player | null>(null);
  const box = useSlotBox(slot);
  const current = queue.find((song) => song.id === currentId);

  useEffect(() => {
    let created: Player | undefined;
    let closed = false;
    let failures = 0;
    loadYoutubeApi().then(
      (api) => {
        if (closed || !frame.current) return;
        useWatch.setState({ blocked: false });
        const target = document.createElement('div');
        frame.current.replaceChildren(target);
        const instance = new api.Player(target, {
          width: '100%',
          height: '100%',
          playerVars: { playsinline: 1, rel: 0, origin: window.location.origin },
          events: {
            onReady: () => !closed && setPlayer(instance),
            onStateChange: ({ data: state }) => {
              if (closed || state !== PLAYING) return;
              failures = 0;
              usePlayer.setState({ playing: false });
              const now = instance.getPlaylist()?.[instance.getPlaylistIndex()];
              if (now) follow(now);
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
      () => !closed && useWatch.setState({ blocked: true }),
    );
    return () => {
      closed = true;
      created?.destroy();
      setPlayer(null);
    };
  }, []);

  useEffect(() => {
    if (!player || !queue.length) return;
    const ids = queue.map((song) => song.id);
    player.loadPlaylist(ids, Math.max(0, ids.indexOf(useWatch.getState().currentId ?? '')));
  }, [player, queue]);

  // Keeps the watch history, and continues films and episodes where they were left.
  useEffect(() => {
    if (!player) return;
    const progress = trackProgress({
      resumeAt,
      seek: (seconds) => player.seekTo(seconds, true),
      save: recordProgress,
    });
    const timer = setInterval(() => {
      const state = player.getPlayerState();
      const id = player.getPlaylist()?.[player.getPlaylistIndex()];
      if (!id || ![PLAYING, PAUSED, ENDED].includes(state)) return;
      progress.update({
        id,
        long: useWatch.getState().queue.find((song) => song.id === id)?.kind !== 'song',
        time: player.getCurrentTime(),
        duration: player.getDuration(),
        playing: state === PLAYING,
      });
    }, 1000);
    const save = () => progress.flush();
    addEventListener('pagehide', save);
    return () => {
      clearInterval(timer);
      removeEventListener('pagehide', save);
      save();
    };
  }, [player]);

  // Somebody picked another song from the queue.
  useEffect(() => {
    const ids = player?.getPlaylist();
    if (!player || !ids || !currentId || ids[player.getPlaylistIndex()] === currentId) return;
    if (ids.includes(currentId)) player.playVideoAt(ids.indexOf(currentId));
  }, [player, currentId]);

  // Leaving the watch page keeps a running video; a paused or finished one closes.
  useEffect(() => {
    if (!watching && player && [PAUSED, ENDED, CUED].includes(player.getPlayerState())) close();
    // Only when the page changes: pausing the small player must not close it.
  }, [watching]);

  // Indie music and YouTube never play together.
  useEffect(() => {
    if (!audioPlaying) return;
    if (watching) player?.pauseVideo();
    else close();
  }, [audioPlaying, watching, player, close]);

  return (
    <>
      {/* Lets the page scroll far enough to see what the small player covers. */}
      {!slot && <div aria-hidden className="h-40" />}
      <section
        aria-label="Video player"
        style={slot ? box : undefined}
        className={
          slot
            ? 'absolute z-10 overflow-hidden bg-black md:rounded-xl'
            : 'fixed right-2 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-30 w-[356px] max-w-[calc(100vw-1rem)] overflow-hidden rounded-xl border border-line bg-raised shadow-2xl shadow-black md:right-5 md:bottom-5 md:w-[400px]'
        }
      >
        <div
          ref={frame}
          className={slot ? 'size-full' : 'h-[200px] w-full bg-black md:h-[225px]'}
        />
        {!slot && (
          <div className="flex items-center gap-1 pl-3">
            <Link
              href={`/watch?v=${currentId}`}
              aria-label={`Open video: ${current?.title}`}
              className="min-w-0 flex-1 truncate py-2.5 font-semibold hover:underline"
            >
              {current?.title}
            </Link>
            <button
              type="button"
              onClick={close}
              aria-label="Close video"
              className="grid size-11 shrink-0 place-items-center rounded-full hover:bg-lifted"
            >
              <X className="size-5" aria-hidden />
            </button>
          </div>
        )}
      </section>
    </>
  );
}

/** The player moved on to `id`: remember it, and update the address if the watch page shows it. */
function follow(id: string) {
  const { queue, play } = useWatch.getState();
  play(id);
  if (window.location.pathname !== '/watch') return;
  const shown = new URLSearchParams(window.location.search).get('v');
  // An address outside the queue is a new song that is still loading.
  if (shown !== id && queue.some((song) => song.id === shown)) {
    window.history.replaceState(null, '', `/watch?v=${id}`);
  }
}

/** Where the slot is on the page, kept up to date while the layout changes. */
function useSlotBox(slot: HTMLElement | null) {
  const [box, setBox] = useState({ top: 0, left: 0, width: 0, height: 0 });
  useLayoutEffect(() => {
    if (!slot) return;
    const measure = () => {
      const { top, left, width, height } = slot.getBoundingClientRect();
      setBox({ top: top + window.scrollY, left: left + window.scrollX, width, height });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(slot);
    observer.observe(document.body);
    return () => observer.disconnect();
  }, [slot]);
  return box;
}
