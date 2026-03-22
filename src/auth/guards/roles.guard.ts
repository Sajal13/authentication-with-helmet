import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ROLES_KEY } from '../decorators/roles.decorator';
import { RoleName } from '../../roles/role.entity';
import { User } from '../../users/user.entity';

/**
 * Role-based access control guard.
 *
 * Must be used AFTER JwtAuthGuard (so req.user is populated).
 *
 * If no @Roles() decorator is present, the route is accessible
 * to any authenticated user. If @Roles() is present, the user
 * must have AT LEAST ONE of the specified roles.
 *
 * SUPER_ADMIN always passes regardless of required roles.
 *
 * @example
 * @UseGuards(JwtAuthGuard, RolesGuard)
 * @Roles(RoleName.ADMIN)
 * @Delete(':id')
 * remove() { ... }
 */
@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<RoleName[]>(
      ROLES_KEY,
      [context.getHandler(), context.getClass()],
    );

    // No @Roles() decorator → allow any authenticated user
    if (!requiredRoles || requiredRoles.length === 0) return true;

    const request = context.switchToHttp().getRequest();
    const user: User = request.user;

    if (!user) throw new ForbiddenException('No user on request');

    const userRoles = user.getRoleNames();

    // SUPER_ADMIN bypasses all role checks
    if (userRoles.includes(RoleName.SUPER_ADMIN)) return true;

    const hasRole = requiredRoles.some((role) => userRoles.includes(role));
    if (!hasRole) {
      throw new ForbiddenException(
        `Requires one of: [${requiredRoles.join(', ')}]`,
      );
    }

    return true;
  }
}
