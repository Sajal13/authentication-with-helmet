import {
  Controller,
  Post,
  Get,
  Body,
  HttpCode,
  HttpStatus,
  UseGuards,
  ClassSerializerInterceptor,
  UseInterceptors,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { AuthService } from './auth.service';
import { RegisterDto, LoginDto } from './dto/auth.dto';
import { Public } from './decorators/public.decorator';
import { CurrentUser } from './decorators/current-user.decorator';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { JwtRefreshGuard } from './guards/jwt-refresh.guard';
import { User } from '../users/user.entity';

@Controller('auth')
@UseInterceptors(ClassSerializerInterceptor) // respects @Exclude() on User entity
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  // ─── POST /auth/register ──────────────────────────────────────────────────
  // Public route, tighter rate limit: 5 requests / minute
  @Public()
  @Post('register')
  @Throttle({ default: { ttl: 60_000, limit: 5 } })
  async register(@Body() dto: RegisterDto) {
    const { user, tokens } = await this.authService.register(dto);
    return {
      message: 'Registration successful',
      user,
      ...tokens,
    };
  }

  // ─── POST /auth/login ─────────────────────────────────────────────────────
  // Public route, tighter rate limit: 10 requests / minute
  @Public()
  @Post('login')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { ttl: 60_000, limit: 10 } })
  async login(@Body() dto: LoginDto) {
    const { user, tokens } = await this.authService.login(dto);
    return {
      message: 'Login successful',
      user,
      ...tokens,
    };
  }

  // ─── POST /auth/refresh ───────────────────────────────────────────────────
  // Requires a valid refresh token in body; issues a new token pair
  @Public()
  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @UseGuards(JwtRefreshGuard)
  @Throttle({ default: { ttl: 60_000, limit: 20 } })
  async refresh(@CurrentUser() user: User) {
    const tokens = await this.authService.refresh(user);
    return {
      message: 'Tokens refreshed',
      ...tokens,
    };
  }

  // ─── POST /auth/logout ────────────────────────────────────────────────────
  // Invalidates the stored refresh token
  @Post('logout')
  @HttpCode(HttpStatus.OK)
  @UseGuards(JwtAuthGuard)
  async logout(@CurrentUser('id') userId: string) {
    await this.authService.logout(userId);
    return { message: 'Logged out successfully' };
  }

  // ─── GET /auth/me ─────────────────────────────────────────────────────────
  // Returns the current authenticated user
  @Get('me')
  @UseGuards(JwtAuthGuard)
  getMe(@CurrentUser() user: User) {
    return user;
  }
}