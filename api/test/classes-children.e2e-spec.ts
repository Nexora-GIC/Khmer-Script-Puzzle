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

describe('classes', () => {
  it('create, list with child count, get, rename', async () => {
    const t = await newTeacher(app);
    const created = await t.post('/classes', { name: '  Grade 1A ' });
    expect(created.status).toBe(201);
    expect(created.body).toMatchObject({ name: 'Grade 1A', childCount: 0 });
    const id = created.body.id;

    await t.post(`/classes/${id}/children`, { firstName: 'Dara', avatar: 'elephant' });
    const list = await t.get('/classes');
    expect(list.body).toEqual([expect.objectContaining({ id, name: 'Grade 1A', childCount: 1 })]);

    expect((await t.get(`/classes/${id}`)).body.childCount).toBe(1);
    const renamed = await t.patch(`/classes/${id}`, { name: 'Grade 1A (morning)' });
    expect(renamed.status).toBe(200);
    expect(renamed.body.name).toBe('Grade 1A (morning)');
  });

  for (const [what, body] of [
    ['empty name', { name: '' }],
    ['name too long', { name: 'x'.repeat(61) }],
    ['extra field', { name: 'A', teacherId: '00000000-0000-0000-0000-000000000000' }],
  ] as const) {
    it(`create rejects ${what} with 400`, async () => {
      const t = await newTeacher(app);
      expect((await t.post('/classes', body)).status).toBe(400);
    });
  }

  it('a malformed id → 400, an unknown one → 404', async () => {
    const t = await newTeacher(app);
    expect((await t.get('/classes/not-a-uuid')).status).toBe(400);
    expect((await t.get('/classes/00000000-0000-4000-8000-000000000000')).status).toBe(404);
  });
});

describe('children', () => {
  it('a new child starts with no consent and no parent code', async () => {
    const t = await newTeacher(app);
    const { classId } = await classWithChild(t, false);
    const list = await t.get(`/classes/${classId}/children`);
    expect(list.body).toEqual([
      expect.objectContaining({ firstName: 'Dara', avatar: 'elephant', consent: false, consentAt: null, hasParentCode: false }),
    ]);
  });

  it('consent on sets the date; off clears it', async () => {
    const t = await newTeacher(app);
    const { childId } = await classWithChild(t, false);
    const on = await t.patch(`/children/${childId}`, { consent: true });
    expect(on.body.consent).toBe(true);
    expect(on.body.consentAt).toEqual(expect.any(String));
    const off = await t.patch(`/children/${childId}`, { consent: false });
    expect(off.body).toMatchObject({ consent: false, consentAt: null });
  });

  it('rename and new avatar; bad avatar id → 400', async () => {
    const t = await newTeacher(app);
    const { childId } = await classWithChild(t);
    const r = await t.patch(`/children/${childId}`, { firstName: 'Dara C.', avatar: 'frog' });
    expect(r.body).toMatchObject({ firstName: 'Dara C.', avatar: 'frog' });
    expect((await t.patch(`/children/${childId}`, { avatar: '../../etc' })).status).toBe(400);
  });

  it('hasParentCode turns on once a code is made; the code itself is never listed', async () => {
    const t = await newTeacher(app);
    const { classId, childId } = await classWithChild(t);
    const { body } = await t.post(`/children/${childId}/parent-code`);
    const [child] = (await t.get(`/classes/${classId}/children`)).body;
    expect(child.hasParentCode).toBe(true);
    expect(JSON.stringify(child)).not.toContain(body.code);
  });

  it('delete removes the child', async () => {
    const t = await newTeacher(app);
    const { classId, childId } = await classWithChild(t);
    expect((await t.del(`/children/${childId}`)).status).toBe(204);
    expect((await t.get(`/classes/${classId}/children`)).body).toEqual([]);
    expect((await t.del(`/children/${childId}`)).status).toBe(404);
  });
});

describe("another teacher's class or child → 404 (as if it did not exist)", () => {
  let owner: Client;
  let other: Client;
  let classId: string;
  let childId: string;

  beforeEach(async () => {
    owner = await newTeacher(app);
    other = await newTeacher(app);
    ({ classId, childId } = await classWithChild(owner));
  });

  it('classes', async () => {
    expect((await other.get('/classes')).body).toEqual([]);
    expect((await other.get(`/classes/${classId}`)).status).toBe(404);
    expect((await other.patch(`/classes/${classId}`, { name: 'Mine now' })).status).toBe(404);
    expect((await owner.get(`/classes/${classId}`)).body.name).toBe('Grade 1A');
  });

  it('children', async () => {
    expect((await other.get(`/classes/${classId}/children`)).status).toBe(404);
    expect((await other.post(`/classes/${classId}/children`, { firstName: 'X', avatar: 'bear' })).status).toBe(404);
    expect((await other.patch(`/children/${childId}`, { consent: false })).status).toBe(404);
    expect((await other.post(`/children/${childId}/parent-code`)).status).toBe(404);
    expect((await other.del(`/children/${childId}`)).status).toBe(404);

    const [child] = await db.query('SELECT consent, parent_code_hash FROM children');
    expect(child).toEqual({ consent: true, parent_code_hash: null });
  });
});
