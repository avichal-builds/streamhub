import { createHash, timingSafeEqual } from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';

const hash = (value: string) => createHash('sha256').update(value).digest();

/**
 * For hosting where the API has a public address of its own. Only the website knows the secret, so
 * nobody can skip it and invent an address in x-client-ip to get around the rate limits.
 */
export function onlyThroughWebsite(secret: string) {
  const expected = hash(secret);
  return (req: Request, res: Response, next: NextFunction): void => {
    if (req.path === '/api/v1/health/live') return next();
    if (!timingSafeEqual(hash(req.get('x-proxy-secret') ?? ''), expected)) {
      res.status(403).json({ error: { code: 'FORBIDDEN', message: 'Use the AviXstream website' } });
      return;
    }
    const ip = req.get('x-client-ip');
    if (ip) Object.defineProperty(req, 'ip', { value: ip, configurable: true });
    next();
  };
}
