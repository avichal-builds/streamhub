import type { HistoryItem } from '@streamhub/shared';
import { create } from 'zustand';
import { showToast } from '@/components/toast';
import { ApiError, sendSignedIn, useSession } from './session';

interface HistoryState {
  /** Null means a guest, for whom nothing is kept. */
  owner: string | null;
  status: 'loading' | 'ready' | 'error';
  /** Newest first */
  items: HistoryItem[];
}

export const useHistory = create<HistoryState>(() => ({
  owner: null,
  status: 'loading',
  items: [],
}));

/** Loads the history of whoever is signed in, now and whenever that changes. */
export const startHistory = () =>
  useSession.subscribe(({ user, status }) => {
    const owner = user?.id ?? null;
    if (status === 'loading') return;
    if (!owner) useHistory.setState({ owner, status: 'ready', items: [] });
    else if (owner !== useHistory.getState().owner) void loadHistory(owner);
  });

export async function loadHistory(owner: string): Promise<void> {
  useHistory.setState({ owner, status: 'loading', items: [] });
  let next: Partial<HistoryState>;
  try {
    const { items } = await sendSignedIn<{ items: HistoryItem[] }>('GET', '/history');
    next = { items, status: 'ready' };
  } catch {
    next = { status: 'error' };
  }
  if (useHistory.getState().owner === owner) useHistory.setState(next);
}

/** Where a film was left, in seconds. Undefined while that is still loading. */
export function resumeAt(id: string): number | undefined {
  const { status, items } = useHistory.getState();
  if (status === 'loading') return undefined;
  return items.find((item) => item.id === id)?.position ?? 0;
}

export function recordProgress(id: string, position: number) {
  const { owner, items } = useHistory.getState();
  if (!owner) return;
  const item = { id, position, watchedAt: new Date().toISOString() };
  useHistory.setState({ items: [item, ...items.filter((other) => other.id !== id)] });
  // Runs in the background: a missed save is made up for by the next one.
  sendSignedIn('PUT', `/history/${id}`, { position }).catch(() => undefined);
}

/** Removes one video, or everything. */
export async function forget(id?: string): Promise<void> {
  const { owner, items } = useHistory.getState();
  if (!owner) return;
  useHistory.setState({ items: id ? items.filter((item) => item.id !== id) : [] });
  try {
    await sendSignedIn('DELETE', id ? `/history/${id}` : '/history');
  } catch (error) {
    showToast(error instanceof ApiError ? error.message : 'Could not remove this');
    if (useHistory.getState().owner === owner) await loadHistory(owner);
  }
}
