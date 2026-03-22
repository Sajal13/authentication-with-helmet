import { Controller, Get, Patch, Param, Body, UseGuards } from '@nestjs/common';
import { RolesService } from './roles.service';
import { RoleName } from './role.entity';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';

@Controller('roles')
@UseGuards(JwtAuthGuard, RolesGuard)
export class RolesController {
  constructor(private readonly rolesService: RolesService) {}

  @Get()
  @Roles(RoleName.ADMIN, RoleName.SUPER_ADMIN)
  findAll() {
    return this.rolesService.findAll();
  }

  @Patch(':name/permissions')
  @Roles(RoleName.SUPER_ADMIN)
  updatePermissions(
    @Param('name') name: RoleName,
    @Body('permissions') permissions: string[],
  ) {
    return this.rolesService.updatePermissions(name, permissions);
  }
}
