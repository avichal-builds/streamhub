import type { CookieOptions, Request, Response } from 'express';
import { ACCESS_TTL_S, REFRESH_TTL_S, type SessionTokens } from './session.service.js';

const ACCESS = 'sh_access';
const REFRESH = 'sh_refresh';

const options = (path: string, secure: boolean): CookieOptions => ({
  httpOnly: true,
  sameSite: 'lax',
  secure,
  path,
});

/** The refresh token only ever travels to the auth routes. */
const REFRESH_PATH = '/api/v1/auth';

function read(req: Request, name: string): string | undefined {
  const value: unknown = (req.cookies as Record<string, unknown> | undefined)?.[name];
  return typeof value === 'string' && value ? value : undefined;
}
export const readAccess = (req: Request) => read(req, ACCESS);
export const readRefresh = (req: Request) => read(req, REFRESH);

export function setSessionCookies(res: Response, tokens: SessionTokens, secure: boolean): void {
  res.cookie(ACCESS, tokens.access, { ...options('/api', secure), maxAge: ACCESS_TTL_S * 1000 });
  res.cookie(REFRESH, tokens.refresh, {
    ...options(REFRESH_PATH, secure),
    maxAge: REFRESH_TTL_S * 1000,
  });
}

export function clearSessionCookies(res: Response, secure: boolean): void {
  res.clearCookie(ACCESS, options('/api', secure));
  res.clearCookie(REFRESH, options(REFRESH_PATH, secure));
}
