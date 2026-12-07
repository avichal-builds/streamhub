'use client';

import { Check, Play, Plus } from 'lucide-react';
import Link from 'next/link';
import { useLibrary } from '@/lib/library';
import { formatTime, usePlayer } from '@/lib/player';
import { albumTracks, getAlbum } from '@/lib/sample-data';
import type { Album, Title, Track, Video } from '@/lib/types';
import { Cover } from './cover';
import { LikeButton } from './player-controls';
import { Scene } from './scene';
import { showToast } from './toast';

const art = 'transition-transform duration-300 group-hover:scale-[1.04]';
export const notYet = () => showToast('Video playback is not built yet');

export function Poster({ title }: { title: Title }) {
  const light = title.scene === 'paper';
  return (
    <Link href={`/title/${title.id}`} className="group block">
      <span className="relative block aspect-2/3 overflow-hidden rounded-lg">
        <Scene
          kind={title.scene}
          palette={title.palette}
          shape="poster"
          className={`size-full ${art}`}
        />
        <span
          className="lettering absolute inset-x-0 bottom-0 px-3 pt-14 pb-3 text-[1.9rem]"
          style={{
            color: light ? title.palette.ink : '#fff',
            backgroundImage: `linear-gradient(transparent, ${light ? title.palette.sky[2] : title.palette.ink} 75%)`,
          }}
        >
          {title.name}
        </span>
      </span>
      <span className="mt-2 block text-sm text-muted">
        {title.genre} {title.kind.toLowerCase()}, {title.year}
      </span>
    </Link>
  );
}

export function ResumeCard({
  title,
  note,
  progress,
}: {
  title: Title;
  note: string;
  progress: number;
}) {
  return (
    <Link href={`/title/${title.id}`} className="group block">
      <span className="relative block aspect-video overflow-hidden rounded-lg">
        <Scene
          kind={title.scene}
          palette={title.palette}
          shape="wide"
          className={`size-full ${art}`}
        />
        <span className="absolute inset-x-0 bottom-0 h-1.5 bg-black/60">
          <span className="block h-full bg-play" style={{ width: `${progress * 100}%` }} />
        </span>
      </span>
      <span className="mt-2 block truncate font-semibold">{title.name}</span>
      <span className="block text-sm text-muted">{note}</span>
    </Link>
  );
}

export function AlbumCard({ album }: { album: Album }) {
  const playList = usePlayer((s) => s.playList);
  return (
    <button
      type="button"
      aria-label={`Play ${album.name} by ${album.artist}`}
      onClick={() => playList(albumTracks(album.id).map((t) => t.id))}
      className="group block w-full text-left"
    >
      <span className="relative block overflow-hidden rounded-lg">
        <Cover album={album} className={`w-full ${art}`} />
        <span className="absolute right-2.5 bottom-2.5 grid size-11 place-items-center rounded-full bg-play text-ink transition-opacity md:opacity-0 md:group-hover:opacity-100 md:group-focus-visible:opacity-100">
          <Play className="size-5" fill="currentColor" aria-hidden />
        </span>
      </span>
      <span className="mt-2 block truncate font-semibold">{album.name}</span>
      <span className="block truncate text-sm text-muted">{album.artist}</span>
    </button>
  );
}

export function VideoCard({ video }: { video: Video }) {
  return (
    <button type="button" onClick={notYet} className="group block w-full text-left">
      <span className="relative block aspect-video overflow-hidden rounded-lg">
        <Scene
          kind={video.scene}
          palette={video.palette}
          shape="wide"
          className={`size-full ${art}`}
        />
        <span className="absolute right-2 bottom-2 rounded bg-black/80 px-1.5 text-sm font-medium tabular-nums">
          {video.length}
        </span>
      </span>
      <span className="mt-2 block leading-snug font-semibold text-pretty">{video.name}</span>
      <span className="block text-sm text-muted">{video.channel}</span>
    </button>
  );
}

/** Plays `tracks` as a queue, starting from the row that was pressed. */
export function TrackList({ tracks }: { tracks: Track[] }) {
  const playList = usePlayer((s) => s.playList);
  const currentId = usePlayer((s) => s.queue[s.index]);
  return (
    <ul className="-mx-2">
      {tracks.map((track) => {
        const album = getAlbum(track.albumId);
        return (
          <li key={track.id} className="flex items-center rounded-lg pr-1 hover:bg-raised">
            <button
              type="button"
              aria-label={`Play ${track.name} by ${album.artist}`}
              aria-current={track.id === currentId ? 'true' : undefined}
              onClick={() =>
                playList(
                  tracks.map((t) => t.id),
                  track.id,
                )
              }
              className="flex min-w-0 flex-1 items-center gap-3.5 rounded-lg p-2 text-left aria-[current]:text-coral"
            >
              <Cover album={album} className="size-12 shrink-0 rounded" />
              <span className="min-w-0 flex-1 leading-snug">
                <span className="block truncate font-semibold">{track.name}</span>
                <span className="block truncate text-sm text-muted">{album.artist}</span>
              </span>
              <span className="hidden w-2/5 truncate text-muted lg:block">{album.name}</span>
              <span className="text-sm text-muted tabular-nums">{formatTime(track.seconds)}</span>
            </button>
            <LikeButton trackId={track.id} name={track.name} />
          </li>
        );
      })}
    </ul>
  );
}

export function WatchlistButton({ titleId }: { titleId: string }) {
  const saved = useLibrary((s) => s.watchlist.includes(titleId));
  const toggle = useLibrary((s) => s.toggleWatchlist);
  const Icon = saved ? Check : Plus;
  return (
    <button
      type="button"
      aria-pressed={saved}
      onClick={() => toggle(titleId)}
      className="flex h-12 items-center gap-2 rounded-full bg-white/15 px-5 font-semibold hover:bg-white/25"
    >
      <Icon className="size-5" aria-hidden />
      Watchlist
    </button>
  );
}

export function WatchButton({ label }: { label: string }) {
  return (
    <button
      type="button"
      onClick={notYet}
      className="flex h-12 items-center gap-2 rounded-full bg-play px-6 font-semibold text-ink"
    >
      <Play className="size-5" fill="currentColor" aria-hidden />
      {label}
    </button>
  );
}

export function EpisodeList({ title }: { title: Title }) {
  return (
    <ol>
      {title.episodes?.map((episode, i) => (
        <li key={episode.name} className="border-b border-line last:border-0">
          <button
            type="button"
            onClick={notYet}
            className="flex w-full items-center gap-4 py-4 text-left hover:text-coral"
          >
            <span className="w-6 text-xl text-muted tabular-nums">{i + 1}</span>
            <span className="flex-1 text-lg font-semibold">{episode.name}</span>
            <span className="text-muted">{episode.minutes} min</span>
            <Play className="size-5" aria-hidden />
          </button>
        </li>
      ))}
    </ol>
  );
}
