'use client';

import { X } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { SongRow } from '@/components/song-card';
import { YoutubeNote } from '@/components/youtube-note';
import { forget, loadHistory, useHistory } from '@/lib/history';
import { useSongsById } from '@/lib/songs';

const quiet = 'h-11 rounded-full bg-raised px-5 font-semibold hover:bg-lifted';
const PAGE = 50;

function dayName(iso: string): string {
  const day = new Date(iso);
  const start = (date: Date) => new Date(date).setHours(0, 0, 0, 0);
  const ago = Math.round((start(new Date()) - start(day)) / 86_400_000);
  if (ago <= 0) return 'Today';
  if (ago === 1) return 'Yesterday';
  return day.toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });
}

export function HistoryView() {
  const { owner, status, items } = useHistory();
  const [limit, setLimit] = useState(PAGE);
  const [asking, setAsking] = useState(false);
  const shown = items.slice(0, limit);
  // Sorted, so playing something does not count as a new list to load.
  const { data, isError, refetch } = useSongsById(shown.map((item) => item.id).sort());

  if (status === 'loading') return <div className="mt-8 h-32" aria-busy="true" />;
  if (!owner) {
    return (
      <p className="mt-6 text-lg text-muted">
        <Link href="/login" className="font-semibold text-text underline underline-offset-4">
          Sign in
        </Link>{' '}
        to keep a history and continue movies where you left them.
      </p>
    );
  }
  if (status === 'error' || isError) {
    return (
      <p role="alert" className="mt-8 text-lg">
        Your history can’t be loaded right now.{' '}
        <button
          type="button"
          onClick={() => void (status === 'error' ? loadHistory(owner) : refetch())}
          className="underline"
        >
          Try again
        </button>
      </p>
    );
  }
  if (!items.length) {
    return <p className="mt-6 text-lg text-muted">Songs and movies you play will show up here.</p>;
  }

  const days = new Map<string, typeof shown>();
  for (const item of shown) {
    const day = dayName(item.watchedAt);
    days.set(day, [...(days.get(day) ?? []), item]);
  }
  return (
    <>
      <div className="mt-6 flex flex-wrap items-center gap-3">
        <button
          type="button"
          aria-expanded={asking}
          onClick={() => setAsking(!asking)}
          className={quiet}
        >
          Clear history
        </button>
        {asking && (
          <div role="alert" className="flex flex-wrap items-center gap-3">
            <p>Clear everything? This can’t be undone.</p>
            <button
              type="button"
              onClick={() => {
                setAsking(false);
                void forget();
              }}
              className="h-11 rounded-full bg-coral px-5 font-semibold text-ink"
            >
              Clear all
            </button>
          </div>
        )}
      </div>
      {[...days].map(([day, entries]) => (
        <section key={day}>
          <h2 className="mt-9 mb-4 text-2xl font-bold">{day}</h2>
          <ul className="max-w-3xl space-y-4">
            {entries.map(({ id }) => {
              const song = data?.find((other) => other.id === id);
              return (
                song && (
                  <li key={id} className="flex items-start gap-2">
                    <div className="min-w-0 flex-1">
                      <SongRow song={song} replace={false} />
                    </div>
                    <button
                      type="button"
                      aria-label={`Remove ${song.title}`}
                      onClick={() => void forget(id)}
                      className="grid size-11 shrink-0 place-items-center rounded-full text-muted hover:bg-raised hover:text-text"
                    >
                      <X className="size-5" aria-hidden />
                    </button>
                  </li>
                )
              );
            })}
          </ul>
        </section>
      ))}
      {items.length > limit && (
        <button type="button" onClick={() => setLimit(limit + PAGE)} className={`mt-8 ${quiet}`}>
          Show more
        </button>
      )}
      <YoutubeNote />
    </>
  );
}
