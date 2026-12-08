import { ConflictException, Injectable, UnauthorizedException } from '@nestjs/common';
import { DataSource, LessThan, QueryFailedError } from 'typeorm';
import { Child } from '../children/child.entity';
import { config } from '../config/config';
import type { Auth } from './auth.decorators';
import type { LoginDto, MeDto, RegisterDto } from './auth.dto';
import { LoginSession } from './login-session.entity';
import { hashPassword, verifyPassword } from './password';
import { newToken, normalizeParentCode, secretHash } from './tokens';
import { User } from './user.entity';

export type NewLogin = { token: string; me: MeDto };

@Injectable()
export class AuthService {
  static readonly COOKIE = 'session';

  /** Checked when the email is unknown, so a wrong email takes as long as a wrong password. */
  private dummyHash = hashPassword('dummy password');

  constructor(private readonly db: DataSource) {}

  static cookieOptions() {
    return {
      httpOnly: true,
      sameSite: 'lax' as const,
      secure: config.production, // production must be served over HTTPS
      path: '/',
      maxAge: config.sessionDays * 24 * 60 * 60,
    };
  }

  async register(body: RegisterDto): Promise<NewLogin> {
    const passwordHash = await hashPassword(body.password);
    let user: User;
    try {
      user = await this.db.getRepository(User).save({ email: body.email, passwordHash, name: body.name });
    } catch (err) {
      if (err instanceof QueryFailedError && (err as { code?: string }).code === '23505') {
        throw new ConflictException('Email already used');
      }
      throw err;
    }
    return { token: await this.startSession({ userId: user.id }), me: teacherMe(user) };
  }

  async login(body: LoginDto): Promise<NewLogin | null> {
    const user = await this.db.getRepository(User).findOneBy({ email: body.email });
    const ok = await verifyPassword(body.password, user?.passwordHash ?? (await this.dummyHash));
    if (!user || !ok) return null;
    return { token: await this.startSession({ userId: user.id }), me: teacherMe(user) };
  }

  async parentLogin(code: string): Promise<NewLogin | null> {
    const child = await this.db.getRepository(Child).findOneBy({ parentCodeHash: secretHash(normalizeParentCode(code)) });
    if (!child) return null;
    return { token: await this.startSession({ childId: child.id }), me: parentMe(child.id) };
  }

  async logout(token: string | undefined): Promise<void> {
    if (token) await this.db.getRepository(LoginSession).delete({ tokenHash: secretHash(token) });
  }

  async me(auth: Auth): Promise<MeDto> {
    if (auth.role === 'parent') return parentMe(auth.childId);
    const user = await this.db.getRepository(User).findOneBy({ id: auth.teacherId });
    if (!user) throw new UnauthorizedException('Not logged in');
    return teacherMe(user);
  }

  /** Who the cookie belongs to, or null (no cookie, unknown or expired). */
  async fromCookie(token: string | undefined): Promise<Auth | null> {
    if (!token) return null;
    const tokenHash = secretHash(token);
    const repo = this.db.getRepository(LoginSession);
    const s = await repo.findOneBy({ tokenHash });
    if (!s) return null;
    if (s.expiresAt.getTime() <= Date.now()) {
      await repo.delete({ tokenHash });
      return null;
    }
    if (s.userId) return { role: 'teacher', teacherId: s.userId, tokenHash };
    return { role: 'parent', childId: s.childId!, tokenHash };
  }

  private async startSession(owner: { userId: string } | { childId: string }): Promise<string> {
    const repo = this.db.getRepository(LoginSession);
    await repo.delete({ expiresAt: LessThan(new Date()) }); // tidy up old logins
    const token = newToken();
    await repo.insert({
      tokenHash: secretHash(token),
      userId: 'userId' in owner ? owner.userId : null,
      childId: 'childId' in owner ? owner.childId : null,
      expiresAt: new Date(Date.now() + config.sessionDays * 24 * 60 * 60 * 1000),
    });
    return token;
  }
}

const teacherMe = (u: User): MeDto => ({
  role: 'teacher',
  teacher: { id: u.id, email: u.email, name: u.name },
  childId: null,
});

const parentMe = (childId: string): MeDto => ({ role: 'parent', teacher: null, childId });
