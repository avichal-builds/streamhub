import { type NextRequest, NextResponse } from 'next/server';

const api = process.env.API_INTERNAL_URL || 'http://127.0.0.1:4100';
const secret = process.env.PROXY_SECRET;

/** Forwards API calls. The browser only talks to this origin, so session cookies stay first-party. */
export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const headers = new Headers(request.headers);
  headers.delete('x-client-ip');
  headers.delete('x-proxy-secret');
  if (secret) {
    headers.set('x-proxy-secret', secret);
    // Vercel sets x-real-ip itself; visitors cannot choose it.
    headers.set('x-client-ip', request.headers.get('x-real-ip') ?? '');
  }
  return NextResponse.rewrite(new URL(pathname + search, api), { request: { headers } });
}

export const config = { matcher: '/api/v1/:path*' };
