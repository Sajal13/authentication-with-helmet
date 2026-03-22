import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { User } from '../../users/user.entity';

/**
 * Injects the currently authenticated user (req.user) into a controller param.
 * Optionally accepts a property key to pluck a single field.
 *
 * @example
 * // Full user object
 * @Get('me')
 * getProfile(@CurrentUser() user: User) { ... }
 *
 * // Single field
 * @Get('me/id')
 * getId(@CurrentUser('id') id: string) { ... }
 */
export const CurrentUser = createParamDecorator(
  (data: keyof User | undefined, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest();
    const user: User = request.user;
    return data ? user?.[data] : user;
  },
);
