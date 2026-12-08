import { HttpException, HttpStatus, Injectable } from '@nestjs/common';

const MAX_FAILS = 10;
const WINDOW_MS = 15 * 60 * 1000;

/**
 * Slows down password and parent-code guessing: after 10 wrong tries from one IP in 15 minutes,
 * login and parent login answer 429 until the window passes. Only wrong tries count, so a
 * whole school behind one IP is fine. In memory, per api instance (good enough for guessing).
 */
@Injectable()
export class LoginLimiter {
  private readonly fails = new Map<string, { count: number; since: number }>();

  check(ip: string): void {
    const f = this.fails.get(ip);
    if (!f) return;
    if (Date.now() - f.since > WINDOW_MS) this.fails.delete(ip);
    else if (f.count >= MAX_FAILS) {
      throw new HttpException('Too many wrong tries: wait 15 minutes', HttpStatus.TOO_MANY_REQUESTS);
    }
  }

  failed(ip: string): void {
    const now = Date.now();
    const f = this.fails.get(ip);
    if (!f || now - f.since > WINDOW_MS) this.fails.set(ip, { count: 1, since: now });
    else f.count++;
    if (this.fails.size > 10_000) this.prune(now);
  }

  private prune(now: number): void {
    for (const [ip, f] of this.fails) if (now - f.since > WINDOW_MS) this.fails.delete(ip);
  }
}
