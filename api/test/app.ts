import './setup-env'; // first: sets the test env before src/config loads
import fastifyCookie from '@fastify/cookie';
import { ServiceUnavailableException } from '@nestjs/common';
import { FastifyAdapter, NestFastifyApplication } from '@nestjs/platform-fastify';
import { Test } from '@nestjs/testing';
import { DataSource } from 'typeorm';
import { AppModule } from '../src/app.module';
import { prepareDb } from './db';
import {
  EngineService,
  type ChildState,
  type JudgeRequest,
  type JudgeResponse,
  type NextResponse,
  type Question,
} from '../src/engine/engine.service';

/** fish = ត ្រ ី; the engine blanks slot 1. */
export const RIGHT = '្រ';
export const WRONG = '្ល';

/** Stands in for the Go engine: Tap on "fish", right = ្រ. Set `down` to act like the engine is unreachable. */
export class FakeEngine {
  down = false;
  judged = 0;
  readonly question: Question = { wordId: 'fish', mode: 'tap', blankSlots: [1], choices: [RIGHT, WRONG] };
  readonly versions = { engineVersion: 'test-engine', modelVersion: 'none', contentVersion: 'test-content' };

  async health() {
    this.check();
    return { status: 'ok', engineVersion: this.versions.engineVersion } as never;
  }

  async next(_: ChildState): Promise<NextResponse> {
    this.check();
    return { question: this.question, versions: this.versions };
  }

  async judge(req: JudgeRequest): Promise<JudgeResponse> {
    this.check();
    this.judged++;
    const given = req.answer.slots?.[0]?.piece;
    const correct = given === RIGHT;
    return {
      attemptId: req.attemptId,
      correct,
      slots: [{ slot: 1, correct, expected: RIGHT, given }],
      childState: { ...req.childState, recentWords: [...req.childState.recentWords, req.question.wordId] },
      next: this.question,
      versions: this.versions,
    };
  }

  private check() {
    if (this.down) throw new ServiceUnavailableException('Engine down: try again');
  }
}

/** The real app (all modules, real database) with FakeEngine in place of the engine. */
export async function startApp(engine = new FakeEngine()) {
  await prepareDb();
  const mod = await Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(EngineService)
    .useValue(engine)
    .compile();
  const app = mod.createNestApplication<NestFastifyApplication>(new FastifyAdapter());
  await app.register(fastifyCookie);
  await app.init();
  await app.getHttpAdapter().getInstance().ready();
  return { app, db: app.get(DataSource), engine };
}

export async function resetDb(db: DataSource): Promise<void> {
  await db.query('TRUNCATE attempts, sessions, login_sessions, children, classes, users CASCADE');
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Res = { status: number; body: any };

/** One browser: keeps the session cookie between calls. */
export class Client {
  cookie: string | null = null;

  constructor(
    private readonly app: NestFastifyApplication,
    private readonly ip = '127.0.0.1',
  ) {}

  async call(method: 'GET' | 'POST' | 'PATCH' | 'DELETE', url: string, payload?: object): Promise<Res> {
    const res = await this.app.inject({
      method,
      url,
      payload,
      remoteAddress: this.ip,
      headers: this.cookie ? { cookie: this.cookie } : {},
    });
    const set = res.cookies.find((c) => c.name === 'session');
    if (set) this.cookie = set.value ? `session=${set.value}` : null;
    return { status: res.statusCode, body: res.body ? JSON.parse(res.body) : null };
  }

  get = (url: string) => this.call('GET', url);
  post = (url: string, body: object = {}) => this.call('POST', url, body);
  patch = (url: string, body: object) => this.call('PATCH', url, body);
  del = (url: string) => this.call('DELETE', url);
}

let teachers = 0;

/** A newly registered, logged-in teacher. */
export async function newTeacher(app: NestFastifyApplication): Promise<Client> {
  const t = new Client(app);
  const r = await t.post('/auth/register', {
    email: `teacher${++teachers}@example.com`,
    password: 'password123',
    name: 'Teacher ' + teachers,
  });
  if (r.status !== 201) throw new Error('register failed: ' + JSON.stringify(r.body));
  return t;
}

/** A class with one child (consent on unless asked otherwise). */
export async function classWithChild(t: Client, consent = true): Promise<{ classId: string; childId: string }> {
  const cls = await t.post('/classes', { name: 'Grade 1A' });
  const child = await t.post(`/classes/${cls.body.id}/children`, { firstName: 'Dara', avatar: 'elephant' });
  if (consent) await t.patch(`/children/${child.body.id}`, { consent: true });
  return { classId: cls.body.id, childId: child.body.id };
}
