import { registerAs } from '@nestjs/config';
import { JwtConfig } from './types';

export default registerAs<JwtConfig>('jwt', () => ({
  accessToken: process.env.JWT_ACCESS_SECRET || 'access-token',
  refreshToken: process.env.JWT_REFRESH_SECRET || 'refresh-token',
  accessExpiresIn: process.env.JWT_ACCESS_EXPIRES_IN || '15m',
  refreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d',
}));
