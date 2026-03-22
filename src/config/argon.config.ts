import { registerAs } from '@nestjs/config';
import { ArgonConfig } from './types';

export default registerAs<ArgonConfig>('argon', () => ({
  memoryCost: Number(process.env.ARGON2_MEMORY) || 65536,
  timeCost: Number(process.env.ARGON2_TIME) || 3,
  parallelism: Number(process.env.PARALLELISM) || 1,
}));
