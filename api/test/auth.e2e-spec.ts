import { after, before, beforeEach, describe, it } from 'node:test';
import { expect } from 'expect';
import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import type { DataSource } from 'typeorm';
import { Client, classWithChild, newTeacher, resetDb, startApp } from './app';

let app: NestFastifyApplication;
let db: DataSource;

before(async () => ({ app, db } = await startApp()));
beforeEach(() => resetDb(db));
after(() => app.close());

describe('register and login', () => {
  it('register logs the teacher in and stores only a password hash', async () => {
    const t = new Client(app);
    const r = await t.post('/auth/register', { email: '  Sophea@Example.com ', password: 'password123', name: ' Sophea ' });
    expect(r.status).toBe(201);
    expect(r.body).toMatchObject({ role: 'teacher', teacher: { email: 'sophea@example.com', name: 'Sophea' }, childId: null });
    expect(t.cookie).toBeTruthy();
    expect((await t.get('/auth/me')).body.role).toBe('teacher');

    const [user] = await db.query('SELECT password_hash FROM users');
    expect(user.password_hash).toMatch(/^scrypt\$/);
    expect(user.password_hash).not.toContain('password123');
  });

  it('an email can only be used once, whatever its case', async () => {
    await newTeacher(app); // teacherN@example.com
    const [{ email }] = await db.query('SELECT email FROM users');
    const r = await new Client(app).post('/auth/register', { email: email.toUpperCase(), password: 'password123', name: 'X' });
    expect(r.status).toBe(409);
  });

  for (const [what, body] of [
    ['bad email', { email: 'not-an-email', password: 'password123', name: 'X' }],
    ['short password', { email: 'a@example.com', password: 'short', name: 'X' }],
    ['empty name', { email: 'a@example.com', password: 'password123', name: '   ' }],
    ['extra field', { email: 'a@example.com', password: 'password123', name: 'X', role: 'admin' }],
  ] as const) {
    it(`register rejects ${what} with 400`, async () => {
      expect((await new Client(app).post('/auth/register', body)).status).toBe(400);
    });
  }

  it('login: wrong password and unknown email are both 401; the right password logs in', async () => {
    await new Client(app).post('/auth/register', { email: 'sophea@example.com', password: 'password123', name: 'Sophea' });
    const c = new Client(app);
    expect((await c.post('/auth/login', { email: 'sophea@example.com', password: 'wrong-password' })).status).toBe(401);
    expect((await c.post('/auth/login', { email: 'nobody@example.com', password: 'password123' })).status).toBe(401);
    expect(c.cookie).toBeNull();

    const ok = await c.post('/auth/login', { email: 'SOPHEA@example.com', password: 'password123' });
    expect(ok.status).toBe(200);
    expect(ok.body.teacher.email).toBe('sophea@example.com');
    expect((await c.get('/auth/me')).status).toBe(200);
  });
});

describe('the login cookie', () => {
  it('routes need a login: no cookie or a made-up one → 401', async () => {
    const c = new Client(app);
    expect((await c.get('/classes')).status).toBe(401);
    c.cookie = 'session=made-up-token';
    expect((await c.get('/classes')).status).toBe(401);
  });

  it('logout ends the login: the old cookie stops working', async () => {
    const t = await newTeacher(app);
    const old = t.cookie;
    expect((await t.post('/auth/logout')).status).toBe(204);
    expect(t.cookie).toBeNull();
    t.cookie = old;
    expect((await t.get('/auth/me')).status).toBe(401);
  });

  it('an expired login → 401', async () => {
    const t = await newTeacher(app);
    await db.query(`UPDATE login_sessions SET expires_at = now() - interval '1 minute'`);
    expect((await t.get('/auth/me')).status).toBe(401);
  });

  it('only a hash of the cookie is stored', async () => {
    const t = await newTeacher(app);
    const token = t.cookie!.replace('session=', '');
    const rows = await db.query('SELECT token_hash FROM login_sessions');
    expect(rows).toHaveLength(1);
    expect(rows[0].token_hash).not.toBe(token);
  });
});

describe('parent code', () => {
  it('logs a parent in to one child; typing case, spaces and dashes are ignored', async () => {
    const t = await newTeacher(app);
    const { childId } = await classWithChild(t);
    const { body } = await t.post(`/children/${childId}/parent-code`);
    expect(body.code).toMatch(/^[A-Z0-9]{6}$/);

    const parent = new Client(app);
    const typed = ` ${body.code.slice(0, 3).toLowerCase()}-${body.code.slice(3)} `;
    const r = await parent.post('/auth/parent', { code: typed });
    expect(r.status).toBe(200);
    expect(r.body).toEqual({ role: 'parent', teacher: null, childId });
    expect((await parent.get('/auth/me')).body.childId).toBe(childId);
  });

  it('a parent is refused on teacher routes (403)', async () => {
    const t = await newTeacher(app);
    const { classId, childId } = await classWithChild(t);
    const parent = new Client(app);
    await parent.post('/auth/parent', { code: (await t.post(`/children/${childId}/parent-code`)).body.code });

    expect((await parent.get('/classes')).status).toBe(403);
    expect((await parent.get(`/classes/${classId}/children`)).status).toBe(403);
    expect((await parent.patch(`/children/${childId}`, { consent: true })).status).toBe(403);
    expect((await parent.post('/sessions', { childId, appVersion: 'test' })).status).toBe(403);
  });

  it('a new code stops the old code and logs its parent out', async () => {
    const t = await newTeacher(app);
    const { childId } = await classWithChild(t);
    const first = (await t.post(`/children/${childId}/parent-code`)).body.code;
    const parent = new Client(app);
    await parent.post('/auth/parent', { code: first });

    const second = (await t.post(`/children/${childId}/parent-code`)).body.code;
    expect(second).not.toBe(first);
    expect((await parent.get('/auth/me')).status).toBe(401);
    expect((await new Client(app).post('/auth/parent', { code: first })).status).toBe(401);
    expect((await new Client(app).post('/auth/parent', { code: second })).status).toBe(200);

    const [child] = await db.query('SELECT parent_code_hash FROM children');
    expect(child.parent_code_hash).not.toBe(second);
  });

  it('an unknown code → 401', async () => {
    expect((await new Client(app).post('/auth/parent', { code: 'ZZZZZZ' })).status).toBe(401);
  });
});

describe('guessing limit', () => {
  it('after 10 wrong tries from one IP: 429 for that IP, even with the right password; other IPs still work', async () => {
    await new Client(app).post('/auth/register', { email: 'sophea@example.com', password: 'password123', name: 'Sophea' });
    const guesser = new Client(app, '10.0.0.66');
    for (let i = 0; i < 10; i++) {
      expect((await guesser.post('/auth/login', { email: 'sophea@example.com', password: 'guess' + i })).status).toBe(401);
    }
    expect((await guesser.post('/auth/login', { email: 'sophea@example.com', password: 'password123' })).status).toBe(429);
    expect((await guesser.post('/auth/parent', { code: 'ABCDEF' })).status).toBe(429);

    const other = new Client(app, '10.0.0.67');
    expect((await other.post('/auth/login', { email: 'sophea@example.com', password: 'password123' })).status).toBe(200);
  });
});
