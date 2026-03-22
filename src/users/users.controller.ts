import {
  Controller,
  Get,
  Param,
  Post,
  Delete,
  Body,
  ParseUUIDPipe,
  UseGuards,
} from '@nestjs/common';
import { UsersService } from './users.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { RoleName } from '../roles/role.entity';

@Controller('users')
@UseGuards(JwtAuthGuard, RolesGuard)
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  // GET /users/:id — any authenticated user can view their own profile
  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.usersService.findById(id);
  }

  // POST /users/:id/roles — admin only
  @Post(':id/roles')
  @Roles(RoleName.ADMIN, RoleName.SUPER_ADMIN)
  assignRole(
    @Param('id', ParseUUIDPipe) id: string,
    @Body('role') role: RoleName,
  ) {
    return this.usersService.assignRole(id, role);
  }

  // DELETE /users/:id/roles/:role — admin only
  @Delete(':id/roles/:role')
  @Roles(RoleName.ADMIN, RoleName.SUPER_ADMIN)
  removeRole(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('role') role: RoleName,
  ) {
    return this.usersService.removeRole(id, role);
  }
}
