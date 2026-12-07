import { createParamDecorator, type ExecutionContext, SetMetadata } from '@nestjs/common';
import type { SessionUser } from '@streamhub/shared';
import type { Request } from 'express';

export const IS_PUBLIC = 'isPublic';

/** Every route needs a signed-in user unless it is marked with this. */
export const Public = () => SetMetadata(IS_PUBLIC, true);

export type AuthedRequest = Request & { user?: SessionUser };

/** The signed-in user. Only use it on routes that are not @Public(). */
export const CurrentUser = createParamDecorator(
  (_: unknown, context: ExecutionContext) =>
    context.switchToHttp().getRequest<AuthedRequest>().user,
);
