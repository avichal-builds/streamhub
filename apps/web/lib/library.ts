import {
  type AccountLibrary,
  type LibraryImport,
  type Playlist,
  songIdSchema,
  type Track,
  trackSchema,
} from '@streamhub/shared';
import { create } from 'zustand';
import { showToast } from '@/components/toast';
import { ApiError, sendSignedIn, useSession } from './session';

interface LibraryState extends AccountLibrary {
  /** Whose library this is. Null means a guest: likes then live in this browser only. */
  owner: string | null;
  status: 'loading' | 'ready' | 'error';
}

const EMPTY: AccountLibrary = { songs: [], tracks: [], playlists: [] };
const GUEST_KEY = 'streamhub-library';
const GUEST_LIMIT = 200;

export const useLibrary = create<LibraryState>(() => ({
  ...EMPTY,
  owner: null,
  status: 'loading',
}));

function readGuest(): LibraryImport {
  try {
    const { state } = JSON.parse(localStorage.getItem(GUEST_KEY) ?? '{}');
    const songs: unknown[] = state?.songs ?? [];
    const tracks: unknown[] = state?.liked ?? [];
    // Drops whatever an older version saved in another shape.
    return {
      songs: songs.flatMap((id) => songIdSchema.safeParse(id).data ?? []),
      tracks: tracks.flatMap((track) => trackSchema.safeParse(track).data ?? []),
    };
  } catch {
    return { songs: [], tracks: [] };
  }
}

function writeGuest({ songs, tracks }: LibraryImport) {
  try {
    localStorage.setItem(GUEST_KEY, JSON.stringify({ state: { songs, liked: tracks } }));
  } catch {
    showToast('This browser can’t save your likes');
  }
}

const showGuest = () =>
  useLibrary.setState({ ...EMPTY, ...readGuest(), owner: null, status: 'ready' });

/** Loads the library of whoever is signed in, now and whenever that changes. */
export function startLibrary(): () => void {
  showGuest();
  return useSession.subscribe(({ user }) => {
    const owner = user?.id ?? null;
    if (owner === useLibrary.getState().owner) return;
    if (owner) void loadAccount(owner);
    else showGuest();
  });
}

export async function loadAccount(owner: string): Promise<void> {
  const before = useLibrary.getState();
  const known = before.owner === owner ? before : EMPTY;
  const { songs, tracks, playlists } = known;
  useLibrary.setState({ songs, tracks, playlists, owner, status: 'loading' });
  try {
    await moveGuestLikes();
    const library = await sendSignedIn<AccountLibrary>('GET', '/library');
    if (useLibrary.getState().owner === owner) {
      useLibrary.setState({ ...library, status: 'ready' });
    }
  } catch {
    if (useLibrary.getState().owner === owner) useLibrary.setState({ status: 'error' });
  }
}

/** Likes made before signing in join the account. They stay in the browser until that worked. */
async function moveGuestLikes() {
  const { songs, tracks } = readGuest();
  if (!songs.length && !tracks.length) return;
  const batches: LibraryImport[] = [{ songs, tracks: tracks.slice(0, 50) }];
  for (let i = 50; i < tracks.length; i += 50) {
    batches.push({ songs: [], tracks: tracks.slice(i, i + 50) });
  }
  // Oldest first, because whatever arrives last counts as newest.
  for (const batch of batches.reverse()) await sendSignedIn('POST', '/library/import', batch);
  localStorage.removeItem(GUEST_KEY);
}

let line: Promise<unknown> = Promise.resolve();
let waiting = 0;
let outOfStep = false;

/** Sends changes one after another. If one fails, the account is loaded again at the end. */
function save<T>(method: string, path: string, body?: object): Promise<T | null> {
  const { owner } = useLibrary.getState();
  waiting += 1;
  const job = line.then(async () => {
    try {
      // Somebody else may have signed in meanwhile.
      if (useLibrary.getState().owner !== owner) return null;
      return await sendSignedIn<T>(method, `/library${path}`, body);
    } catch (error) {
      outOfStep = true;
      showToast(error instanceof ApiError ? error.message : 'Could not save this');
      return null;
    } finally {
      waiting -= 1;
      if (!waiting && outOfStep) {
        outOfStep = false;
        if (owner && useLibrary.getState().owner === owner) await loadAccount(owner);
      }
    }
  });
  line = job;
  return job;
}

/** False while the account's likes are unknown, so a press could do the opposite of what is meant. */
function canChange(): boolean {
  const { status, owner } = useLibrary.getState();
  if (status === 'ready') return true;
  if (status === 'error' && owner) void loadAccount(owner);
  showToast('Your library is still loading. Try again in a moment.');
  return false;
}

export function toggleSong(id: string) {
  if (!canChange()) return;
  const { songs, tracks, owner } = useLibrary.getState();
  const liked = songs.includes(id);
  if (!owner && !liked && songs.length >= GUEST_LIMIT) {
    return showToast(`Sign in to like more than ${GUEST_LIMIT} videos`);
  }
  const next = liked ? songs.filter((x) => x !== id) : [id, ...songs];
  useLibrary.setState({ songs: next });
  if (owner) void save(liked ? 'DELETE' : 'PUT', `/songs/${id}`);
  else writeGuest({ songs: next, tracks });
}

export function toggleTrack(track: Track) {
  if (!canChange()) return;
  const { songs, tracks, owner } = useLibrary.getState();
  const liked = tracks.some((t) => t.id === track.id);
  const next = liked ? tracks.filter((t) => t.id !== track.id) : [track, ...tracks];
  useLibrary.setState({ tracks: next });
  if (!owner) writeGuest({ songs, tracks: next });
  else if (liked) void save('DELETE', `/tracks/${encodeURIComponent(track.id)}`);
  else void save('PUT', '/tracks', track);
}

const changePlaylist = (id: string, change: (playlist: Playlist) => Playlist) =>
  useLibrary.setState((s) => ({
    playlists: s.playlists.map((p) => (p.id === id ? change(p) : p)),
  }));

/** Returns false when it could not be created. */
export async function createPlaylist(name: string, songId?: string): Promise<boolean> {
  if (!canChange()) return false;
  const { owner } = useLibrary.getState();
  const created = await save<Playlist>('POST', '/playlists', { name, songId });
  if (created && useLibrary.getState().owner === owner) {
    useLibrary.setState((s) => ({
      playlists: [created, ...s.playlists.filter((p) => p.id !== created.id)],
    }));
  }
  return created !== null;
}

export function renamePlaylist(id: string, name: string) {
  if (!canChange()) return;
  changePlaylist(id, (p) => ({ ...p, name }));
  void save('PATCH', `/playlists/${id}`, { name });
}

export function deletePlaylist(id: string) {
  if (!canChange()) return;
  useLibrary.setState((s) => ({ playlists: s.playlists.filter((p) => p.id !== id) }));
  void save('DELETE', `/playlists/${id}`);
}

export function setInPlaylist(id: string, songId: string, included: boolean) {
  if (!canChange()) return;
  changePlaylist(id, (p) => {
    const others = p.songs.filter((x) => x !== songId);
    return { ...p, songs: included ? [...others, songId] : others };
  });
  void save(included ? 'PUT' : 'DELETE', `/playlists/${id}/songs/${songId}`);
}
