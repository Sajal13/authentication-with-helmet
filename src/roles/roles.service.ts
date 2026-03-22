import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Role, RoleName } from './role.entity';

@Injectable()
export class RolesService {
  constructor(
    @InjectRepository(Role)
    private readonly rolesRepo: Repository<Role>,
  ) {}

  findAll(): Promise<Role[]> {
    return this.rolesRepo.find();
  }

  async findByName(name: RoleName): Promise<Role> {
    const role = await this.rolesRepo.findOne({ where: { name } });
    if (!role) throw new NotFoundException(`Role ${name} not found`);
    return role;
  }

  async updatePermissions(
    name: RoleName,
    permissions: string[],
  ): Promise<Role> {
    const role = await this.findByName(name);
    role.permissions = permissions;
    return this.rolesRepo.save(role);
  }

  /** Seed default roles — call on app startup */
  async seedRoles(): Promise<void> {
    const defaults: Partial<Role>[] = [
      {
        name: RoleName.SUPER_ADMIN,
        description: 'Full system access',
        permissions: ['*'],
      },
      {
        name: RoleName.ADMIN,
        description: 'Administrative access',
        permissions: [
          'user:read',
          'user:write',
          'user:delete',
          'role:read',
          'role:write',
          'post:read',
          'post:write',
          'post:delete',
        ],
      },
      {
        name: RoleName.MODERATOR,
        description: 'Content moderation',
        permissions: ['post:read', 'post:write', 'post:delete', 'user:read'],
      },
      {
        name: RoleName.USER,
        description: 'Standard user',
        permissions: ['post:read', 'post:write'],
      },
      {
        name: RoleName.GUEST,
        description: 'Read-only guest',
        permissions: ['post:read'],
      },
    ];

    for (const roleData of defaults) {
      const existing = await this.rolesRepo.findOne({
        where: { name: roleData.name },
      });
      if (!existing) {
        await this.rolesRepo.save(this.rolesRepo.create(roleData));
      }
    }
  }
}
