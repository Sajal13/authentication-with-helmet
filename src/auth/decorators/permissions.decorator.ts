import { SetMetadata } from '@nestjs/common';

export const PERMISSIONS_KEY = 'permissions';

/**
 * Restrict a route to users who have ALL of the listed permissions
 * (either directly or via their roles).
 *
 * @example
 * @Permissions('user:delete', 'post:delete')
 * @Delete(':id')
 * remove() { ... }
 */
export const Permissions = (...permissions: string[]) =>
  SetMetadata(PERMISSIONS_KEY, permissions);
