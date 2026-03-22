import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { User } from './user.entity';
import { CreateUserDto } from './dto/create-user.dto';
import { Role, RoleName } from '../roles/role.entity';
import { PasswordService } from '../password/password.service';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private readonly usersRepo: Repository<User>,

    @InjectRepository(Role)
    private readonly rolesRepo: Repository<Role>,

    private readonly passwordService: PasswordService,
  ) {}

  // ─── Create User ─────────────────────────────────────────────────────────

  async create(dto: CreateUserDto): Promise<User> {
    const exists = await this.usersRepo.findOne({
      where: { email: dto.email },
    });

    if (exists) {
      throw new ConflictException('Email already registered');
    }

    // Hash password BEFORE saving
    const hashedPassword = await this.passwordService.hash(dto.password);

    // Assign default role
    const defaultRole = await this.rolesRepo.findOne({
      where: { name: RoleName.USER },
    });

    const user = this.usersRepo.create({
      ...dto,
      password: hashedPassword,
      roles: defaultRole ? [defaultRole] : [],
    });

    return this.usersRepo.save(user);
  }

  // ─── Finders ────────────────────────────────────────────────────────────

  async findByEmail(email: string): Promise<User | null> {
    return this.usersRepo.findOne({
      where: { email },
      relations: ['roles'],
    });
  }

  async findById(id: string): Promise<User> {
    const user = await this.usersRepo.findOne({
      where: { id },
      relations: ['roles'],
    });

    if (!user) {
      throw new NotFoundException(`User #${id} not found`);
    }

    return user;
  }

  // ─── Password Validation ────────────────────────────────────────────────

  async validatePassword(user: User, password: string): Promise<boolean> {
    return this.passwordService.verify(user.password, password);
  }

  // ─── Refresh Token Handling ─────────────────────────────────────────────

  async setHashedRefreshToken(
    userId: string,
    refreshToken: string | null,
  ): Promise<void> {
    const hashed = refreshToken
      ? await this.passwordService.hash(refreshToken)
      : null;

    await this.usersRepo.update(userId, {
      hashedRefreshToken: hashed,
    });
  }

  async validateRefreshToken(
    userId: string,
    refreshToken: string,
  ): Promise<boolean> {
    const user = await this.usersRepo.findOne({
      where: { id: userId },
      select: ['id', 'hashedRefreshToken'], // safer select
    });

    if (!user?.hashedRefreshToken) return false;

    return this.passwordService.verify(user.hashedRefreshToken, refreshToken);
  }

  // ─── Role Management ────────────────────────────────────────────────────

  async assignRole(userId: string, roleName: RoleName): Promise<User> {
    const user = await this.findById(userId);

    const role = await this.rolesRepo.findOne({
      where: { name: roleName },
    });

    if (!role) {
      throw new NotFoundException(`Role ${roleName} not found`);
    }

    const alreadyHasRole = user.roles.some((r) => r.name === roleName);

    if (!alreadyHasRole) {
      user.roles = [...user.roles, role];
      await this.usersRepo.save(user);
    }

    return user;
  }

  async removeRole(userId: string, roleName: RoleName): Promise<User> {
    const user = await this.findById(userId);

    user.roles = user.roles.filter((r) => r.name !== roleName);

    return this.usersRepo.save(user);
  }
}
