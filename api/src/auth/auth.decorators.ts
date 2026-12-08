import { createParamDecorator, ExecutionContext, SetMetadata } from '@nestjs/common';
import type { FastifyRequest } from 'fastify';

export type Auth =
  | { role: 'teacher'; teacherId: string; tokenHash: string }
  | { role: 'parent'; childId: string; tokenHash: string };

export type AuthedRequest = FastifyRequest & { auth?: Auth };

export const PUBLIC = 'auth:public';
export const PARENT_OK = 'auth:parent';

/** No login needed. */
export const Public = () => SetMetadata(PUBLIC, true);

/** Parents may call it too (by default a route is teacher only). */
export const ParentAllowed = () => SetMetadata(PARENT_OK, true);

/** The logged-in user, set by AuthGuard. */
export const CurrentAuth = createParamDecorator(
  (_: unknown, ctx: ExecutionContext): Auth => ctx.switchToHttp().getRequest<AuthedRequest>().auth!,
);

/** The logged-in teacher's id. Only on teacher routes (the default). */
export const TeacherId = createParamDecorator((_: unknown, ctx: ExecutionContext): string => {
  const auth = ctx.switchToHttp().getRequest<AuthedRequest>().auth;
  if (auth?.role !== 'teacher') throw new Error('TeacherId used on a route parents can call');
  return auth.teacherId;
});
