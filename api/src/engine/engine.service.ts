import { Injectable, Logger } from '@nestjs/common';
import { config } from '../config/config';
// Generated from engine/api/engine.yaml by `npm run gen:engine` (runs on container start).
import type { components } from './generated/engine';

type Schemas = components['schemas'];
export type ChildState = Schemas['ChildState'];
export type Question = Schemas['Question'];
export type JudgeRequest = Schemas['JudgeRequest'];
export type JudgeResponse = Schemas['JudgeResponse'];
export type NextResponse = Schemas['NextResponse'];

/** State for a child who has never played. */
export const newChildState = (): ChildState => ({ level: 1, pieces: {}, confusions: {}, recentWords: [] });

/**
 * The only caller of the Go engine. The rest of the api calls engine.judge(...) etc.
 * The engine is a pure function (state in → state out), so a retry never double-counts.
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

  private async call<T>(method: string, path: string, body?: unknown, retries = 1): Promise<T> {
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
      if (!res.ok) throw new Error(`engine ${method} ${path} → ${res.status}`);
      return (await res.json()) as T;
    } catch (err) {
      if (retries > 0) return this.call(method, path, body, retries - 1);
      this.log.error(String(err));
      throw err;
    }
  }
}
