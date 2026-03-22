import { SetMetadata } from '@nestjs/common';
import { RoleName } from '../../roles/role.entity';

export const ROLES_KEY = 'roles';

/**
 * Restrict a route to specific roles.
 * Must be used together with RolesGuard.
 *
 * @example
 * @Roles(RoleName.ADMIN, RoleName.SUPER_ADMIN)
 * @Delete(':id')
 * remove(@Param('id') id: string) { ... }
 */
export const Roles = (...roles: RoleName[]) => SetMetadata(ROLES_KEY, roles);
