import { Injectable } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

/**
 * Guard for the /auth/refresh endpoint.
 * Uses the 'jwt-refresh' Passport strategy which validates
 * the refresh token from req.body.refreshToken and checks
 * the hashed value stored in the database.
 */
@Injectable()
export class JwtRefreshGuard extends AuthGuard('jwt-refresh') {}
