import {
  Injectable,
  ExecutionContext,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AuthGuard } from '@nestjs/passport';
import { Observable } from 'rxjs';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator';

/**
 * Global JWT guard.
 *
 * - Routes decorated with @Public() are skipped entirely.
 * - All other routes require a valid Bearer access token.
 *
 * Register globally in AppModule or use @UseGuards(JwtAuthGuard) per controller.
 */
@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {
  constructor(private readonly reflector: Reflector) {
    super();
  }

  canActivate(
    context: ExecutionContext,
  ): boolean | Promise<boolean> | Observable<boolean> {
    // Check if the handler or its class is marked @Public()
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (isPublic) return true;

    return super.canActivate(context);
  }

  // Override to provide a cleaner error message
  handleRequest<TUser = any>(err: any, user: TUser): TUser {
    if (err || !user) {
      throw err ?? new UnauthorizedException('Access token is missing or invalid');
    }
    return user;
  }
}