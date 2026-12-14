import { after, before, beforeEach, describe, it } from 'node:test';
import { expect } from 'expect';
import { randomUUID } from 'node:crypto';
import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import type { DataSource } from 'typeorm';
import { Client, FakeEngine, RIGHT, WRONG, classWithChild, newTeacher, resetDb, startApp } from './app';

let app: NestFastifyApplication;
let db: DataSource;
let engine: FakeEngine;

before(async () => ({ app, db, engine } = await startApp()));
beforeEach(async () => {
  engine.down = false;
  await resetDb(db);
});
after(() => app.close());

const count = async (table: string) => Number((await db.query(`SELECT count(*) AS n FROM ${table}`))[0].n);
const tap = (sessionId: string, piece: string, attemptId = randomUUID()) => ({
  attemptId,
  sessionId,
  answer: { slots: [{ slot: 1, piece }] },
});

async function playing(): Promise<{ t: Client; childId: string; sessionId: string }> {
  const t = await newTeacher(app);
  const { childId } = await classWithChild(t);
  const s = await t.post('/sessions', { childId, appVersion: 'test-app' });
  expect(s.status).toBe(201);
  return { t, childId, sessionId: s.body.id };
}

describe('start a session', () => {
  it('returns the first question as the screen needs it (blank slot = null piece)', async () => {
    const t = await newTeacher(app);
    const { childId } = await classWithChild(t);
    const r = await t.post('/sessions', { childId, appVersion: 'test-app' });
    expect(r.status).toBe(201);
    expect(r.body.question).toMatchObject({
      mode: 'tap',
      text: null,
      slots: [
        { kind: 'consonant', piece: 'ត' },
        { kind: 'subscript', piece: null },
        { kind: 'vowel', piece: 'ី' },
      ],
      choices: [
        { id: RIGHT, piece: RIGHT },
        { id: WRONG, piece: WRONG },
      ],
    });
    const [session] = await db.query('SELECT app_version, ended_at FROM sessions');
    expect(session).toEqual({ app_version: 'test-app', ended_at: null });
  });

  it('no parent consent → 403, no session', async () => {
    const t = await newTeacher(app);
    const { childId } = await classWithChild(t, false);
    expect((await t.post('/sessions', { childId, appVersion: 'test-app' })).status).toBe(403);
    expect(await count('sessions')).toBe(0);
  });

  it('bad input → 400', async () => {
    const t = await newTeacher(app);
    const { childId } = await classWithChild(t);
    expect((await t.post('/sessions', { childId: 'nope', appVersion: 'x' })).status).toBe(400);
    expect((await t.post('/sessions', { childId })).status).toBe(400);
  });

  it('engine down → 503, no session', async () => {
    const t = await newTeacher(app);
    const { childId } = await classWithChild(t);
    engine.down = true;
    expect((await t.post('/sessions', { childId, appVersion: 'test-app' })).status).toBe(503);
    expect(await count('sessions')).toBe(0);
  });
});

describe('answers', () => {
  it('a right answer is judged and saved with the versions; the child state is updated', async () => {
    const { t, childId, sessionId } = await playing();
    const r = await t.post('/attempts', tap(sessionId, RIGHT));
    expect(r.status).toBe(200);
    expect(r.body).toMatchObject({ correct: true, slots: [{ slot: 1, correct: true }], next: { mode: 'tap' } });

    const [a] = await db.query('SELECT child_id, word_id, mode, correct, engine_version, model_version, content_version FROM attempts');
    expect(a).toEqual({
      child_id: childId,
      word_id: 'fish',
      mode: 'tap',
      correct: true,
      engine_version: 'test-engine',
      model_version: 'none',
      content_version: 'test-content',
    });
    const [child] = await db.query('SELECT state FROM children');
    expect(child.state.recentWords).toEqual(['fish']);
  });

  it('a wrong answer is saved as wrong and does not send the right piece', async () => {
    const { t, sessionId } = await playing();
    const r = await t.post('/attempts', tap(sessionId, WRONG));
    expect(r.body).toMatchObject({ correct: false, slots: [{ slot: 1, correct: false }] });
    expect(JSON.stringify(r.body.slots)).not.toContain(RIGHT);
    expect((await db.query('SELECT correct FROM attempts'))[0].correct).toBe(false);
  });

  it('the same answer sent twice (a retry) is saved and judged once', async () => {
    const { t, sessionId } = await playing();
    const body = tap(sessionId, RIGHT);
    const first = await t.post('/attempts', body);
    const judged = engine.judged;
    const again = await t.post('/attempts', body);
    expect(again.status).toBe(200);
    expect(again.body.correct).toBe(first.body.correct);
    expect(engine.judged).toBe(judged);
    expect(await count('attempts')).toBe(1);
  });

  it('an attemptId already used in another session → 400', async () => {
    const { t, childId, sessionId } = await playing();
    const attemptId = randomUUID();
    await t.post('/attempts', tap(sessionId, RIGHT, attemptId));
    const other = (await t.post('/sessions', { childId, appVersion: 'test-app' })).body.id;
    expect((await t.post('/attempts', tap(other, RIGHT, attemptId))).status).toBe(400);
  });

  it('engine down → 503 and nothing saved; the same answer goes through once it is back', async () => {
    const { t, sessionId } = await playing();
    const body = tap(sessionId, RIGHT);
    const [before] = await db.query('SELECT state FROM children');

    engine.down = true;
    expect((await t.post('/attempts', body)).status).toBe(503);
    expect(await count('attempts')).toBe(0);
    expect((await db.query('SELECT state FROM children'))[0].state).toEqual(before.state);

    engine.down = false;
    expect((await t.post('/attempts', body)).status).toBe(200);
    expect(await count('attempts')).toBe(1);
  });

  it('malformed ids → 400', async () => {
    const { t, sessionId } = await playing();
    expect((await t.post('/attempts', { ...tap(sessionId, RIGHT), attemptId: 'x' })).status).toBe(400);
    expect((await t.post('/attempts', { ...tap(sessionId, RIGHT), sessionId: 'x' })).status).toBe(400);
  });
});

describe('ending a session', () => {
  it('end → 204; answering or ending again → 404', async () => {
    const { t, sessionId } = await playing();
    expect((await t.post(`/sessions/${sessionId}/end`)).status).toBe(204);
    expect((await t.post('/attempts', tap(sessionId, RIGHT))).status).toBe(404);
    expect((await t.post(`/sessions/${sessionId}/end`)).status).toBe(404);
  });
});

describe("another teacher's child or session → 404", () => {
  it('cannot start, answer or end', async () => {
    const { childId, sessionId } = await playing();
    const other = await newTeacher(app);
    expect((await other.post('/sessions', { childId, appVersion: 'x' })).status).toBe(404);
    expect((await other.post('/attempts', tap(sessionId, RIGHT))).status).toBe(404);
    expect((await other.post(`/sessions/${sessionId}/end`)).status).toBe(404);
    expect(await count('attempts')).toBe(0);
  });
});

describe('deleting a child', () => {
  it('also deletes their sessions, answers and parent logins', async () => {
    const { t, childId, sessionId } = await playing();
    await t.post('/attempts', tap(sessionId, RIGHT));
    const parent = new Client(app);
    await parent.post('/auth/parent', { code: (await t.post(`/children/${childId}/parent-code`)).body.code });

    expect((await t.del(`/children/${childId}`)).status).toBe(204);
    expect(await count('sessions')).toBe(0);
    expect(await count('attempts')).toBe(0);
    expect((await parent.get('/auth/me')).status).toBe(401);
  });
});
