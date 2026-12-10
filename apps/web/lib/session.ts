import type { LoginInput, RegisterInput, SessionUser } from '@streamhub/shared';
import { create } from 'zustand';

/** `offline` means the API could not be reached, so we do not know who is signed in. */
type Status = 'loading' | 'guest' | 'user' | 'offline';

interface SessionState {
  status: Status;
  user: SessionUser | null;
}

export const useSession = create<SessionState>(() => ({ status: 'loading', user: null }));

export class ApiError extends Error {
  constructor(
    message: string,
    readonly code: string,
    /** First message for each invalid field. */
    readonly fields: Record<string, string> = {},
  ) {
    super(message);
  }
}

const UNREACHABLE = 'Can’t reach AviXstream right now. Try again in a moment.';

export async function send<T>(method: string, path: string, body?: object): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`/api/v1${path}`, {
      method,
      // Lets a small save finish while the page closes.
      keepalive: method === 'PUT',
      headers: body && { 'Content-Type': 'application/json' },
      body: body && JSON.stringify(body),
    });
  } catch {
    throw new ApiError(UNREACHABLE, 'UNREACHABLE');
  }
  if (res.status === 204) return undefined as T;
  // The proxy answers with plain text when the API is down.
  const data = await res.json().catch(() => null);
  if (res.ok && data) return data as T;
  const error = data?.error;
  if (res.status >= 500 || !error) throw new ApiError(UNREACHABLE, 'UNREACHABLE');
  const details: { path: string; message: string }[] = error.details ?? [];
  throw new ApiError(
    error.message,
    error.code,
    Object.fromEntries(details.map((d) => [d.path, d.message]).reverse()),
  );
}

const post = <T>(path: string, body: object = {}) => send<T>('POST', `/auth/${path}`, body);

/** A request that needs an account. An expired session is renewed once. */
export async function sendSignedIn<T>(method: string, path: string, body?: object): Promise<T> {
  try {
    return await send<T>(method, path, body);
  } catch (error) {
    if (!(error instanceof ApiError) || error.code !== 'UNAUTHORIZED') throw error;
    await restoreSession();
    return send<T>(method, path, body);
  }
}

const apply = (user: SessionUser | null) =>
  useSession.setState({ user, status: user ? 'user' : 'guest' });

export async function restoreSession(): Promise<void> {
  try {
    apply((await post<{ user: SessionUser | null }>('session')).user);
  } catch {
    useSession.setState({ user: null, status: 'offline' });
  }
}
export const signIn = async (input: LoginInput) =>
  apply((await post<{ user: SessionUser }>('login', input)).user);
export const signUp = async (input: RegisterInput) =>
  apply((await post<{ user: SessionUser }>('register', input)).user);
export async function signOut(): Promise<void> {
  await post('logout');
  apply(null);
}
