import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';
import { APP_GUARD } from '@nestjs/core';

import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { RolesModule } from './roles/roles.module';
import { PasswordModule } from './password/password.module';
import appConfig from './config/app.config';
import jwtConfig from './config/jwt.config';
import dbConfig from './config/db.config';
import argonConfig from './config/argon.config';
import { DbConfig } from './config/types';

@Module({
  imports: [
    // ─── Config ─────────────────────────────────────────────────────────────
    ConfigModule.forRoot({
      isGlobal: true,
      load: [appConfig, jwtConfig, dbConfig, argonConfig],
    }),

    // ─── Database ───────────────────────────────────────────────────────────
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const db = config.getOrThrow<DbConfig>('db');
        return {
          type: 'postgres',
          host: db.host,
          port: db.port,
          username: db.userName,
          password: db.password,
          database: db.database,
          entities: [__dirname + '/**/*.entity{.ts,.js}'],
          synchronize: config.get('NODE_ENV') !== 'production', // NEVER true in prod
          logging: config.get('NODE_ENV') === 'development',
        };
      },
    }),

    // ─── Rate Limiting ───────────────────────────────────────────────────────
    // Applied globally as a guard below; individual routes can override with
    // @Throttle({ default: { ttl: 60000, limit: 5 } })
    ThrottlerModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        throttlers: [
          {
            name: 'default',
            ttl: config.get<number>('THROTTLE_TTL', 60000),
            limit: config.get<number>('THROTTLE_LIMIT', 100),
          },
        ],
      }),
    }),

    // ─── Feature Modules ────────────────────────────────────────────────────
    AuthModule,
    UsersModule,
    RolesModule,
    PasswordModule,
  ],

  providers: [
    // Apply ThrottlerGuard globally so every endpoint is rate-limited
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
  ],
})
export class AppModule {}
