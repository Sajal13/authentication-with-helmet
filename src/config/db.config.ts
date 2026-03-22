import { registerAs } from '@nestjs/config';
import { DbConfig } from './types';

export default registerAs<DbConfig>('db', () => ({
  host: process.env.DB_HOST || '127.0.0.1',
  port: Number(process.env.DB_PORT) || 5432,
  userName: process.env.DB_USERNAME || 'postgres',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'nestjs_auth',
}));
