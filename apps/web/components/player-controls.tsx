'use client';

import {
  Heart,
  LoaderCircle,
  Pause,
  Play,
  Repeat,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { Track } from '@streamhub/shared';
import type { CSSProperties } from 'react';
import { useLibrary } from '@/lib/library';
import { formatTime, useCurrentTrack, usePlayer } from '@/lib/player';

const icon =
  'grid size-11 place-items-center rounded-full text-muted transition-colors hover:text-text aria-pressed:text-coral';

export function PlayPause({ large = false }: { large?: boolean }) {
  const { playing, buffering, toggle } = usePlayer();
  const loading = playing && buffering;
  const Icon = loading ? LoaderCircle : playing ? Pause : Play;
  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={playing ? 'Pause' : 'Play'}
      className={`grid shrink-0 place-items-center rounded-full bg-play text-ink transition-transform active:scale-95 ${large ? 'size-16' : 'size-11'}`}
    >
      <Icon
        className={`${large ? 'size-7' : 'size-5'} ${loading ? 'animate-spin' : ''}`}
        fill={loading ? 'none' : 'currentColor'}
        aria-hidden
      />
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
  const track = useCurrentTrack();
  const { position, seek } = usePlayer();
  if (!track) return null;
  const total = track.seconds;
  return (
    <div className="flex items-center gap-3 text-sm text-muted tabular-nums">
      <span className="w-9 text-right">{formatTime(position)}</span>
      <input
        type="range"
        className="seek"
        min={0}
        max={total}
        value={Math.floor(position)}
        onChange={(e) => seek(Number(e.target.value))}
        aria-label="Seek"
        aria-valuetext={`${formatTime(position)} of ${formatTime(total)}`}
        style={{ '--done': `${Math.min(position / total, 1) * 100}%` } as CSSProperties}
      />
      <span className="w-9">{formatTime(total)}</span>
    </div>
  );
}

export function LikeButton({ track }: { track: Track }) {
  const liked = useLibrary((s) => s.liked.some((t) => t.id === track.id));
  const toggle = useLibrary((s) => s.toggleLiked);
  return (
    <button
      type="button"
      className={icon}
      aria-label={`Like ${track.title}`}
      aria-pressed={liked}
      onClick={() => toggle(track)}
    >
      <Heart className="size-5" fill={liked ? 'currentColor' : 'none'} aria-hidden />
    </button>
  );
}

/** Desktop only: phones have volume keys. */
export function Volume() {
  const volume = usePlayer((s) => s.volume);
  const set = (value: number) => usePlayer.setState({ volume: value });
  const Icon = volume ? Volume2 : VolumeX;
  return (
    <div className="hidden items-center lg:flex">
      <button
        type="button"
        className={icon}
        aria-label={volume ? 'Mute' : 'Unmute'}
        onClick={() => set(volume ? 0 : 1)}
      >
        <Icon className="size-5" aria-hidden />
      </button>
      <input
        type="range"
        className="seek w-24!"
        min={0}
        max={1}
        step={0.05}
        value={volume}
        onChange={(e) => set(Number(e.target.value))}
        aria-label="Volume"
        style={{ '--done': `${volume * 100}%` } as CSSProperties}
      />
    </div>
  );
}
