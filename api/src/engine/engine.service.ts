import { BadRequestException, Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';
import { config } from '../config/config';
// Generated from engine/api/engine.yaml by `npm run gen:engine` (runs on container start).
import type { components } from './generated/engine';

type Schemas = components['schemas'];
export type ChildState = Schemas['ChildState'];
export type Question = Schemas['Question'];
export type JudgeRequest = Schemas['JudgeRequest'];
export type JudgeResponse = Schemas['JudgeResponse'];
export type NextResponse = Schemas['NextResponse'];
export type EngineAnswer = Schemas['Answer'];
export type EngineSlotResult = Schemas['SlotResult'];

/** State for a child who has never played. */
export const newChildState = (): ChildState => ({ level: 1, pieces: {}, confusions: {}, recentWords: [] });

/** The engine said no (400): the request was wrong, so retrying won't help. Goes to the web as 400. */
class EngineRejected extends Error {}

/**
 * The only caller of the Go engine. The rest of the api calls engine.judge(...) etc.
 * The engine is a pure function (state in → state out), so a retry never double-counts.
 * Errors: BadRequestException (engine answered 400) or ServiceUnavailableException
 * (engine down, timed out, or any other status), so callers can just let them through.
 */
@Injectable()
export class EngineService {
  private readonly log = new Logger(EngineService.name);

  health(): Promise<Schemas['Health']> {
    return this.call('GET', '/healthz');
  }

  /** First question of a session. */
  next(childState: ChildState): Promise<NextResponse> {
    return this.call('POST', '/v1/next', { childState });
  }

  /** Judge one answer (any mode); returns the new child state and the next question. */
  judge(req: JudgeRequest): Promise<JudgeResponse> {
    return this.call('POST', '/v1/attempts/judge', req);
  }

  private async call<T>(method: string, path: string, body?: unknown): Promise<T> {
    try {
      return await this.fetchWithRetry<T>(method, path, body);
    } catch (err) {
      if (err instanceof EngineRejected) throw new BadRequestException(err.message);
      throw new ServiceUnavailableException('Engine down: try again');
    }
  }

  private async fetchWithRetry<T>(method: string, path: string, body?: unknown, retries = 1): Promise<T> {
    try {
      const res = await fetch(config.engineUrl + path, {
        method,
        headers: {
          Authorization: `Bearer ${config.engineKey}`,
          'Content-Type': 'application/json',
        },
        body: body === undefined ? undefined : JSON.stringify(body),
        signal: AbortSignal.timeout(config.engineTimeoutMs),
      });
      if (res.status === 400) {
        const { error } = (await res.json().catch(() => ({}))) as { error?: string };
        throw new EngineRejected(error ?? 'engine rejected the request');
      }
      if (!res.ok) throw new Error(`engine ${method} ${path} → ${res.status}`);
      return (await res.json()) as T;
    } catch (err) {
      if (err instanceof EngineRejected) throw err;
      if (retries > 0) return this.fetchWithRetry(method, path, body, retries - 1);
      this.log.error(String(err));
      throw err;
    }
  }
}
