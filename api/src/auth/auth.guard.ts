import { CanActivate, ExecutionContext, ForbiddenException, Injectable, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AuthService } from './auth.service';
import { AuthedRequest, PARENT_OK, PUBLIC } from './auth.decorators';

/**
 * Runs on every route (APP_GUARD). Default = teacher only.
 * @Public() → anyone; @ParentAllowed() → teachers and parents.
 */
@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly auth: AuthService,
  ) {}

  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    const flag = (key: string) => this.reflector.getAllAndOverride<boolean>(key, [ctx.getHandler(), ctx.getClass()]);
    if (flag(PUBLIC)) return true;

    const req = ctx.switchToHttp().getRequest<AuthedRequest>();
    const auth = await this.auth.fromCookie(req.cookies?.[AuthService.COOKIE]);
    if (!auth) throw new UnauthorizedException('Not logged in');
    if (auth.role === 'parent' && !flag(PARENT_OK)) throw new ForbiddenException('Teachers only');
    req.auth = auth;
    return true;
  }
}
