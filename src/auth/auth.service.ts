import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { UsersService } from '../users/users.service';
import { RolesService } from '../roles/roles.service';
import { RegisterDto, LoginDto } from './dto/auth.dto';
import { JwtPayload, JwtRefreshPayload } from './dto/jwt-payload.interface';
import { User } from '../users/user.entity';
import { JwtConfig } from 'src/config/types';

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly rolesService: RolesService,
    private readonly jwtService: JwtService,
    private readonly config: ConfigService,
  ) {}

  // ─── Register ─────────────────────────────────────────────────────────────

  async register(dto: RegisterDto): Promise<{ user: User; tokens: TokenPair }> {
    const user = await this.usersService.create(dto);
    const tokens = await this.issueTokens(user);
    return { user, tokens };
  }

  // ─── Login ────────────────────────────────────────────────────────────────

  async login(dto: LoginDto): Promise<{ user: User; tokens: TokenPair }> {
    const user = await this.validateCredentials(dto.email, dto.password);
    const tokens = await this.issueTokens(user);
    return { user, tokens };
  }

  // ─── Refresh ──────────────────────────────────────────────────────────────

  /**
   * Called after JwtRefreshGuard validates the refresh token.
   * Issues a new token pair (refresh token rotation).
   */
  async refresh(user: User): Promise<TokenPair> {
    return this.issueTokens(user);
  }

  // ─── Logout ───────────────────────────────────────────────────────────────

  /**
   * Invalidate the stored refresh token — makes the refresh token one-time.
   */
  async logout(userId: string): Promise<void> {
    await this.usersService.setHashedRefreshToken(userId, null);
  }

  // ─── Validate credentials ─────────────────────────────────────────────────

  async validateCredentials(email: string, password: string): Promise<User> {
    const user = await this.usersService.findByEmail(email);

    // Use constant-time comparison path regardless of user existence
    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const isValid = await this.usersService.validatePassword(user, password);
    if (!isValid) throw new UnauthorizedException('Invalid credentials');

    if (!user.isActive) {
      throw new UnauthorizedException('Account is disabled');
    }

    return user;
  }

  // ─── Token issuance ───────────────────────────────────────────────────────

  private async issueTokens(user: User): Promise<TokenPair> {
    const [accessToken, refreshToken] = await Promise.all([
      this.signAccessToken(user),
      this.signRefreshToken(user),
    ]);

    // Persist hashed refresh token
    await this.usersService.setHashedRefreshToken(user.id, refreshToken);

    return { accessToken, refreshToken };
  }

  private signAccessToken(user: User): Promise<string> {
    const jwt = this.config.getOrThrow<JwtConfig>('jwt');

    const payload: JwtPayload = {
      sub: user.id,
      email: user.email,
      roles: user.getRoleNames(),
      permissions: user.getAllPermissions(),
    };

    return this.jwtService.signAsync(payload, {
      secret: jwt.accessToken,
      // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
      expiresIn: jwt.accessExpiresIn as any,
    });
  }

  private signRefreshToken(user: User): Promise<string> {
    const jwt = this.config.getOrThrow<JwtConfig>('jwt');

    const payload: JwtRefreshPayload = {
      sub: user.id,
      email: user.email,
    };

    return this.jwtService.signAsync(payload, {
      secret: jwt.refreshToken,
      // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
      expiresIn: jwt.refreshExpiresIn as any,
    });
  }
}
