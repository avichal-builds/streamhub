'use client';

import { Heart, Pause, Play, Repeat, Repeat1, Shuffle, SkipBack, SkipForward } from 'lucide-react';
import type { CSSProperties } from 'react';
import { useLibrary } from '@/lib/library';
import { formatTime, usePlayer } from '@/lib/player';
import { getAlbum, getTrack } from '@/lib/sample-data';

const icon =
  'grid size-11 place-items-center rounded-full text-muted transition-colors hover:text-text aria-pressed:text-coral';

export function useCurrent() {
  const id = usePlayer((s) => s.queue[s.index]);
  if (!id) return null;
  const track = getTrack(id);
  return { track, album: getAlbum(track.albumId) };
}

export function PlayPause({ large = false }: { large?: boolean }) {
  const { playing, toggle } = usePlayer();
  const Icon = playing ? Pause : Play;
  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={playing ? 'Pause' : 'Play'}
      className={`grid shrink-0 place-items-center rounded-full bg-play text-ink transition-transform active:scale-95 ${large ? 'size-16' : 'size-11'}`}
    >
      <Icon className={large ? 'size-7' : 'size-5'} fill="currentColor" aria-hidden />
    </button>
  );
}

export function Transport({ large = false }: { large?: boolean }) {
  const { shuffle, repeat, toggleShuffle, cycleRepeat, next, previous } = usePlayer();
  const RepeatIcon = repeat === 'one' ? Repeat1 : Repeat;
  return (
    <div className={`flex items-center justify-center ${large ? 'gap-3' : 'gap-1'}`}>
      <button
        type="button"
        className={icon}
        aria-label="Shuffle"
        aria-pressed={shuffle}
        onClick={toggleShuffle}
      >
        <Shuffle className="size-5" aria-hidden />
      </button>
      <button type="button" className={icon} aria-label="Previous" onClick={previous}>
        <SkipBack className="size-5" fill="currentColor" aria-hidden />
      </button>
      <PlayPause large={large} />
      <button type="button" className={icon} aria-label="Next" onClick={next}>
        <SkipForward className="size-5" fill="currentColor" aria-hidden />
      </button>
      <button
        type="button"
        className={icon}
        aria-label={`Repeat: ${repeat}`}
        aria-pressed={repeat !== 'off'}
        onClick={cycleRepeat}
      >
        <RepeatIcon className="size-5" aria-hidden />
      </button>
    </div>
  );
}

export function SeekBar() {
  const current = useCurrent();
  const { position, seek } = usePlayer();
  if (!current) return null;
  const total = current.track.seconds;
  return (
    <div className="flex items-center gap-3 text-sm text-muted tabular-nums">
      <span className="w-9 text-right">{formatTime(position)}</span>
      <input
        type="range"
        className="seek"
        min={0}
        max={total}
        value={position}
        onChange={(e) => seek(Number(e.target.value))}
        aria-label="Seek"
        aria-valuetext={`${formatTime(position)} of ${formatTime(total)}`}
        style={{ '--done': `${(position / total) * 100}%` } as CSSProperties}
      />
      <span className="w-9">{formatTime(total)}</span>
    </div>
  );
}

export function LikeButton({ trackId, name }: { trackId: string; name: string }) {
  const liked = useLibrary((s) => s.liked.includes(trackId));
  const toggle = useLibrary((s) => s.toggleLiked);
  return (
    <button
      type="button"
      className={icon}
      aria-label={`Like ${name}`}
      aria-pressed={liked}
      onClick={() => toggle(trackId)}
    >
      <Heart className="size-5" fill={liked ? 'currentColor' : 'none'} aria-hidden />
    </button>
  );
}
