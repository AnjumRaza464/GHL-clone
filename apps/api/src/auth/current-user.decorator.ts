import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import type { AuthUser } from '@orbitly/shared';

export type { AuthUser };

export const CurrentUser = createParamDecorator((_: unknown, ctx: ExecutionContext): AuthUser => {
  return ctx.switchToHttp().getRequest().user;
});
