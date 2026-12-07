import { Body, Controller, Get, Header, HttpCode, Inject, Post, Req, Res } from '@nestjs/common';
import { ApiBody, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import {
  type LoginInput,
  loginSchema,
  type RegisterInput,
  registerSchema,
  type SessionUser,
} from '@streamhub/shared';
import type { Request, Response } from 'express';
import { ZodValidationPipe } from '../../common/zod-validation.pipe.js';
import { ENV, type Env } from '../../config/env.js';
import { clearSessionCookies, readAccess, readRefresh, setSessionCookies } from './auth.cookies.js';
import { CurrentUser, Public } from './auth.decorators.js';
import { AuthService } from './auth.service.js';
import { SessionService } from './session.service.js';

const STRICT = { default: { limit: 5, ttl: 60_000 } };
const text = { type: 'string' } as const;

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  private readonly secure: boolean;

  constructor(
    private readonly auth: AuthService,
    private readonly sessions: SessionService,
    @Inject(ENV) env: Env,
  ) {
    this.secure = env.NODE_ENV === 'production';
  }

  @Public()
  @Throttle(STRICT)
  @Post('register')
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Create an account and sign in' })
  @ApiBody({
    schema: { type: 'object', properties: { displayName: text, email: text, password: text } },
  })
  async register(
    @Body(new ZodValidationPipe(registerSchema)) body: RegisterInput,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ user: SessionUser }> {
    return this.signIn(await this.auth.register(body), res);
  }

  @Public()
  @Throttle(STRICT)
  @Post('login')
  @HttpCode(200)
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Sign in' })
  @ApiBody({ schema: { type: 'object', properties: { email: text, password: text } } })
  async login(
    @Body(new ZodValidationPipe(loginSchema)) body: LoginInput,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ user: SessionUser }> {
    return this.signIn(await this.auth.login(body), res);
  }

  @Public()
  @Post('session')
  @HttpCode(200)
  @Header('Cache-Control', 'no-store')
  @ApiOperation({
    summary: 'Restore the session, refreshing it if needed. user is null for guests',
  })
  async session(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ user: SessionUser | null }> {
    const user = await this.sessions.userFromAccess(readAccess(req));
    if (user) return { user };
    const refresh = readRefresh(req);
    if (!refresh) return { user: null };
    const renewed = await this.sessions.rotate(refresh);
    if (!renewed) {
      clearSessionCookies(res, this.secure);
      return { user: null };
    }
    setSessionCookies(res, renewed.tokens, this.secure);
    return { user: renewed.user };
  }

  @Public()
  @Post('logout')
  @HttpCode(204)
  @ApiOperation({ summary: 'Sign out on this device' })
  async logout(@Req() req: Request, @Res({ passthrough: true }) res: Response): Promise<void> {
    const refresh = readRefresh(req);
    if (refresh) await this.sessions.end(refresh);
    clearSessionCookies(res, this.secure);
  }

  @Get('me')
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'The signed-in user' })
  me(@CurrentUser() user: SessionUser): { user: SessionUser } {
    return { user };
  }

  private async signIn(user: SessionUser, res: Response): Promise<{ user: SessionUser }> {
    setSessionCookies(res, await this.sessions.start(user.id), this.secure);
    return { user };
  }
}
