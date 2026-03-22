import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PERMISSIONS_KEY } from '../decorators/permissions.decorator';
import { RoleName } from '../../roles/role.entity';
import { User } from '../../users/user.entity';

/**
 * Permission-based access control guard.
 *
 * Must be used AFTER JwtAuthGuard (so req.user is populated).
 *
 * Checks that the user holds ALL required permissions (gathered
 * from their assigned roles). SUPER_ADMIN (wildcard '*') always passes.
 *
 * @example
 * @UseGuards(JwtAuthGuard, PermissionsGuard)
 * @Permissions('post:delete')
 * @Delete(':id')
 * remove() { ... }
 */
@Injectable()
export class PermissionsGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredPermissions = this.reflector.getAllAndOverride<string[]>(
      PERMISSIONS_KEY,
      [context.getHandler(), context.getClass()],
    );

    // No @Permissions() decorator → allow
    if (!requiredPermissions || requiredPermissions.length === 0) return true;

    const request = context.switchToHttp().getRequest();
    const user: User = request.user;

    if (!user) throw new ForbiddenException('No user on request');

    // SUPER_ADMIN with wildcard bypasses all permission checks
    const userRoles = user.getRoleNames();
    if (userRoles.includes(RoleName.SUPER_ADMIN)) return true;

    const userPermissions = user.getAllPermissions();

    // Wildcard check
    if (userPermissions.includes('*')) return true;

    // User must hold EVERY required permission
    const missingPermissions = requiredPermissions.filter(
      (p) => !userPermissions.includes(p),
    );

    if (missingPermissions.length > 0) {
      throw new ForbiddenException(
        `Missing permissions: [${missingPermissions.join(', ')}]`,
      );
    }

    return true;
  }
}
