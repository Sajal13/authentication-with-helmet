import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';
import { Request } from 'express';
import { UsersService } from '../../users/users.service';
import { JwtRefreshPayload } from '../dto/jwt-payload.interface';
import { JwtConfig } from 'src/config/types';

type RefreshRequestBody = {
  refreshToken: string;
};

@Injectable()
export class JwtRefreshStrategy extends PassportStrategy(
  Strategy,
  'jwt-refresh',
) {
  constructor(
    private readonly config: ConfigService,
    private readonly usersService: UsersService,
  ) {
    const jwt = config.getOrThrow<JwtConfig>('jwt');

    super({
      // The refresh token is sent in the request body
      jwtFromRequest: ExtractJwt.fromBodyField('refreshToken'),
      ignoreExpiration: false,
      secretOrKey: jwt.refreshToken,
      passReqToCallback: true, // we need req to grab the raw token
    });
  }

  async validate(
    req: Request<unknown, unknown, RefreshRequestBody>,
    payload: JwtRefreshPayload,
  ) {
    const refreshToken: string = req.body?.refreshToken;
    if (!refreshToken) throw new UnauthorizedException('Refresh token missing');

    const isValid = await this.usersService.validateRefreshToken(
      payload.sub,
      refreshToken,
    );
    if (!isValid)
      throw new UnauthorizedException('Refresh token invalid or expired');

    const user = await this.usersService.findById(payload.sub);
    if (!user || !user.isActive) {
      throw new UnauthorizedException('User is inactive or not found');
    }

    return user; // req.user = user
  }
}
