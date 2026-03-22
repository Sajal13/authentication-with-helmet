import { registerAs } from '@nestjs/config';
import { AppConfig } from './types';

export default registerAs<AppConfig>('app', () => ({
  port: Number(process.env.PORT) || 3001,
}));
