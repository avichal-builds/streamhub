import {
  type CanActivate,
  type ExecutionContext,
  ForbiddenException,
  Inject,
  Injectable,
} from '@nestjs/common';
import type { Request } from 'express';
import { ENV, type Env } from '../config/env.js';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

/**
 * CSRF protection on top of SameSite cookies: browsers always send Origin on writes, so a write
 * from an unknown site is refused. Non-browser clients send no Origin and carry no cookies.
 */
@Injectable()
export class OriginGuard implements CanActivate {
  constructor(@Inject(ENV) private readonly env: Env) {}

  canActivate(context: ExecutionContext): boolean {
    const { method, headers } = context.switchToHttp().getRequest<Request>();
    const { origin, host } = headers;
    if (SAFE_METHODS.has(method) || !origin || this.env.WEB_ORIGINS.includes(origin)) return true;
    if (URL.canParse(origin) && new URL(origin).host === host) return true; // Swagger page
    throw new ForbiddenException({ code: 'BAD_ORIGIN', message: 'Request origin not allowed' });
  }
}
